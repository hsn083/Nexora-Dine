import dynamic from 'next/dynamic'
import type { Metadata } from 'next'
import PageHeader from '@/components/admin/PageHeader'
import StatCard from '@/components/admin/StatCard'
import { Card } from '@/components/ui/card'
import { Wallet, ShoppingBag } from 'lucide-react'
import { requireAdminPage } from '@/lib/auth'
import { getSalesReport } from '@/lib/services/dashboard'
import { getRestaurantById } from '@/lib/services/restaurant'
import { formatCurrency } from '@/lib/utils'

export const metadata: Metadata = { title: 'Reports' }

const SalesChart = dynamic(() => import('@/components/admin/SalesChart'), {
  loading: () => <div className="h-72 animate-pulse rounded-xl bg-gray-100" aria-label="Loading chart" />,
})

export default async function ReportsPage() {
  const { restaurantId } = await requireAdminPage()
  const [daily, restaurant] = await Promise.all([getSalesReport(restaurantId), getRestaurantById(restaurantId)])
  const cur = restaurant?.currency || 'PKR'
  const revenue = daily.reduce((s, d) => s + d.revenue, 0)
  const orders = daily.reduce((s, d) => s + d.orders, 0)

  return (
    <>
      <PageHeader title="Reports" description="Paid orders, last 30 days" />
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard title="Revenue (30 days)" value={formatCurrency(revenue, cur)} icon={<Wallet className="w-5 h-5" />} />
        <StatCard title="Paid orders (30 days)" value={orders} subtitle={orders ? `Avg ${formatCurrency(revenue / orders, cur)} per order` : undefined} icon={<ShoppingBag className="w-5 h-5" />} />
      </div>
      <Card className="p-5">
        <h2 className="font-semibold text-ink mb-4">Daily revenue</h2>
        <SalesChart data={daily.map((d) => ({ date: d._id, revenue: d.revenue, orders: d.orders }))} />
      </Card>
    </>
  )
}
