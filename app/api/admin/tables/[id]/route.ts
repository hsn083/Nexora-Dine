import { NextResponse } from 'next/server'
import { z } from 'zod'
import { connectToDatabase } from '@/lib/db'
import { Table } from '@/lib/models/Table'
import { adminContext, badRequest, handleError, notFound, unauthorized } from '@/lib/api'
import { isValidObjectId } from '@/lib/utils'

const schema = z.object({
  tableNumber: z.string().trim().min(1).optional(),
  name: z.string().optional(),
  capacity: z.coerce.number().min(1).optional(),
  status: z.enum(['active', 'inactive', 'maintenance']).optional(),
  isActive: z.boolean().optional(),
})

type Ctx = { params: Promise<{ id: string }> }

export async function PUT(request: Request, { params }: Ctx) {
  try {
    const ctx = await adminContext()
    if (!ctx) return unauthorized()
    const { id } = await params
    if (!isValidObjectId(id)) return notFound()
    const parsed = schema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    await connectToDatabase()
    const table = await Table.findOneAndUpdate({ _id: id, restaurant: ctx.restaurantId }, { $set: parsed.data }, { new: true }).lean()
    if (!table) return notFound()
    return NextResponse.json({ table })
  } catch (err) {
    return handleError(err)
  }
}

export async function DELETE(_request: Request, { params }: Ctx) {
  try {
    const ctx = await adminContext()
    if (!ctx) return unauthorized()
    const { id } = await params
    if (!isValidObjectId(id)) return notFound()
    await connectToDatabase()
    await Table.deleteOne({ _id: id, restaurant: ctx.restaurantId })
    return NextResponse.json({ success: true })
  } catch (err) {
    return handleError(err)
  }
}
