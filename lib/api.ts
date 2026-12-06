import 'server-only'
import { NextResponse } from 'next/server'
import { getCurrentAdmin } from './auth'

/**
 * Auth for admin API routes. Reads the signed cookie directly instead of
 * trusting request headers, so it stays safe even if middleware is bypassed.
 */
export async function adminContext() {
  const session = await getCurrentAdmin()
  if (!session) return null
  return { restaurantId: session.restaurantId, adminId: session.userId, role: session.role }
}

export const unauthorized = () => NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
export const notFound = (what = 'Not found') => NextResponse.json({ error: what }, { status: 404 })
export const badRequest = (msg = 'Invalid data') => NextResponse.json({ error: msg }, { status: 400 })

export function handleError(err: unknown) {
  const e = err as { code?: number; name?: string; message?: string }
  if (e?.code === 11000) return NextResponse.json({ error: 'A record with this value already exists' }, { status: 409 })
  if (e?.name === 'ValidationError' || e?.name === 'CastError') return badRequest(e.message || 'Invalid data')
  console.error(err)
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
}
