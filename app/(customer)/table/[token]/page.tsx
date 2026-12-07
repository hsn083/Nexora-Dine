import Link from 'next/link'
import { QrCode } from 'lucide-react'
import TableSetter from '@/components/customer/TableSetter'
import { getTableByToken } from '@/lib/services/tables'

/** Target of the printed QR codes: /table/<publicToken> */
export default async function TablePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const table = await getTableByToken(token)

  if (!table) {
    return (
      <div className="text-center py-20 space-y-3">
        <QrCode className="w-12 h-12 mx-auto text-gray-300" />
        <h1 className="text-xl font-semibold text-ink">This QR code isn&apos;t valid</h1>
        <p className="text-sm text-gray-500">Please ask a member of staff for help.</p>
        <Link href="/menu" className="inline-flex rounded-2xl px-6 py-3 font-semibold text-brand-purple ring-2 ring-brand-purple/30">Browse the menu</Link>
      </div>
    )
  }
  return (
    <TableSetter
      tableId={table._id.toString()}
      tableNumber={String(table.tableNumber)}
      tableToken={table.publicToken}
    />
  )
}
