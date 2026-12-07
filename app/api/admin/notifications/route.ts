import { NextResponse } from 'next/server'
import { adminContext, handleError, unauthorized } from '@/lib/api'
import Order from '@/lib/models/Order'
import WaiterRequest from '@/lib/models/WaiterRequest'

export async function GET() {
  try {
    const ctx = await adminContext()
    if (!ctx) return unauthorized()

    const restaurant = { restaurant: ctx.restaurantId }
    const [orders, waiterRequests, latestOrder, latestWaiterRequest] = await Promise.all([
      Order.countDocuments({ ...restaurant, status: 'new' }),
      WaiterRequest.countDocuments({ ...restaurant, status: 'pending' }),
      Order.findOne(restaurant).sort({ createdAt: -1 }).select('_id').lean(),
      WaiterRequest.findOne(restaurant).sort({ createdAt: -1 }).select('_id').lean(),
    ])

    return NextResponse.json(
      {
        orders,
        waiterRequests,
        latestOrderId: latestOrder?._id.toString() ?? null,
        latestWaiterRequestId: latestWaiterRequest?._id.toString() ?? null,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return handleError(error)
  }
}
