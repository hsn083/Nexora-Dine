import { NextResponse } from 'next/server'
import { z } from 'zod'
import { connectToDatabase } from '@/lib/db'
import { MenuItem } from '@/lib/models/MenuItem'
import { Category } from '@/lib/models/Category'
import { adminContext, badRequest, handleError, notFound, unauthorized } from '@/lib/api'
import { isValidObjectId } from '@/lib/utils'

const schema = z.object({
  categoryId: z.string().min(1).optional(),
  name: z.string().trim().min(2).optional(),
  slug: z.string().trim().toLowerCase().min(2).optional(),
  description: z.string().optional(),
  price: z.coerce.number().min(0).optional(),
  imageUrl: z.string().optional(),
  isAvailable: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isVegetarian: z.boolean().optional(),
  labels: z.array(z.string()).optional(),
  displayOrder: z.coerce.number().optional(),
  variations: z.array(z.object({ name: z.string().min(1), priceAdjustment: z.coerce.number().default(0) })).optional(),
  addOns: z.array(z.object({ name: z.string().min(1), price: z.coerce.number().min(0) })).optional(),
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
    const { categoryId, ...rest } = parsed.data
    const update: Record<string, unknown> = { ...rest }
    await connectToDatabase()
    if (categoryId) {
      if (!isValidObjectId(categoryId) || !(await Category.exists({ _id: categoryId, restaurant: ctx.restaurantId }))) {
        return badRequest('Category not found')
      }
      update.category = categoryId
    }
    const item = await MenuItem.findOneAndUpdate({ _id: id, restaurant: ctx.restaurantId }, { $set: update }, { new: true }).lean()
    if (!item) return notFound()
    return NextResponse.json({ item })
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
    await MenuItem.deleteOne({ _id: id, restaurant: ctx.restaurantId })
    return NextResponse.json({ success: true })
  } catch (err) {
    return handleError(err)
  }
}
