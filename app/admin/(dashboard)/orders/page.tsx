import type { Metadata } from 'next'
import AutoRefresh from '@/components/admin/AutoRefresh'
import OrdersTable from '@/components/admin/OrdersTable'
import PageHeader from '@/components/admin/PageHeader'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { requireAdminPage } from '@/lib/auth'
import { ORDER_STATUSES, STATUS_LABEL } from '@/lib/order-status'
import { listOrders } from '@/lib/services/orders'
import { getRestaurantById } from '@/lib/services/restaurant'
import { serialize } from '@/lib/serialize'

export const metadata: Metadata = { title: 'Orders' }

type SP = { status?: string; search?: string; payment?: string }

export default async function OrdersPage({ searchParams }: { searchParams: Promise<SP> }) {
  const { restaurantId } = await requireAdminPage()
  const sp = await searchParams
  const status = ORDER_STATUSES.includes(sp.status as never) ? sp.status : undefined
  const [orders, restaurant] = await Promise.all([
    listOrders(restaurantId, { status, search: sp.search?.trim() || undefined, paymentMethod: sp.payment === 'cash' || sp.payment === 'online' ? sp.payment : undefined }),
    getRestaurantById(restaurantId),
  ])

  return (
    <>
      <AutoRefresh seconds={15} />
      <PageHeader title="Orders" description="Refreshes automatically every 15 seconds" />
      <Card className="p-4">
        <form className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[180px]">
            <label className="label" htmlFor="f-search">Search</label>
            <input id="f-search" name="search" defaultValue={sp.search} placeholder="Order #, name or phone" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="f-status">Status</label>
            <select id="f-status" name="status" defaultValue={status ?? ''} className="input">
              <option value="">All</option>
              {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="f-pay">Payment</label>
            <select id="f-pay" name="payment" defaultValue={sp.payment ?? ''} className="input">
              <option value="">All</option><option value="cash">Cash</option><option value="online">Online</option>
            </select>
          </div>
          <Button type="submit">Filter</Button>
        </form>
      </Card>
      <OrdersTable orders={serialize(orders)} currency={restaurant?.currency || 'PKR'} />
    </>
  )
}
