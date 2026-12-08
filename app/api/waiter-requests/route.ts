import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/db'
import Table from '@/lib/models/Table'
import { createWaiterRequest } from '@/lib/services/waiter'
import { waiterRequestSchema } from '@/lib/validations'
import { isValidObjectId } from '@/lib/utils'
import { handleError } from '@/lib/api'
import { validateTableSession } from '@/lib/services/table-session'
import { TABLE_SESSION_EXPIRED_MESSAGE } from '@/lib/table-session-constants'

export async function POST(request: Request) {
  try {
    const parsed = waiterRequestSchema.safeParse(await request.json().catch(() => null))
    if (!parsed.success || !isValidObjectId(parsed.data.tableId)) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }
    await connectToDatabase()
    // Restaurant + table number come from the DB, never from the browser.
    const table = await Table.findOne({ _id: parsed.data.tableId, isActive: true }).lean()
    if (!table) return NextResponse.json({ error: 'Table not found' }, { status: 404 })

    const session = await validateTableSession(table._id.toString(), table.restaurant.toString())
    if (session.status === 'expired') {
      return NextResponse.json({ error: TABLE_SESSION_EXPIRED_MESSAGE }, { status: 410 })
    }
    if (session.status !== 'active' && session.status !== 'disabled') {
      return NextResponse.json(
        { error: 'Your table session is invalid. Please scan the QR code on your table again.' },
        { status: 403 }
      )
    }

    await createWaiterRequest({
      restaurantId: table.restaurant.toString(),
      tableId: table._id.toString(),
      tableNumber: table.tableNumber,
      type: parsed.data.type,
      note: parsed.data.note,
    })
    return NextResponse.json({ success: true })
  } catch (err) {
    return handleError(err)
  }
}
