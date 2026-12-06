import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import mongoose from 'mongoose'
import { z } from 'zod'
import { adminContext, badRequest, handleError, unauthorized } from '@/lib/api'
import { connectToDatabase } from '@/lib/db'
import { Admin } from '@/lib/models/Admin'
import Customer from '@/lib/models/Customer'
import Order from '@/lib/models/Order'
import Payment from '@/lib/models/Payment'
import WaiterRequest from '@/lib/models/WaiterRequest'
import { isValidObjectId } from '@/lib/utils'

const resetSchema = z.object({
  confirmation: z.literal('RESET'),
  password: z.string().min(1).max(256),
})

export async function POST(request: Request) {
  try {
    const ctx = await adminContext()
    if (!ctx) return unauthorized()
    if (!isValidObjectId(ctx.adminId) || !isValidObjectId(ctx.restaurantId)) return unauthorized()

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return badRequest()
    }
    const parsed = resetSchema.safeParse(body)
    if (!parsed.success) return badRequest('Type RESET and enter your admin password to confirm')

    await connectToDatabase()
    const restaurantId = new mongoose.Types.ObjectId(ctx.restaurantId)
    const admin = await Admin.findOne({
      _id: ctx.adminId,
      restaurant: restaurantId,
      isActive: true,
    }).select('+password')

    if (!admin) return unauthorized()
    if (admin.role !== 'owner' && admin.role !== 'manager') {
      return NextResponse.json({ error: 'Only owners and managers can reset restaurant data' }, { status: 403 })
    }
    if (!(await admin.comparePassword(parsed.data.password))) {
      return NextResponse.json({ error: 'The admin password is incorrect' }, { status: 403 })
    }

    const session = await mongoose.startSession()
    try {
      await session.withTransaction(async () => {
        await Order.deleteMany({ restaurant: restaurantId }, { session })
        await Payment.deleteMany({ restaurant: restaurantId }, { session })
        await Customer.deleteMany({ restaurant: restaurantId }, { session })
        await WaiterRequest.deleteMany({ restaurant: restaurantId }, { session })
      })
    } finally {
      await session.endSession()
    }

    for (const path of [
      '/admin',
      '/admin/orders',
      '/admin/customers',
      '/admin/payments',
      '/admin/waiter-requests',
      '/admin/reports',
      '/admin/settings',
    ]) {
      revalidatePath(path)
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    const mongoError = err as { code?: number; message?: string }
    if (mongoError?.code === 20 && /transaction numbers are only allowed/i.test(mongoError.message ?? '')) {
      console.error(err)
      return NextResponse.json(
        { error: 'Atomic reset requires MongoDB transactions. This database does not support them, so no records were changed.' },
        { status: 503 }
      )
    }
    return handleError(err)
  }
}
