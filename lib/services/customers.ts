import 'server-only'
import { connectToDatabase } from '../db'
import Customer from '../models/Customer'

export async function listCustomers(restaurantId: string) {
  await connectToDatabase()
  return Customer.find({ restaurant: restaurantId })
    .select('_id name phone totalOrders totalSpent lastOrderAt')
    .sort({ totalOrders: -1, name: 1 })
    .limit(500)
    .lean()
}
