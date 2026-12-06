import { createHash } from 'node:crypto'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { badRequest, handleError } from '@/lib/api'
import { clearAdminCookie } from '@/lib/auth'
import { connectToDatabase } from '@/lib/db'
import { Admin } from '@/lib/models/Admin'
import { consumePasswordResetLimit, getClientAddress, rateLimitKey } from '@/lib/password-reset'

const schema = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{32,128}$/) })
const NO_STORE = { 'Cache-Control': 'no-store' }

export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json().catch(() => null))
    if (!parsed.success) return badRequest('This email verification link is invalid or has expired')

    await connectToDatabase()
    const address = getClientAddress(request)
    if (!(await consumePasswordResetLimit(rateLimitKey('email-verify-ip', address), 20))) {
      return NextResponse.json(
        { error: 'Too many verification attempts. Please try again in 15 minutes.' },
        { status: 429, headers: NO_STORE }
      )
    }

    const tokenHash = createHash('sha256').update(parsed.data.token).digest('hex')
    const now = new Date()
    const admin = await Admin.findOne({
      emailChangeTokenHash: tokenHash,
      emailChangeExpiresAt: { $gt: now },
      isActive: true,
    }).select('_id +pendingEmail')
    if (!admin?.pendingEmail) return badRequest('This email verification link is invalid or has expired')

    let updated
    try {
      updated = await Admin.updateOne(
        {
          _id: admin._id,
          isActive: true,
          pendingEmail: admin.pendingEmail,
          emailChangeTokenHash: tokenHash,
          emailChangeExpiresAt: { $gt: now },
        },
        {
          $set: { email: admin.pendingEmail },
          $inc: { authVersion: 1 },
          $unset: {
            pendingEmail: 1,
            emailChangeTokenHash: 1,
            emailChangeExpiresAt: 1,
            passwordResetTokenHash: 1,
            passwordResetExpiresAt: 1,
          },
        }
      )
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        await Admin.updateOne(
          { _id: admin._id, emailChangeTokenHash: tokenHash },
          { $unset: { pendingEmail: 1, emailChangeTokenHash: 1, emailChangeExpiresAt: 1 } }
        )
        return NextResponse.json({ error: 'That email address is already in use' }, { status: 409, headers: NO_STORE })
      }
      throw error
    }

    if (updated.modifiedCount !== 1) return badRequest('This email verification link is invalid or has expired')

    await clearAdminCookie()
    return NextResponse.json(
      { success: true, message: 'Email address updated. Sign in with your new email address.' },
      { headers: NO_STORE }
    )
  } catch (error) {
    return handleError(error)
  }
}
