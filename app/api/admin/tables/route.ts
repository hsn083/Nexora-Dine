import { NextResponse } from 'next/server'
import { z } from 'zod'
import { connectToDatabase } from '@/lib/db'
import { Table } from '@/lib/models/Table'
import { adminContext, badRequest, handleError, unauthorized } from '@/lib/api'

const schema = z.object({
  tableNumber: z.string().trim().min(1),
  name: z.string().optional(),
  capacity: z.coerce.number().min(1).default(4),
  status: z.enum(['active', 'inactive', 'maintenance']).default('active'),
  isActive: z.boolean().default(true),
})

export async function GET() {
  const ctx = await adminContext()
  if (!ctx) return unauthorized()
  await connectToDatabase()
  const tables = await Table.find({ restaurant: ctx.restaurantId }).sort({ tableNumber: 1 }).lean()
  return NextResponse.json({ tables })
}

export async function POST(request: Request) {
  try {
    const ctx = await adminContext()
    if (!ctx) return unauthorized()
    const parsed = schema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    await connectToDatabase()
    const table = await Table.create({ ...parsed.data, restaurant: ctx.restaurantId })
    return NextResponse.json({ table }, { status: 201 })
  } catch (err) {
    return handleError(err)
  }
}
