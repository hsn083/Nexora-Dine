import { CartProvider } from '@/components/customer/CartProvider'
import CustomerShell from '@/components/customer/CustomerShell'
import { CustomerLocationProvider } from '@/components/customer/CustomerLocationProvider'
import { getRequestRestaurant } from '@/lib/services/restaurant'

export default async function CustomerLayout({ children }: { children: React.ReactNode }) {
  const restaurant = await getRequestRestaurant()
  return (
    <CartProvider>
      <CustomerLocationProvider
        restaurantLocation={{
          latitude: restaurant?.latitude,
          longitude: restaurant?.longitude,
          orderRadiusMeters: restaurant?.orderRadiusMeters,
          locationVerificationEnabled: restaurant?.locationVerificationEnabled,
        }}
      >
        <CustomerShell name={restaurant?.name ?? 'Nexora Dine'}>{children}</CustomerShell>
      </CustomerLocationProvider>
    </CartProvider>
  )
}
