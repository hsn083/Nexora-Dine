import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getOrdersForTracking } from '@/lib/services/orders'

const requestSchema = z.object({
  orders: z
    .array(
      z.object({
        id: z.string().regex(/^[0-9a-f]{24}$/i),
        token: z.string().min(1).max(128),
      })
    )
    .min(1)
    .max(10),
})

export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid order tracking request' }, { status: 400 })
  }

  const orders = await getOrdersForTracking(parsed.data.orders)
  return NextResponse.json(
    { orders: orders.map((order) => ({ id: order._id.toString(), status: order.status, total: order.total })) },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}
