import { createHash, randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { badRequest, handleError } from '@/lib/api'
import { connectToDatabase } from '@/lib/db'
import { Admin } from '@/lib/models/Admin'
import { getEmailConfiguration, sendPasswordResetEmail } from '@/lib/password-reset-email'
import { consumePasswordResetLimit, getClientAddress, rateLimitKey } from '@/lib/password-reset'

const schema = z.object({ email: z.string().trim().email().max(254) })
const GENERIC_RESPONSE = {
  success: true,
  message: 'If an active admin account matches that email and email delivery succeeds, a reset link will be sent.',
}

export async function POST(request: Request) {
  try {
    const emailConfig = getEmailConfiguration()
    if (!emailConfig.configuration) {
      return NextResponse.json({ error: emailConfig.error }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
    }

    await connectToDatabase()

    const address = getClientAddress(request)
    if (!(await consumePasswordResetLimit(rateLimitKey('forgot-ip', address), 20))) {
      return NextResponse.json(
        { error: 'Too many reset requests. Please try again in 15 minutes.' },
        { status: 429, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    const parsed = schema.safeParse(await request.json().catch(() => null))
    if (!parsed.success) return badRequest('Enter a valid email address')

    const normalizedEmail = parsed.data.email.toLowerCase()
    if (!(await consumePasswordResetLimit(rateLimitKey('forgot-email', normalizedEmail), 5))) {
      return NextResponse.json(
        { error: 'Too many reset requests. Please try again in 15 minutes.' },
        { status: 429, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    const admin = await Admin.findOne({ email: normalizedEmail, isActive: true }).select('_id')
    if (!admin) return NextResponse.json(GENERIC_RESPONSE, { headers: { 'Cache-Control': 'no-store' } })

    const token = randomBytes(32).toString('base64url')
    const tokenHash = createHash('sha256').update(token).digest('hex')
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000)
    const stored = await Admin.updateOne(
      { _id: admin._id, isActive: true },
      { $set: { passwordResetTokenHash: tokenHash, passwordResetExpiresAt: expiresAt } }
    )
    if (stored.modifiedCount !== 1) {
      return NextResponse.json(GENERIC_RESPONSE, { headers: { 'Cache-Control': 'no-store' } })
    }

    const sent = await sendPasswordResetEmail(normalizedEmail, token, emailConfig.configuration)
    if (!sent) {
      await Admin.updateOne(
        { _id: admin._id, passwordResetTokenHash: tokenHash },
        { $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1 } }
      )
    }

    return NextResponse.json(GENERIC_RESPONSE, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return handleError(error)
  }
}
