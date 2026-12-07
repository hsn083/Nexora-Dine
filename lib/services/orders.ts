import 'server-only'
import { connectToDatabase } from '../db'
import Order, { type IOrder } from '../models/Order'
import Payment from '../models/Payment'
import { escapeRegex, isValidObjectId } from '../utils'

const ORDER_LIST_FIELDS =
  '_id orderNumber tableNumber customer.name customer.phone items.name items.quantity items.variations.name total paymentMethod paymentStatus status createdAt'

export async function getOrderForTracking(orderId: string, trackingToken: string) {
  await connectToDatabase()
  if (!isValidObjectId(orderId) || !trackingToken) return null
  return Order.findOne({ _id: orderId, trackingToken })
    .select('_id orderNumber tableNumber trackingToken status paymentStatus paymentMethod total items.name items.quantity items.price items.variations.name rejectionReason customer.name customer.phone createdAt updatedAt')
    .lean()
}

export async function getOrdersForTracking(requested: { id: string; token: string }[]) {
  await connectToDatabase()
  const valid = requested.filter((item) => isValidObjectId(item.id) && item.token.length > 0)
  if (valid.length === 0) return []

  return Order.find({
    $or: valid.map(({ id, token }) => ({ _id: id, trackingToken: token })),
  })
    .select('_id status total')
    .lean()
}

export type OrderFilters = {
  status?: string
  paymentMethod?: string
  paymentStatus?: string
  search?: string
  from?: string
  to?: string
}

export async function listOrders(restaurantId: string, filters: OrderFilters = {}, limit = 200) {
  await connectToDatabase()
  const query: Record<string, any> = { restaurant: restaurantId }
  if (filters.status) query.status = filters.status
  if (filters.paymentMethod) query.paymentMethod = filters.paymentMethod
  if (filters.paymentStatus) query.paymentStatus = filters.paymentStatus
  if (filters.search) {
    const rx = new RegExp(escapeRegex(filters.search), 'i')
    query.$or = [{ orderNumber: rx }, { 'customer.name': rx }, { 'customer.phone': rx }]
  }
  if (filters.from || filters.to) {
    query.createdAt = {}
    if (filters.from) query.createdAt.$gte = new Date(filters.from)
    if (filters.to) query.createdAt.$lte = new Date(filters.to)
  }
  return Order.find(query).select(ORDER_LIST_FIELDS).sort({ createdAt: -1 }).limit(limit).lean()
}

export async function getRecentOrders(restaurantId: string, limit = 8) {
  await connectToDatabase()
  return Order.find({ restaurant: restaurantId })
    .select(ORDER_LIST_FIELDS)
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean()
}

export async function updateOrderStatus(
  orderId: string,
  restaurantId: string,
  status: IOrder['status'],
  changedBy: string,
  note?: string
) {
  await connectToDatabase()
  if (!isValidObjectId(orderId)) return null
  const order = await Order.findOne({ _id: orderId, restaurant: restaurantId })
  if (!order) return null

  order.status = status
  if (status === 'rejected' && note) order.rejectionReason = note
  order.statusHistory.push({ status, changedBy, changedAt: new Date(), note })

  // Cash is collected when the order is handed over, so it becomes "paid" on completion.
  if (status === 'completed' && order.paymentMethod === 'cash' && order.paymentStatus === 'pending') {
    order.paymentStatus = 'paid'
    await Payment.updateMany({ order: order._id, status: 'pending' }, { status: 'paid', paidAt: new Date() })
  }

  await order.save()
  return order
}
