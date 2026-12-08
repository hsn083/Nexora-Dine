import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { connectToDatabase } from '../db'
import TableSession from '../models/TableSession'
import Restaurant from '../models/Restaurant'
import {
  getTableSessionDecision,
  isTableSessionEnabled,
  TABLE_SESSION_DURATION_MS,
} from '../table-session-constants'
import { isValidObjectId } from '../utils'

export const TABLE_SESSION_COOKIE = 'nd_table_session'
export const TABLE_SESSION_COOKIE_MAX_AGE = 30 * 24 * 60 * 60

export type ParsedTableSessionCookie = { tableId: string; token: string }

export function createTableSessionToken() {
  return randomBytes(32).toString('base64url')
}

export function hashTableSessionToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export function parseTableSessionCookie(value: string | undefined): ParsedTableSessionCookie | null {
  if (!value) return null
  const [tableId, token, ...extra] = value.split('.')
  if (
    extra.length ||
    !isValidObjectId(tableId) ||
    !token ||
    !/^[A-Za-z0-9_-]{43}$/.test(token)
  ) {
    return null
  }
  return { tableId, token }
}

export async function validateTableSession(tableId: string, restaurantId: string) {
  if (!isValidObjectId(tableId)) return { status: 'invalid' as const }

  await connectToDatabase()
  const restaurant = await Restaurant.findById(restaurantId).select('tableSessionEnabled').lean()
  if (!isTableSessionEnabled(restaurant?.tableSessionEnabled)) {
    return { status: 'disabled' as const }
  }

  const cookieStore = await cookies()
  const sessionCookie = parseTableSessionCookie(cookieStore.get(TABLE_SESSION_COOKIE)?.value)
  if (!sessionCookie || sessionCookie.tableId !== tableId) return { status: 'invalid' as const }

  const session = await TableSession.findOne({
    table: tableId,
    restaurant: restaurantId,
    tokenHash: hashTableSessionToken(sessionCookie.token),
  }).lean()
  if (!session || getTableSessionDecision(session.expiresAt) === 'expired') {
    return { status: 'expired' as const }
  }

  return { status: 'active' as const, expiresAt: session.expiresAt }
}
