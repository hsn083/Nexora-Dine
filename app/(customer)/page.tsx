import { Suspense } from 'react'
import MenuBrowser from '@/components/customer/MenuBrowser'
import NotSetUp from '@/components/customer/NotSetUp'
import TableDetector from '@/components/customer/TableDetector'
import TableHint from '@/components/customer/TableHint'
import { getRequestRestaurant } from '@/lib/services/restaurant'
import { getPublicMenu } from '@/lib/services/menu'
import { serialize } from '@/lib/serialize'

export default async function HomePage() {
  const restaurant = await getRequestRestaurant()
  if (!restaurant) return <NotSetUp />
  const groups = serialize(await getPublicMenu(restaurant._id.toString()))

  return (
    <div className="space-y-5">
      <Suspense fallback={null}><TableDetector /></Suspense>

      <section
        className="relative overflow-hidden rounded-3xl bg-softIndigo p-6 text-ink shadow-soft"
        style={restaurant.coverUrl ? { backgroundImage: `linear-gradient(90deg, rgba(245,248,255,.94), rgba(245,248,255,.62)), url(${restaurant.coverUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}
      >
        <span className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-accent/10 blur-2xl" />
        <h1 className="relative font-serif text-2xl font-bold leading-tight">Delicious Food<br />Great Experience</h1>
        <span className="relative mt-3 block h-0.5 w-16 rounded bg-accent" />
        {restaurant.description && <p className="relative mt-3 max-w-[85%] text-sm text-gray-700">{restaurant.description}</p>}
        {restaurant.openingTime && restaurant.closingTime && <p className="relative mt-2 text-xs font-semibold text-accent">Open {restaurant.openingTime} – {restaurant.closingTime}</p>}
      </section>

      <TableHint />
      <MenuBrowser groups={groups} currency={restaurant.currency || 'PKR'} />
    </div>
  )
}
