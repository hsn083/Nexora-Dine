import { createHash } from 'node:crypto'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { badRequest, handleError } from '@/lib/api'
import { clearAdminCookie } from '@/lib/auth'
import { connectToDatabase } from '@/lib/db'
import { Admin } from '@/lib/models/Admin'
import { consumePasswordResetLimit, getClientAddress, rateLimitKey } from '@/lib/password-reset'
import { hashAdminPassword, isValidAdminPassword } from '@/lib/passwords'

const schema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{32,128}$/),
  newPassword: z.string().min(8).max(72),
  confirmPassword: z.string().min(1).max(72),
})

export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json().catch(() => null))
    if (!parsed.success || !isValidAdminPassword(parsed.data.newPassword)) {
      return badRequest('Reset link or password is invalid')
    }
    if (parsed.data.newPassword !== parsed.data.confirmPassword) {
      return badRequest('New password and confirmation do not match')
    }

    await connectToDatabase()
    const address = getClientAddress(request)
    if (!(await consumePasswordResetLimit(rateLimitKey('reset-ip', address), 20))) {
      return NextResponse.json(
        { error: 'Too many reset attempts. Please try again in 15 minutes.' },
        { status: 429, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    const tokenHash = createHash('sha256').update(parsed.data.token).digest('hex')
    const now = new Date()
    const admin = await Admin.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: { $gt: now },
      isActive: true,
    }).select('_id')
    if (!admin) return badRequest('This password reset link is invalid or has expired')

    const passwordHash = await hashAdminPassword(parsed.data.newPassword)
    const result = await Admin.updateOne(
      {
        _id: admin._id,
        passwordResetTokenHash: tokenHash,
        passwordResetExpiresAt: { $gt: now },
        isActive: true,
      },
      {
        $set: { password: passwordHash, passwordChangedAt: now },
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
    if (result.modifiedCount !== 1) return badRequest('This password reset link is invalid or has expired')

    await clearAdminCookie()
    return NextResponse.json(
      { success: true, message: 'Password reset. Sign in with your new password.' },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return handleError(error)
  }
}
