import 'server-only'
import { connectToDatabase } from '../db'
import Table from '../models/Table'
import { isValidObjectId } from '../utils'

export async function getTableByToken(publicToken: string) {
  await connectToDatabase()
  return Table.findOne({ publicToken, isActive: true, status: 'active' })
    .select('_id tableNumber publicToken')
    .lean()
}

export async function validateTableForRestaurant(tableId: string, restaurantId: string) {
  if (!isValidObjectId(tableId)) return null
  await connectToDatabase()
  return Table.findOne({ _id: tableId, restaurant: restaurantId, isActive: true })
    .select('_id tableNumber')
    .lean()
}

export async function listTables(restaurantId: string) {
  await connectToDatabase()
  return Table.find({ restaurant: restaurantId }).sort({ tableNumber: 1 }).lean()
}
