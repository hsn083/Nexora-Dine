import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { z } from 'zod'
import { connectToDatabase } from '@/lib/db'
import Table from '@/lib/models/Table'
import TableSession from '@/lib/models/TableSession'
import Restaurant from '@/lib/models/Restaurant'
import { getRequestRestaurant } from '@/lib/services/restaurant'
import {
  createTableSessionToken,
  hashTableSessionToken,
  parseTableSessionCookie,
  TABLE_SESSION_COOKIE,
  TABLE_SESSION_COOKIE_MAX_AGE,
} from '@/lib/services/table-session'
import {
  getTableSessionDecision,
  isTableSessionEnabled,
  TABLE_SESSION_DURATION_MS,
  TABLE_SESSION_EXPIRED_MESSAGE,
} from '@/lib/table-session-constants'
import { isValidObjectId } from '@/lib/utils'

const sessionRequestSchema = z.object({
  tableToken: z.string().trim().min(1).max(100),
  reopen: z.boolean().optional().default(false),
})

const noCache = { 'Cache-Control': 'no-store' }

export async function GET(request: Request) {
  try {
    const cookieStore = await cookies()
    const sessionCookie = parseTableSessionCookie(cookieStore.get(TABLE_SESSION_COOKIE)?.value)
    const requestedTableId = new URL(request.url).searchParams.get('tableId')
    const targetTableId = typeof requestedTableId === 'string' && isValidObjectId(requestedTableId)
      ? requestedTableId
      : sessionCookie?.tableId
    if (!targetTableId && !sessionCookie) {
      return NextResponse.json({ status: 'none' }, { headers: noCache })
    }

    await connectToDatabase()
    const restaurant = await getRequestRestaurant()
    if (!isTableSessionEnabled(restaurant?.tableSessionEnabled)) {
      return NextResponse.json(
        { status: 'disabled', tableId: targetTableId ?? undefined },
        { headers: noCache }
      )
    }

    const session = sessionCookie
      ? await TableSession.findOne({
          table: sessionCookie.tableId,
          tokenHash: hashTableSessionToken(sessionCookie.token),
        }).lean()
      : null

    if (!session) {
      return NextResponse.json(
        {
          status: targetTableId ? 'expired' : 'none',
          tableToken: null,
          message: targetTableId ? TABLE_SESSION_EXPIRED_MESSAGE : undefined,
        },
        { headers: noCache }
      )
    }

    const sessionTableId = session.table.toString()
    const sessionTable = await Table.findById(session.table).select('publicToken tableNumber').lean()
    const sessionMatchesTarget = !targetTableId || sessionTableId === targetTableId

    if (
      sessionCookie &&
      sessionMatchesTarget &&
      getTableSessionDecision(session.expiresAt) === 'reuse'
    ) {
      const remainingMs = session.expiresAt.getTime() - Date.now()
      return NextResponse.json(
        {
          status: 'active',
          tableId: sessionTableId,
          remainingMs,
          tableToken: sessionTable?.publicToken ?? null,
          tableNumber: sessionTable?.tableNumber ?? null,
        },
        { headers: noCache }
      )
    }

    return NextResponse.json(
      {
        status: 'expired',
        tableToken: sessionMatchesTarget ? sessionTable?.publicToken ?? null : null,
        tableNumber: sessionMatchesTarget ? sessionTable?.tableNumber ?? null : null,
        message: TABLE_SESSION_EXPIRED_MESSAGE,
      },
      { headers: noCache }
    )
  } catch (error) {
    console.error('Failed to read table session', error)
    return NextResponse.json({ error: 'Unable to verify table session' }, { status: 500, headers: noCache })
  }
}

export async function POST(request: Request) {
  try {
    const parsed = sessionRequestSchema.safeParse(await request.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid table QR code' }, { status: 400, headers: noCache })
    }

    await connectToDatabase()
    const table = await Table.findOne({
      publicToken: parsed.data.tableToken,
      isActive: true,
      status: 'active',
    }).lean()
    if (!table) {
      return NextResponse.json({ error: 'This table QR code is no longer active.' }, { status: 404, headers: noCache })
    }

    const tableId = table._id.toString()
    const cookieStore = await cookies()
    const cookieValue = cookieStore.get(TABLE_SESSION_COOKIE)?.value
    const currentSession = parseTableSessionCookie(cookieValue)
    const restaurant = await Restaurant.findById(table.restaurant).select('tableSessionEnabled').lean()
    if (!isTableSessionEnabled(restaurant?.tableSessionEnabled)) {
      cookieStore.delete(TABLE_SESSION_COOKIE)
      return NextResponse.json(
        { status: 'disabled', tableId, tableNumber: table.tableNumber },
        { headers: noCache }
      )
    }

    if (currentSession?.tableId === tableId) {
      const existing = await TableSession.findOne({
        table: table._id,
        restaurant: table.restaurant,
        tokenHash: hashTableSessionToken(currentSession.token),
      }).lean()
      const decision = getTableSessionDecision(
        existing?.expiresAt ?? null,
        Date.now(),
        parsed.data.reopen
      )

      if (decision === 'expired') {
        return NextResponse.json(
          { error: TABLE_SESSION_EXPIRED_MESSAGE, status: 'expired' },
          { status: 410, headers: noCache }
        )
      }

      if (decision === 'reuse' && existing) {
        return NextResponse.json(
          {
            status: 'active',
            tableId,
            tableNumber: table.tableNumber,
            remainingMs: existing.expiresAt.getTime() - Date.now(),
          },
          { headers: noCache }
        )
      }
    }

    if (cookieValue && !currentSession && !parsed.data.reopen) {
      return NextResponse.json(
        { error: TABLE_SESSION_EXPIRED_MESSAGE, status: 'expired' },
        { status: 410, headers: noCache }
      )
    }

    const token = createTableSessionToken()
    const now = new Date()
    const expiresAt = new Date(now.getTime() + TABLE_SESSION_DURATION_MS)
    const cleanupAt = new Date(expiresAt.getTime() + TABLE_SESSION_COOKIE_MAX_AGE * 1000)
    if (currentSession?.tableId === tableId) {
      await TableSession.deleteOne({
        table: table._id,
        tokenHash: hashTableSessionToken(currentSession.token),
      })
    }
    await TableSession.create({
      table: table._id,
      restaurant: table.restaurant,
      tokenHash: hashTableSessionToken(token),
      expiresAt,
      cleanupAt,
      createdAt: now,
    })

    cookieStore.set(TABLE_SESSION_COOKIE, `${tableId}.${token}`, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: TABLE_SESSION_COOKIE_MAX_AGE,
    })

    return NextResponse.json(
      {
        status: 'active',
        tableId,
        tableNumber: table.tableNumber,
        remainingMs: TABLE_SESSION_DURATION_MS,
      },
      { headers: noCache }
    )
  } catch (error) {
    console.error('Failed to create table session', error)
    return NextResponse.json({ error: 'Unable to open table session' }, { status: 500, headers: noCache })
  }
}
