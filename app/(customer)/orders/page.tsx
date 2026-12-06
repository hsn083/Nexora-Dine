import type { Metadata } from 'next'
import OrdersList from '@/components/customer/OrdersList'
import { getRequestRestaurant } from '@/lib/services/restaurant'

export const metadata: Metadata = { title: 'My orders' }

export default async function OrdersPage() {
  const restaurant = await getRequestRestaurant()
  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-bold text-ink">My Orders</h1><p className="text-sm text-gray-500">Orders placed from this phone</p></div>
      <OrdersList currency={restaurant?.currency || 'PKR'} />
    </div>
  )
}
