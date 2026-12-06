import type { Metadata } from 'next'
import CheckoutForm from '@/components/customer/CheckoutForm'
import NotSetUp from '@/components/customer/NotSetUp'
import { getRequestRestaurant } from '@/lib/services/restaurant'
import { getOnlineGateways } from '@/lib/payments/gateways'

export const metadata: Metadata = { title: 'Checkout' }

export default async function CheckoutPage() {
  const restaurant = await getRequestRestaurant()
  if (!restaurant) return <NotSetUp />
  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-bold text-ink">Checkout</h1><p className="text-sm text-gray-500">Complete your order</p></div>
      <CheckoutForm
        canPayOnline={getOnlineGateways().length > 0}
        taxRate={Number(restaurant.taxRate || 0)}
        serviceCharge={Number(restaurant.serviceCharge || 0)}
        currency={restaurant.currency || 'PKR'}
      />
    </div>
  )
}
