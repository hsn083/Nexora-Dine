import { NextResponse } from 'next/server'
import { adminContext, badRequest, handleError, notFound, unauthorized } from '@/lib/api'
import { updateOrderStatus } from '@/lib/services/orders'
import { orderStatusSchema } from '@/lib/validations'

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await adminContext()
    if (!ctx) return unauthorized()
    const parsed = orderStatusSchema.safeParse(await request.json())
    if (!parsed.success) return badRequest('Invalid status')
    const { id } = await params
    const order = await updateOrderStatus(id, ctx.restaurantId, parsed.data.status, ctx.adminId, parsed.data.rejectionReason)
    if (!order) return notFound('Order not found')
    return NextResponse.json({ success: true, status: order.status, paymentStatus: order.paymentStatus })
  } catch (err) {
    return handleError(err)
  }
}
