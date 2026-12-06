import { NextResponse } from 'next/server'
import QRCode from 'qrcode'
import { connectToDatabase } from '@/lib/db'
import { Table } from '@/lib/models/Table'
import { adminContext, notFound, unauthorized } from '@/lib/api'
import { buildTableUrl } from '@/lib/qr'
import { isValidObjectId } from '@/lib/utils'

export async function GET(request: Request, { params }: { params: Promise<{ tableId: string }> }) {
  const ctx = await adminContext()
  if (!ctx) return unauthorized()
  const { tableId } = await params
  if (!isValidObjectId(tableId)) return notFound('Table not found')

  await connectToDatabase()
  const table = await Table.findOne({ _id: tableId, restaurant: ctx.restaurantId }).lean()
  if (!table) return notFound('Table not found')

  const url = new URL(request.url)
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || url.origin
  const png = await QRCode.toBuffer(buildTableUrl(baseUrl, table.publicToken), {
    width: 600,
    margin: 2,
    color: { dark: process.env.NEXT_PUBLIC_QR_CODE_COLOR || '#0F172A', light: '#ffffff' },
  })

  const headers: Record<string, string> = { 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=3600' }
  if (url.searchParams.get('download') === '1') {
    headers['Content-Disposition'] = `attachment; filename="qr-table-${table.tableNumber}.png"`
  }
  return new NextResponse(new Uint8Array(png), { status: 200, headers })
}
