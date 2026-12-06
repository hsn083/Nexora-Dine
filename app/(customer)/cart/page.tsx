import type { Metadata } from 'next'
import CartView from '@/components/customer/CartView'
import { getRequestRestaurant } from '@/lib/services/restaurant'

export const metadata: Metadata = { title: 'Your cart' }

export default async function CartPage() {
  const restaurant = await getRequestRestaurant()
  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-bold text-ink">Your Cart</h1><p className="text-sm text-gray-500">Review your items</p></div>
      <CartView currency={restaurant?.currency || 'PKR'} />
    </div>
  )
}
