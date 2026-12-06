import { NextResponse } from 'next/server'
import { z } from 'zod'
import { connectToDatabase } from '@/lib/db'
import { MenuItem } from '@/lib/models/MenuItem'
import { Category } from '@/lib/models/Category'
import { adminContext, badRequest, handleError, unauthorized } from '@/lib/api'
import { isValidObjectId } from '@/lib/utils'

const schema = z.object({
  categoryId: z.string().min(1),
  name: z.string().trim().min(2),
  slug: z.string().trim().toLowerCase().min(2),
  description: z.string().optional(),
  price: z.coerce.number().min(0),
  imageUrl: z.string().optional(),
  isAvailable: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isVegetarian: z.boolean().default(false),
  labels: z.array(z.string()).default([]),
  displayOrder: z.coerce.number().default(0),
  variations: z.array(z.object({ name: z.string().min(1), priceAdjustment: z.coerce.number().default(0) })).default([]),
  addOns: z.array(z.object({ name: z.string().min(1), price: z.coerce.number().min(0) })).default([]),
})

export async function GET() {
  const ctx = await adminContext()
  if (!ctx) return unauthorized()
  await connectToDatabase()
  const items = await MenuItem.find({ restaurant: ctx.restaurantId }).sort({ displayOrder: 1, name: 1 }).lean()
  return NextResponse.json({ items })
}

export async function POST(request: Request) {
  try {
    const ctx = await adminContext()
    if (!ctx) return unauthorized()
    const parsed = schema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    const { categoryId, ...rest } = parsed.data
    if (!isValidObjectId(categoryId)) return badRequest('Invalid category')
    await connectToDatabase()
    const category = await Category.exists({ _id: categoryId, restaurant: ctx.restaurantId })
    if (!category) return badRequest('Category not found')
    // The model field is `category` (the old code passed `categoryId`, which Mongoose silently dropped).
    const item = await MenuItem.create({ ...rest, category: categoryId, restaurant: ctx.restaurantId })
    return NextResponse.json({ item }, { status: 201 })
  } catch (err) {
    return handleError(err)
  }
}
