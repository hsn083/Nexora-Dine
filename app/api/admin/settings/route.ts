import { NextResponse } from 'next/server'
import { z } from 'zod'
import { connectToDatabase } from '@/lib/db'
import { Restaurant } from '@/lib/models/Restaurant'
import { adminContext, badRequest, handleError, notFound, unauthorized } from '@/lib/api'

const schema = z.object({
  name: z.string().trim().min(2).optional(),
  slug: z.string().trim().toLowerCase().min(2).optional(),
  description: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  currency: z.string().optional(),
  taxRate: z.coerce.number().min(0).max(100).optional(),
  serviceCharge: z.coerce.number().min(0).max(100).optional(),
  latitude: z.number().finite().min(-90).max(90).nullable().optional(),
  longitude: z.number().finite().min(-180).max(180).nullable().optional(),
  orderRadiusMeters: z.coerce.number().finite().min(1).max(5000).optional(),
  locationVerificationEnabled: z.boolean().optional(),
  tableSessionEnabled: z.boolean().optional(),
  openingTime: z.string().optional(),
  closingTime: z.string().optional(),
  isAvailable: z.boolean().optional(),
}).superRefine((settings, context) => {
  const updatesLatitude = settings.latitude !== undefined
  const updatesLongitude = settings.longitude !== undefined
  if (updatesLatitude !== updatesLongitude) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Restaurant latitude and longitude must be configured together.',
    })
  }
  if ((settings.latitude === null) !== (settings.longitude === null)) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Restaurant latitude and longitude must be cleared together.',
    })
  }
})

export async function GET() {
  const ctx = await adminContext()
  if (!ctx) return unauthorized()
  await connectToDatabase()
  const restaurant = await Restaurant.findById(ctx.restaurantId).lean()
  if (!restaurant) return notFound()
  return NextResponse.json({ restaurant })
}

export async function PUT(request: Request) {
  try {
    const ctx = await adminContext()
    if (!ctx) return unauthorized()
    if (ctx.role === 'staff') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const parsed = schema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    await connectToDatabase()
    const restaurant = await Restaurant.findByIdAndUpdate(ctx.restaurantId, { $set: parsed.data }, { new: true }).lean()
    if (!restaurant) return notFound()
    return NextResponse.json({ restaurant })
  } catch (err) {
    return handleError(err)
  }
}
