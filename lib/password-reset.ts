import 'server-only'
import { createHmac } from 'node:crypto'
import PasswordResetRateLimit from './models/PasswordResetRateLimit'

export const PASSWORD_RESET_WINDOW_MS = 15 * 60 * 1000

export function rateLimitKey(scope: string, value: string): string {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error('JWT_SECRET is not set. Add it to .env.local')
  return createHmac('sha256', secret).update(`${scope}:${value}`).digest('hex')
}

export async function consumePasswordResetLimit(key: string, limit: number): Promise<boolean> {
  const now = new Date()
  const cutoff = new Date(now.getTime() - PASSWORD_RESET_WINDOW_MS)
  const windowExpired = {
    $lte: [{ $ifNull: ['$windowStartedAt', new Date(0)] }, cutoff],
  }
  const record = await PasswordResetRateLimit.findOneAndUpdate(
    { _id: key },
    [
      {
        $set: {
          count: {
            $cond: [windowExpired, 1, { $add: [{ $ifNull: ['$count', 0] }, 1] }],
          },
          windowStartedAt: { $cond: [windowExpired, now, '$windowStartedAt'] },
          expiresAt: {
            $add: [{ $cond: [windowExpired, now, '$windowStartedAt'] }, PASSWORD_RESET_WINDOW_MS],
          },
        },
      },
    ],
    { upsert: true, new: true }
  ).select('count').lean()

  return !!record && record.count <= limit
}

export function getClientAddress(request: Request): string {
  const realIp = request.headers.get('x-real-ip')?.trim()
  if (realIp) return realIp
  const forwardedFor = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return forwardedFor || 'unknown'
}
