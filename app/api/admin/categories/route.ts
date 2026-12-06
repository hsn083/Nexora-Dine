import { NextResponse } from 'next/server'
import { z } from 'zod'
import { connectToDatabase } from '@/lib/db'
import { Category } from '@/lib/models/Category'
import { adminContext, badRequest, handleError, unauthorized } from '@/lib/api'

const schema = z.object({
  name: z.string().trim().min(2),
  slug: z.string().trim().toLowerCase().min(2),
  description: z.string().optional(),
  imageUrl: z.string().optional(),
  displayOrder: z.coerce.number().default(0),
  isActive: z.boolean().default(true),
})

export async function GET() {
  const ctx = await adminContext()
  if (!ctx) return unauthorized()
  await connectToDatabase()
  const categories = await Category.find({ restaurant: ctx.restaurantId }).sort({ displayOrder: 1, name: 1 }).lean()
  return NextResponse.json({ categories })
}

export async function POST(request: Request) {
  try {
    const ctx = await adminContext()
    if (!ctx) return unauthorized()
    const parsed = schema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    await connectToDatabase()
    const category = await Category.create({ ...parsed.data, restaurant: ctx.restaurantId })
    return NextResponse.json({ category }, { status: 201 })
  } catch (err) {
    return handleError(err)
  }
}
