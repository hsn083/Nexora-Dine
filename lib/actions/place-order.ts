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

/**
 * The client only says WHAT was ordered (ids + chosen option names + quantity).
 * Every price is looked up from the database here - never trusted from the browser.
 */
const PlaceOrderSchema = z.object({
  tableId: z.string().min(1),
  customerName: z.string().trim().min(1).max(80),
  customerPhone: z.string().trim().max(20).optional(),
  paymentMethod: z.enum(['cash', 'online']),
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

export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const parsed = PlaceOrderSchema.safeParse(input)
  if (!parsed.success) return fail('Please check your details and try again.')
  const data = parsed.data

  const restaurant = await getRequestRestaurant()
  if (!restaurant) return fail('Restaurant not found')
  if (restaurant.isAvailable === false) return fail('The restaurant is not accepting orders right now.')

  const table = await validateTableForRestaurant(data.tableId, restaurant._id.toString())
  if (!table) return fail('Invalid table. Please scan the QR code on your table again.')

  let gateway: 'cash' | 'jazzcash' | 'easypaisa' = 'cash'
  if (data.paymentMethod === 'online') {
    const online = getOnlineGateways()[0]
    if (!online) return fail('Online payment is not available. Please choose cash.')
    gateway = online as typeof gateway
  }

  await connectToDatabase()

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

  const order = await Order.create({
    restaurant: restaurant._id,
    table: table._id,
    tableNumber: table.tableNumber,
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

  return {
    success: true,
    order: {
      id: order._id.toString(),
      orderNumber: order.orderNumber,
      trackingToken: order.trackingToken,
      total: order.total,
      paymentMethod: order.paymentMethod,
    },
  }
}
