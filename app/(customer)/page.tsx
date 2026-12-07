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
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#4b1d2a] via-[#743344] to-[#ad7141] p-6 text-white shadow-premium"
        style={restaurant.coverUrl ? { backgroundImage: `linear-gradient(90deg, rgba(52,24,30,.92), rgba(87,39,48,.62)), url(${restaurant.coverUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}
      >
        <span className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-amber-200/20 blur-2xl" />
        <p className="relative text-[10px] font-semibold uppercase tracking-[0.24em] text-amber-200">Fresh · Made to order</p>
        <h1 className="relative mt-2 font-serif text-3xl font-bold leading-tight">Good food,<br />beautiful moments.</h1>
        <span className="relative mt-4 block h-1 w-14 rounded-full bg-amber-300" />
        {restaurant.description && <p className="relative mt-3 max-w-[90%] text-sm leading-relaxed text-white/85">{restaurant.description}</p>}
        {restaurant.openingTime && restaurant.closingTime && <p className="relative mt-4 inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-amber-100">Open {restaurant.openingTime} – {restaurant.closingTime}</p>}
      </section>

      <TableHint />
      <MenuBrowser groups={groups} currency={restaurant.currency || 'PKR'} />
    </div>
  )
}
