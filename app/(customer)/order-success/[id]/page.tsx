import Link from 'next/link'
import type { Metadata } from 'next'
import OrderTracker from '@/components/customer/OrderTracker'
import { getRequestRestaurant } from '@/lib/services/restaurant'

export const metadata: Metadata = { title: 'Order status' }

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ token?: string }> }

export default async function OrderSuccessPage({ params, searchParams }: Props) {
  const [{ id }, { token }] = await Promise.all([params, searchParams])
  const restaurant = await getRequestRestaurant()

  if (!token) {
    return (
      <div className="text-center py-20 space-y-3">
        <p className="text-gray-600">This order link is incomplete.</p>
        <Link href="/menu" className="inline-flex rounded-2xl px-6 py-3 font-semibold text-brand-purple ring-2 ring-brand-purple/30">Back to menu</Link>
      </div>
    )
  }
  return <OrderTracker orderId={id} token={token} currency={restaurant?.currency || 'PKR'} />
}
