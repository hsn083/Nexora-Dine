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
  const [pending, completed] = await Promise.all([
    WaiterRequest.find({ restaurant: restaurantId, status: 'pending' })
      .select('_id tableNumber type status note createdAt')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
    WaiterRequest.find({ restaurant: restaurantId, status: 'completed' })
      .select('_id tableNumber type status note createdAt')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
  ])
  return [...pending, ...completed].slice(0, 100)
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
