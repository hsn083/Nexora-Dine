import 'server-only'
import mongoose from 'mongoose'
import { connectToDatabase } from '../db'
import Order from '../models/Order'
import Table from '../models/Table'

const oid = (id: string) => new mongoose.Types.ObjectId(id)

export async function getDashboardStats(restaurantId: string) {
  await connectToDatabase()
  const rid = oid(restaurantId) // aggregate() does NOT auto-cast strings to ObjectId
  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

  const [totalOrders, todayOrders, pendingOrders, completedOrders, activeTables, revenue, popularItems] =
    await Promise.all([
      Order.countDocuments({ restaurant: rid }),
      Order.countDocuments({ restaurant: rid, createdAt: { $gte: todayStart } }),
      Order.countDocuments({ restaurant: rid, status: 'new' }),
      Order.countDocuments({ restaurant: rid, status: 'completed' }),
      Table.countDocuments({ restaurant: rid, isActive: true, status: 'active' }),
      Order.aggregate([
        { $match: { restaurant: rid, paymentStatus: 'paid' } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$total' },
            todayRevenue: {
              $sum: { $cond: [{ $gte: ['$createdAt', todayStart] }, '$total', 0] },
            },
            monthRevenue: {
              $sum: { $cond: [{ $gte: ['$createdAt', monthStart] }, '$total', 0] },
            },
          },
        },
      ]),
      Order.aggregate([
        { $match: { restaurant: rid, status: { $ne: 'rejected' } } },
        { $unwind: '$items' },
        { $group: { _id: '$items.name', count: { $sum: '$items.quantity' } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),
    ])
  const revenueStats = revenue[0] ?? { totalRevenue: 0, todayRevenue: 0, monthRevenue: 0 }

  return {
    totalOrders, todayOrders, pendingOrders, completedOrders,
    totalRevenue: revenueStats.totalRevenue, todayRevenue: revenueStats.todayRevenue,
    monthRevenue: revenueStats.monthRevenue, activeTables,
    popularItems: popularItems as { _id: string; count: number }[],
  }
}

export async function getSalesReport(restaurantId: string, from?: string | null, to?: string | null) {
  await connectToDatabase()
  const match: Record<string, any> = { restaurant: oid(restaurantId), paymentStatus: 'paid' }
  if (from || to) {
    match.createdAt = {}
    if (from) match.createdAt.$gte = new Date(from)
    if (to) match.createdAt.$lte = new Date(to)
  } else {
    const since = new Date()
    since.setDate(since.getDate() - 30)
    match.createdAt = { $gte: since }
  }
  const daily = await Order.aggregate([
    { $match: match },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        revenue: { $sum: '$total' },
        orders: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ])
  return daily as { _id: string; revenue: number; orders: number }[]
}
