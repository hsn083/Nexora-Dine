/**
 * Edge-safe JWT helpers (jose). Used by middleware AND server code.
 * Do not import mongoose / next/headers here - middleware runs on the Edge runtime.
 */
import { SignJWT, jwtVerify } from 'jose'

export type AdminSession = {
  userId: string
  email: string
  role: string
  restaurantId: string
  authVersion: number
}

export const ADMIN_COOKIE = process.env.ADMIN_COOKIE_NAME || 'nd_admin'

function secretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error('JWT_SECRET is not set. Add it to .env.local')
  return new TextEncoder().encode(secret)
}

export async function signAdminToken(payload: AdminSession): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(process.env.JWT_EXPIRES_IN || '7d')
    .sign(secretKey())
}

export async function verifyAdminToken(token: string): Promise<AdminSession | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] })
    if (!payload.userId || !payload.restaurantId) return null
    const authVersion = Number(payload.authVersion ?? 0)
    if (!Number.isSafeInteger(authVersion) || authVersion < 0) return null
    return {
      userId: String(payload.userId),
      email: String(payload.email ?? ''),
      role: String(payload.role ?? 'staff'),
      restaurantId: String(payload.restaurantId),
      authVersion,
    }
  } catch {
    return null
  }
}
