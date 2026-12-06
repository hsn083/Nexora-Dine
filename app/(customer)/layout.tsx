import { CartProvider } from '@/components/customer/CartProvider'
import CustomerShell from '@/components/customer/CustomerShell'
import { getRequestRestaurant } from '@/lib/services/restaurant'

export default async function CustomerLayout({ children }: { children: React.ReactNode }) {
  const restaurant = await getRequestRestaurant()
  return (
    <CartProvider>
      <CustomerShell name={restaurant?.name ?? 'Nexora Dine'}>{children}</CustomerShell>
    </CartProvider>
  )
}
