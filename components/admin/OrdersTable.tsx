import OrderStatusDropdown from './OrderStatusDropdown'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { PAYMENT_VARIANT } from '@/lib/order-status'
import { formatCurrency, formatDate, formatTime } from '@/lib/utils'

type Row = {
  _id: string
  orderNumber: string
  tableNumber: string | number
  customer: { name: string; phone?: string }
  items: { name: string; quantity: number; variations?: { name: string }[] }[]
  total: number
  paymentMethod: string
  paymentStatus: string
  status: string
  createdAt: string
}

export default function OrdersTable({ orders, currency }: { orders: Row[]; currency: string }) {
  if (orders.length === 0) return <Card className="p-10 text-center text-gray-500">No orders found.</Card>
  return (
    <Card>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500">
            <tr>{['Order', 'Table', 'Customer', 'Items', 'Total', 'Payment', 'Status', 'Placed'].map((h) => <th key={h} className="px-4 py-3 font-medium whitespace-nowrap">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {orders.map((o) => (
              <tr key={o._id} className="hover:bg-gray-50/60 align-top">
                <td className="px-4 py-3 font-semibold text-ink whitespace-nowrap">{o.orderNumber}</td>
                <td className="px-4 py-3">{o.tableNumber}</td>
                <td className="px-4 py-3"><p className="text-ink">{o.customer.name}</p>{o.customer.phone && <p className="text-xs text-gray-400">{o.customer.phone}</p>}</td>
                <td className="px-4 py-3 text-gray-600 min-w-[160px]">{o.items.map((i) => `${i.name}${i.variations?.length ? ` (${i.variations.map((v) => v.name).join(', ')})` : ''} ×${i.quantity}`).join(', ')}</td>
                <td className="px-4 py-3 font-medium whitespace-nowrap">{formatCurrency(o.total, currency)}</td>
                <td className="px-4 py-3 whitespace-nowrap"><span className="capitalize text-gray-600">{o.paymentMethod}</span> <Badge variant={PAYMENT_VARIANT[o.paymentStatus] ?? 'default'}>{o.paymentStatus}</Badge></td>
                <td className="px-4 py-3"><OrderStatusDropdown orderId={o._id} currentStatus={o.status} /></td>
                <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{formatDate(o.createdAt)}<br /><span className="text-xs">{formatTime(o.createdAt)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
