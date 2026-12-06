import { NextResponse } from 'next/server'
import { z } from 'zod'
import { adminContext, badRequest, handleError, notFound, unauthorized } from '@/lib/api'
import { completeWaiterRequest, listWaiterRequests } from '@/lib/services/waiter'

export async function GET() {
  const ctx = await adminContext()
  if (!ctx) return unauthorized()
  return NextResponse.json({ requests: await listWaiterRequests(ctx.restaurantId) })
}

export async function PATCH(request: Request) {
  try {
    const ctx = await adminContext()
    if (!ctx) return unauthorized()
    const parsed = z.object({ id: z.string().min(1) }).safeParse(await request.json())
    if (!parsed.success) return badRequest()
    const updated = await completeWaiterRequest(parsed.data.id, ctx.restaurantId, ctx.adminId)
    if (!updated) return notFound()
    return NextResponse.json({ success: true, request: updated })
  } catch (err) {
    return handleError(err)
  }
}
