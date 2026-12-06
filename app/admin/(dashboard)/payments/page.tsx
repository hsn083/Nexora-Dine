import type { Metadata } from 'next'
import PageHeader from '@/components/admin/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { requireAdminPage } from '@/lib/auth'
import { PAYMENT_VARIANT } from '@/lib/order-status'
import { listPayments } from '@/lib/services/payments'
import { formatCurrency, formatDate, formatTime } from '@/lib/utils'

export const metadata: Metadata = { title: 'Payments' }

export default async function PaymentsPage() {
  const { restaurantId } = await requireAdminPage()
  const payments = await listPayments(restaurantId)
  return (
    <>
      <PageHeader title="Payments" />
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500"><tr>{['Order', 'Gateway', 'Amount', 'Status', 'Date'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-gray-100">
              {payments.map((p) => {
                const order = p.order as unknown as { orderNumber?: string } | null
                return (
                  <tr key={p._id.toString()}>
                    <td className="px-4 py-3 font-medium text-ink">{order?.orderNumber ?? '—'}</td>
                    <td className="px-4 py-3 capitalize text-gray-600">{p.gateway}</td>
                    <td className="px-4 py-3">{formatCurrency(p.amount, p.currency)}</td>
                    <td className="px-4 py-3"><Badge variant={PAYMENT_VARIANT[p.status] ?? 'default'}>{p.status}</Badge></td>
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{formatDate(p.createdAt)} {formatTime(p.createdAt)}</td>
                  </tr>
                )
              })}
              {payments.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-gray-500">No payments yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}
