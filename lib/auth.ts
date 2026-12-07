import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { ADMIN_COOKIE, verifyAdminToken, type AdminSession } from './jwt'
import { connectToDatabase } from './db'
import { Admin } from './models/Admin'
import { isValidObjectId } from './utils'

export type { AdminSession }

const SEVEN_DAYS = 60 * 60 * 24 * 7

export async function setAdminCookie(token: string): Promise<void> {
  const store = await cookies()
  store.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.ADMIN_COOKIE_SECURE === 'true',
    sameSite: 'lax',
    path: '/',
    maxAge: SEVEN_DAYS,
  })
}

export async function clearAdminCookie(): Promise<void> {
  const store = await cookies()
  store.set(ADMIN_COOKIE, '', {
    httpOnly: true,
    secure: process.env.ADMIN_COOKIE_SECURE === 'true',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
}

/** Returns the verified admin session from the cookie, or null. */
export const getCurrentAdmin = cache(async (): Promise<AdminSession | null> => {
  const store = await cookies()
  const token = store.get(ADMIN_COOKIE)?.value
  if (!token) return null

  const session = await verifyAdminToken(token)
  if (!session || !isValidObjectId(session.userId) || !isValidObjectId(session.restaurantId)) return null

  await connectToDatabase()
  const admin = await Admin.findOne({
    _id: session.userId,
    restaurant: session.restaurantId,
    isActive: true,
  }).select('email role authVersion restaurant').lean()

  if (!admin || (admin.authVersion ?? 0) !== session.authVersion) return null
  return {
    ...session,
    email: admin.email,
    role: admin.role,
    restaurantId: admin.restaurant.toString(),
  }
})

/** For admin pages (server components): the session, or redirect to the login page. */
export async function requireAdminPage(): Promise<AdminSession> {
  const session = await getCurrentAdmin()
  if (!session) redirect('/admin/login')
  return session
}
