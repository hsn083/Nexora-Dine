import { NextResponse } from 'next/server'
import { adminContext, unauthorized } from '@/lib/api'
import { getDashboardStats, getSalesReport } from '@/lib/services/dashboard'

export async function GET(request: Request) {
  const ctx = await adminContext()
  if (!ctx) return unauthorized()
  const { searchParams } = new URL(request.url)
  const [stats, daily] = await Promise.all([
    getDashboardStats(ctx.restaurantId),
    getSalesReport(ctx.restaurantId, searchParams.get('from'), searchParams.get('to')),
  ])
  return NextResponse.json({ stats, daily })
}
