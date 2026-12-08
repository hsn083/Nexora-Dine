'use server'

import { z } from 'zod'
import { connectToDatabase } from '../db'
import { getRequestRestaurant } from '../services/restaurant'
import { validateTableForRestaurant } from '../services/tables'
import { getOnlineGateways } from '../payments/gateways'
import MenuItem from '../models/MenuItem'
import Order from '../models/Order'
import Payment from '../models/Payment'
import Customer from '../models/Customer'
import Table from '../models/Table'
import { isValidObjectId } from '../utils'
import { getVariationPrice } from '../menu-pricing'
import { validateTableSession } from '../services/table-session'
import { TABLE_SESSION_EXPIRED_MESSAGE } from '../table-session-constants'
import {
  isLocationVerificationEnabled,
  validateRequiredCustomerLocation,
  validateCustomerLocation,
} from '../customer-location'

/**
 * The client only says WHAT was ordered (ids + chosen option names + quantity).
 * Every price is looked up from the database here - never trusted from the browser.
 */
const PlaceOrderSchema = z.object({
  tableId: z.string().min(1),
  submissionKey: z.string().trim().min(20).max(64).regex(/^[A-Za-z0-9_-]+$/),
  customerName: z.string().trim().min(1).max(80),
  customerPhone: z.string().trim().max(20).optional(),
  paymentMethod: z.enum(['cash', 'online']),
  location: z.object({
    latitude: z.number().finite().min(-90).max(90),
    longitude: z.number().finite().min(-180).max(180),
    accuracy: z.number().finite().positive(),
    timestamp: z.number().finite().positive(),
  }).optional(),
  specialInstructions: z.string().trim().max(500).optional(),
  items: z
    .array(
      z.object({
        menuItemId: z.string().min(1),
        quantity: z.number().int().min(1).max(50),
        variations: z.array(z.object({ name: z.string() })).max(1).default([]),
        addOns: z.array(z.object({ name: z.string() })).max(20).default([]),
        specialInstructions: z.string().trim().max(300).optional(),
      })
    )
    .min(1)
    .max(50),
})

export type PlaceOrderInput = z.input<typeof PlaceOrderSchema>

export type PlaceOrderResult =
  | { success: true; order: { id: string; orderNumber: string; trackingToken: string; total: number; paymentMethod: string } }
  | { success: false; error: string }

const fail = (error: string): PlaceOrderResult => ({ success: false, error })
const round2 = (n: number) => Math.round(n * 100) / 100
const orderResult = (order: {
  _id: { toString(): string }
  orderNumber: string
  trackingToken: string
  total: number
  paymentMethod: string
}): PlaceOrderResult => ({
  success: true,
  order: {
    id: order._id.toString(),
    orderNumber: order.orderNumber,
    trackingToken: order.trackingToken,
    total: order.total,
    paymentMethod: order.paymentMethod,
  },
})

export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const parsed = PlaceOrderSchema.safeParse(input)
  if (!parsed.success) return fail('Please check your details and try again.')
  const data = parsed.data

  const restaurant = await getRequestRestaurant()
  if (!restaurant) return fail('Restaurant not found')
  if (restaurant.isAvailable === false) return fail('The restaurant is not accepting orders right now.')

  if (isLocationVerificationEnabled(restaurant.locationVerificationEnabled)) {
    const requiredLocation = validateRequiredCustomerLocation(data.location)
    if (!requiredLocation.allowed) return fail(requiredLocation.reason)
    const locationCheck = validateCustomerLocation(requiredLocation.location, restaurant)
    if (!locationCheck.allowed) return fail(locationCheck.reason)
  }

  const table = await validateTableForRestaurant(data.tableId, restaurant._id.toString())
  if (!table) return fail('Invalid table. Please scan the QR code on your table again.')

  const session = await validateTableSession(data.tableId, restaurant._id.toString())
  if (session.status === 'expired') return fail(TABLE_SESSION_EXPIRED_MESSAGE)
  if (session.status !== 'active' && session.status !== 'disabled') {
    return fail('Your table session is invalid. Please scan the QR code on your table again.')
  }

  await connectToDatabase()
  const existingOrder = await Order.findOne({
    restaurant: restaurant._id,
    submissionKey: data.submissionKey,
  }).lean()
  if (existingOrder) {
    if (existingOrder.table.toString() !== table._id.toString()) {
      return fail('This order submission could not be verified. Please try again.')
    }
    return orderResult(existingOrder)
  }

  let gateway: 'cash' | 'jazzcash' | 'easypaisa' = 'cash'
  if (data.paymentMethod === 'online') {
    const online = getOnlineGateways()[0]
    if (!online) return fail('Online payment is not available. Please choose cash.')
    gateway = online as typeof gateway
  }

  // Load every ordered item in one query, scoped to THIS restaurant.
  const ids = data.items.map((i) => i.menuItemId)
  if (!ids.every(isValidObjectId)) return fail('Invalid item in cart')
  const dbItems = await MenuItem.find({ _id: { $in: ids }, restaurant: restaurant._id }).lean()
  const byId = new Map(dbItems.map((m) => [m._id.toString(), m]))

  let subtotal = 0
  const orderItems = []
  for (const line of data.items) {
    const menuItem = byId.get(line.menuItemId)
    if (!menuItem || !menuItem.isAvailable) return fail('An item in your cart is no longer available.')

    const variations = []
    for (const v of line.variations) {
      const found = menuItem.variations?.find((x) => x.name === v.name)
      if (!found) return fail(`Invalid option for ${menuItem.name}`)
      variations.push({ name: found.name, price: getVariationPrice(menuItem.price, found) })
    }
    const addOns = []
    for (const a of line.addOns) {
      const found = menuItem.addOns?.find((x) => x.name === a.name)
      if (!found) return fail(`Invalid add-on for ${menuItem.name}`)
      addOns.push({ name: found.name, price: found.price })
    }

    const unitPrice = (variations[0]?.price ?? menuItem.price) + addOns.reduce((s, a) => s + a.price, 0)
    subtotal += unitPrice * line.quantity

    orderItems.push({
      menuItem: menuItem._id,
      name: menuItem.name,
      price: unitPrice,
      quantity: line.quantity,
      variations,
      addOns,
      specialInstructions: line.specialInstructions,
    })
  }

  const taxAmount = round2((subtotal * Number(restaurant.taxRate || 0)) / 100)
  const serviceChargeAmount = round2((subtotal * Number(restaurant.serviceCharge || 0)) / 100)
  const total = round2(subtotal + taxAmount + serviceChargeAmount)

  const finalSessionCheck = await validateTableSession(data.tableId, restaurant._id.toString())
  if (finalSessionCheck.status === 'expired') return fail(TABLE_SESSION_EXPIRED_MESSAGE)
  if (finalSessionCheck.status !== 'active' && finalSessionCheck.status !== 'disabled') {
    return fail('Your table session is invalid. Please scan the QR code on your table again.')
  }
  if (isLocationVerificationEnabled(restaurant.locationVerificationEnabled)) {
    const requiredLocation = validateRequiredCustomerLocation(data.location)
    if (!requiredLocation.allowed) return fail(requiredLocation.reason)
    const finalLocationCheck = validateCustomerLocation(requiredLocation.location, restaurant)
    if (!finalLocationCheck.allowed) return fail(finalLocationCheck.reason)
  }

  let order
  try {
    order = await Order.create({
      restaurant: restaurant._id,
      table: table._id,
      tableNumber: table.tableNumber,
      submissionKey: data.submissionKey,
      customer: { name: data.customerName, phone: data.customerPhone },
      items: orderItems,
      subtotal: round2(subtotal),
      taxAmount,
      serviceChargeAmount,
      discountAmount: 0,
      total,
      paymentMethod: data.paymentMethod,
      paymentStatus: 'pending', // cash becomes "paid" when the order is completed
      status: 'new',
      specialInstructions: data.specialInstructions,
      source: 'qr',
    })
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error
    const duplicate = await Order.findOne({
      restaurant: restaurant._id,
      submissionKey: data.submissionKey,
    }).lean()
    if (!duplicate) throw error
    if (duplicate.table.toString() !== table._id.toString()) throw error
    return orderResult(duplicate)
  }

  await Promise.all([
    Payment.create({
      restaurant: restaurant._id,
      order: order._id,
      gateway,
      amount: total,
      currency: restaurant.currency || 'PKR',
      status: 'pending',
    }),
    // Customer profiles are keyed by phone, so only track guests who gave one.
    data.customerPhone
      ? Customer.findOneAndUpdate(
          { restaurant: restaurant._id, phone: data.customerPhone },
          { $set: { name: data.customerName, lastOrderAt: new Date() }, $inc: { totalOrders: 1, totalSpent: total } },
          { upsert: true }
        )
      : Promise.resolve(null),
    Table.updateOne({ _id: table._id }, { lastOrderAt: new Date() }),
  ])

  return orderResult(order)
}
