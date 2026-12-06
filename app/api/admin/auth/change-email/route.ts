import { createHash, randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { adminContext, badRequest, handleError, unauthorized } from '@/lib/api'
import { connectToDatabase } from '@/lib/db'
import { Admin } from '@/lib/models/Admin'
import { getEmailConfiguration, sendEmailChangeVerificationEmail } from '@/lib/password-reset-email'
import { consumePasswordResetLimit, getClientAddress, rateLimitKey } from '@/lib/password-reset'
import { isValidObjectId } from '@/lib/utils'

const schema = z.object({
  newEmail: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  currentPassword: z.string().min(1).max(256),
})

const NO_STORE = { 'Cache-Control': 'no-store' }

export async function POST(request: Request) {
  try {
    const context = await adminContext()
    if (!context) return unauthorized()
    if (!isValidObjectId(context.adminId) || !isValidObjectId(context.restaurantId)) return unauthorized()

    const parsed = schema.safeParse(await request.json().catch(() => null))
    if (!parsed.success) return badRequest('Enter a valid email address and your current password')
    if (Buffer.byteLength(parsed.data.currentPassword, 'utf8') > 72) {
      return NextResponse.json({ error: 'Current password is incorrect' }, { status: 403, headers: NO_STORE })
    }

    await connectToDatabase()
    const address = getClientAddress(request)
    if (!(await consumePasswordResetLimit(rateLimitKey('email-change-ip', address), 20)) ||
        !(await consumePasswordResetLimit(rateLimitKey('email-change-admin', context.adminId), 5))) {
      return NextResponse.json(
        { error: 'Too many email change requests. Please try again in 15 minutes.' },
        { status: 429, headers: NO_STORE }
      )
    }

    const admin = await Admin.findOne({
      _id: context.adminId,
      restaurant: context.restaurantId,
      isActive: true,
    }).select('+password')
    if (!admin) return unauthorized()
    if (!admin.password) throw new Error('Admin password hash was not selected for email verification')
    if (!(await admin.comparePassword(parsed.data.currentPassword))) {
      return NextResponse.json({ error: 'Current password is incorrect' }, { status: 403, headers: NO_STORE })
    }
    if (admin.email === parsed.data.newEmail) return badRequest('Enter a different email address')

    const emailConfig = getEmailConfiguration()
    if (!emailConfig.configuration) {
      return NextResponse.json({ error: emailConfig.error }, { status: 503, headers: NO_STORE })
    }

    const existing = await Admin.findOne({ email: parsed.data.newEmail, _id: { $ne: admin._id } }).select('_id')
    if (existing) {
      return NextResponse.json({ error: 'That email address is already in use' }, { status: 409, headers: NO_STORE })
    }

    const token = randomBytes(32).toString('base64url')
    const tokenHash = createHash('sha256').update(token).digest('hex')
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000)
    const stored = await Admin.updateOne(
      {
        _id: admin._id,
        restaurant: context.restaurantId,
        isActive: true,
        email: admin.email,
        password: admin.password,
        $or: [
          { authVersion: admin.authVersion ?? 0 },
          { authVersion: { $exists: false } },
        ],
      },
      {
        $set: {
          pendingEmail: parsed.data.newEmail,
          emailChangeTokenHash: tokenHash,
          emailChangeExpiresAt: expiresAt,
        },
      }
    )
    if (stored.modifiedCount !== 1) {
      return NextResponse.json(
        { error: 'Your account changed during this request. Refresh the page and try again.' },
        { status: 409, headers: NO_STORE }
      )
    }

    const sent = await sendEmailChangeVerificationEmail(parsed.data.newEmail, token, emailConfig.configuration)
    if (!sent) {
      await Admin.updateOne(
        { _id: admin._id, emailChangeTokenHash: tokenHash },
        { $unset: { pendingEmail: 1, emailChangeTokenHash: 1, emailChangeExpiresAt: 1 } }
      )
      return NextResponse.json(
        { error: 'Could not send the verification email. Check the email configuration and try again.' },
        { status: 502, headers: NO_STORE }
      )
    }

    return NextResponse.json(
      { success: true, message: 'Verification link sent. Your email will change after you verify the new address.' },
      { headers: NO_STORE }
    )
  } catch (error) {
    return handleError(error)
  }
}
