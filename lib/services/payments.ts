import 'server-only'
import { connectToDatabase } from '../db'
import Order from '../models/Order'
import Payment from '../models/Payment'

export async function listPayments(restaurantId: string, filters: { status?: string; gateway?: string } = {}) {
  await connectToDatabase()
  const query: Record<string, unknown> = { restaurant: restaurantId }
  if (filters.status) query.status = filters.status
  if (filters.gateway) query.gateway = filters.gateway
  return Payment.find(query)
    .select('_id order transactionReference gatewayReference gateway amount currency status paidAt createdAt')
    .sort({ createdAt: -1 })
    .limit(300)
    .populate({ path: 'order', select: 'orderNumber tableNumber', model: Order })
    .lean()
}
