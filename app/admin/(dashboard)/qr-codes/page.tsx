import type { Metadata } from 'next'
import { Download } from 'lucide-react'
import PageHeader from '@/components/admin/PageHeader'
import { Card } from '@/components/ui/card'
import { requireAdminPage } from '@/lib/auth'
import { buildTableUrl, generateQRCodeDataUrl } from '@/lib/qr'
import { listTables } from '@/lib/services/tables'

export const metadata: Metadata = { title: 'QR codes' }

export default async function QrCodesPage() {
  const { restaurantId } = await requireAdminPage()
  const tables = await listTables(restaurantId)
  const base = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  const qrCodes = await Promise.all(tables.map(async (table) => ({
    table,
    image: await generateQRCodeDataUrl({
      text: buildTableUrl(base, table.publicToken),
      size: 600,
      color: process.env.NEXT_PUBLIC_QR_CODE_COLOR || '#0F172A',
    }),
  })))

  return (
    <>
      <PageHeader title="QR codes" description="Print these and place one on each table" />
      {tables.length === 0 && <Card className="p-10 text-center text-gray-500">Add tables first, then their QR codes appear here.</Card>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {qrCodes.map(({ table: t, image }) => {
          const id = t._id.toString()
          return (
            <Card key={id} className="p-4 text-center space-y-3">
              <h2 className="font-semibold text-ink">Table {String(t.tableNumber)}</h2>
              <img src={image} alt={`QR code for table ${t.tableNumber}`} width={200} height={200} className="mx-auto rounded-lg border border-gray-100" />
              <p className="text-[11px] text-gray-400 break-all">{buildTableUrl(base, t.publicToken)}</p>
              <a href={image} download={`qr-table-${String(t.tableNumber)}.png`} className="btn-secondary w-full gap-2 text-sm !py-2"><Download className="w-4 h-4" /> Download PNG</a>
            </Card>
          )
        })}
      </div>
    </>
  )
}
