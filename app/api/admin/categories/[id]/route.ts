import { NextResponse } from 'next/server'
import { z } from 'zod'
import { connectToDatabase } from '@/lib/db'
import { Category } from '@/lib/models/Category'
import { MenuItem } from '@/lib/models/MenuItem'
import { adminContext, badRequest, handleError, notFound, unauthorized } from '@/lib/api'
import { isValidObjectId } from '@/lib/utils'

const schema = z.object({
  name: z.string().trim().min(2).optional(),
  slug: z.string().trim().toLowerCase().min(2).optional(),
  description: z.string().optional(),
  imageUrl: z.string().optional(),
  displayOrder: z.coerce.number().optional(),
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
    const category = await Category.findOneAndUpdate(
      { _id: id, restaurant: ctx.restaurantId },
      { $set: parsed.data },
      { new: true }
    ).lean()
    if (!category) return notFound()
    return NextResponse.json({ category })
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
    const inUse = await MenuItem.exists({ category: id, restaurant: ctx.restaurantId })
    if (inUse) {
      return NextResponse.json({ error: 'This category still has menu items. Move or delete them first.' }, { status: 409 })
    }
    await Category.deleteOne({ _id: id, restaurant: ctx.restaurantId })
    return NextResponse.json({ success: true })
  } catch (err) {
    return handleError(err)
  }
}
