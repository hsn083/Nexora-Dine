import type { Metadata } from 'next'
import { CheckCircle2, ClipboardList, Clock, ShoppingBag, TrendingUp, Wallet, Building } from 'lucide-react'
import AutoRefresh from '@/components/admin/AutoRefresh'
import OrdersTable from '@/components/admin/OrdersTable'
import PageHeader from '@/components/admin/PageHeader'
import StatCard from '@/components/admin/StatCard'
import { Card } from '@/components/ui/card'
import { requireAdminPage } from '@/lib/auth'
import { getDashboardStats } from '@/lib/services/dashboard'
import { getRecentOrders } from '@/lib/services/orders'
import { getRestaurantById } from '@/lib/services/restaurant'
import { serialize } from '@/lib/serialize'
import { formatCurrency } from '@/lib/utils'

export const metadata: Metadata = { title: 'Dashboard' }

export default async function DashboardPage() {
  const { restaurantId } = await requireAdminPage()
  const [stats, recent, restaurant] = await Promise.all([
    getDashboardStats(restaurantId),
    getRecentOrders(restaurantId),
    getRestaurantById(restaurantId),
  ])
  const cur = restaurant?.currency || 'PKR'
  const icon = 'w-5 h-5'

  return (
    <>
      <AutoRefresh seconds={60} />
      <PageHeader title="Dashboard" description="Live overview of your restaurant" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Today's revenue" value={formatCurrency(stats.todayRevenue, cur)} subtitle="Paid orders" icon={<Wallet className={icon} />} />
        <StatCard title="This month" value={formatCurrency(stats.monthRevenue, cur)} subtitle="Paid orders" icon={<TrendingUp className={icon} />} />
        <StatCard title="Today's orders" value={stats.todayOrders} icon={<ShoppingBag className={icon} />} />
        <StatCard title="Waiting for you" value={stats.pendingOrders} subtitle="New orders" icon={<Clock className={icon} />} />
        <StatCard title="All-time orders" value={stats.totalOrders} icon={<ClipboardList className={icon} />} />
        <StatCard title="Completed" value={stats.completedOrders} icon={<CheckCircle2 className={icon} />} />
        <StatCard title="Active tables" value={stats.activeTables} icon={<Building className={icon} />} />
        <StatCard title="All-time revenue" value={formatCurrency(stats.totalRevenue, cur)} icon={<Wallet className={icon} />} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3">
          <h2 className="font-semibold text-ink">Recent orders</h2>
          <OrdersTable orders={serialize(recent)} currency={cur} />
        </div>
        <div className="space-y-3">
          <h2 className="font-semibold text-ink">Popular items</h2>
          <Card className="divide-y divide-gray-100">
            {stats.popularItems.length === 0 && <p className="p-5 text-sm text-gray-500">No orders yet.</p>}
            {stats.popularItems.map((p, i) => (
              <div key={p._id} className="flex items-center gap-3 px-5 py-3 text-sm">
                <span className="w-6 h-6 rounded-full bg-soft-indigo text-primary text-xs font-semibold flex items-center justify-center">{i + 1}</span>
                <span className="flex-1 text-ink">{p._id}</span>
                <span className="text-gray-500">{p.count} sold</span>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </>
  )
}
