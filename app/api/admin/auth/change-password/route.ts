import { NextResponse } from 'next/server'
import { z } from 'zod'
import { adminContext, badRequest, handleError, unauthorized } from '@/lib/api'
import { clearAdminCookie } from '@/lib/auth'
import { connectToDatabase } from '@/lib/db'
import { Admin } from '@/lib/models/Admin'
import { hashAdminPassword, isValidAdminPassword } from '@/lib/passwords'
import { isValidObjectId } from '@/lib/utils'

const schema = z.object({
  currentPassword: z.string().min(1).max(256),
  newPassword: z.string().min(8).max(72),
  confirmPassword: z.string().min(1).max(72),
})

export async function POST(request: Request) {
  try {
    const context = await adminContext()
    if (!context) return unauthorized()
    if (!isValidObjectId(context.adminId) || !isValidObjectId(context.restaurantId)) return unauthorized()

    const parsed = schema.safeParse(await request.json().catch(() => null))
    if (!parsed.success || !isValidAdminPassword(parsed.data.newPassword)) {
      return badRequest('New password must be at least 8 characters and no more than 72 UTF-8 bytes')
    }
    if (parsed.data.newPassword !== parsed.data.confirmPassword) {
      return badRequest('New password and confirmation do not match')
    }

    await connectToDatabase()
    const admin = await Admin.findOne({
      _id: context.adminId,
      restaurant: context.restaurantId,
      isActive: true,
    }).select('+password')
    if (!admin) return unauthorized()
    if (!(await admin.comparePassword(parsed.data.currentPassword))) {
      return NextResponse.json({ error: 'Current password is incorrect' }, { status: 403 })
    }

    const passwordHash = await hashAdminPassword(parsed.data.newPassword)
    const changedAt = new Date()
    const result = await Admin.updateOne(
      {
        _id: admin._id,
        restaurant: context.restaurantId,
        isActive: true,
        password: admin.password,
        $or: [
          { authVersion: admin.authVersion ?? 0 },
          { authVersion: { $exists: false } },
        ],
      },
      {
        $set: { password: passwordHash, passwordChangedAt: changedAt },
        $inc: { authVersion: 1 },
        $unset: {
          passwordResetTokenHash: 1,
          passwordResetExpiresAt: 1,
          pendingEmail: 1,
          emailChangeTokenHash: 1,
          emailChangeExpiresAt: 1,
        },
      }
    )

    if (result.modifiedCount !== 1) {
      return NextResponse.json({ error: 'Password changed in another request. Sign in again and retry.' }, { status: 409 })
    }

    await clearAdminCookie()
    return NextResponse.json(
      { success: true, message: 'Password updated. Sign in again with your new password.' },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return handleError(error)
  }
}
