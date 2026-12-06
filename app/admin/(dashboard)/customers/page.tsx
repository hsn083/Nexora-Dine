import type { Metadata } from 'next'
import PageHeader from '@/components/admin/PageHeader'
import { Card } from '@/components/ui/card'
import { requireAdminPage } from '@/lib/auth'
import { listCustomers } from '@/lib/services/customers'
import { getRestaurantById } from '@/lib/services/restaurant'
import { formatCurrency, formatDate } from '@/lib/utils'

export const metadata: Metadata = { title: 'Customers' }

export default async function CustomersPage() {
  const { restaurantId } = await requireAdminPage()
  const [customers, restaurant] = await Promise.all([listCustomers(restaurantId), getRestaurantById(restaurantId)])
  const cur = restaurant?.currency || 'PKR'
  return (
    <>
      <PageHeader title="Customers" description="Built automatically from orders (by phone number)" />
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500"><tr>{['Name', 'Phone', 'Orders', 'Total spent', 'Last order'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-gray-100">
              {customers.map((c) => (
                <tr key={c._id.toString()}>
                  <td className="px-4 py-3 font-medium text-ink">{c.name}</td>
                  <td className="px-4 py-3 text-gray-600">{c.phone}</td>
                  <td className="px-4 py-3">{c.totalOrders}</td>
                  <td className="px-4 py-3">{formatCurrency(c.totalSpent, cur)}</td>
                  <td className="px-4 py-3 text-gray-500">{c.lastOrderAt ? formatDate(c.lastOrderAt) : '—'}</td>
                </tr>
              ))}
              {customers.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-gray-500">No customers yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}
