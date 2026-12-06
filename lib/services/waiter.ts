import 'server-only'
import { connectToDatabase } from '../db'
import WaiterRequest from '../models/WaiterRequest'
import { isValidObjectId } from '../utils'

export async function createWaiterRequest(data: {
  restaurantId: string
  tableId: string
  tableNumber: string | number
  type: 'call_waiter' | 'water' | 'assistance'
  note?: string
}) {
  await connectToDatabase()
  // Avoid spamming: one pending request of the same type per table.
  const existing = await WaiterRequest.findOne({ table: data.tableId, type: data.type, status: 'pending' }).lean()
  if (existing) return existing
  return WaiterRequest.create({
    restaurant: data.restaurantId,
    table: data.tableId,
    tableNumber: data.tableNumber,
    type: data.type,
    note: data.note,
    status: 'pending',
  })
}

export async function listWaiterRequests(restaurantId: string) {
  await connectToDatabase()
  return WaiterRequest.find({ restaurant: restaurantId }).sort({ status: -1, createdAt: -1 }).limit(100).lean()
}

export async function completeWaiterRequest(id: string, restaurantId: string, adminId?: string) {
  await connectToDatabase()
  if (!isValidObjectId(id)) return null
  return WaiterRequest.findOneAndUpdate(
    { _id: id, restaurant: restaurantId },
    { status: 'completed', completedAt: new Date(), completedBy: adminId },
    { new: true }
  ).lean()
}
