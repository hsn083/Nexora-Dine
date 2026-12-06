import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/db'
import Table from '@/lib/models/Table'
import { createWaiterRequest } from '@/lib/services/waiter'
import { waiterRequestSchema } from '@/lib/validations'
import { isValidObjectId } from '@/lib/utils'
import { handleError } from '@/lib/api'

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
