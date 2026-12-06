import { NextResponse } from 'next/server'
import { adminContext, unauthorized } from '@/lib/api'
import { listPayments } from '@/lib/services/payments'

export async function GET(request: Request) {
  const ctx = await adminContext()
  if (!ctx) return unauthorized()
  const { searchParams } = new URL(request.url)
  const payments = await listPayments(ctx.restaurantId, {
    status: searchParams.get('status') || undefined,
    gateway: searchParams.get('gateway') || undefined,
  })
  return NextResponse.json({ payments })
}
