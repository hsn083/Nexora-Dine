import { Suspense } from 'react'
import type { Metadata } from 'next'
import MenuBrowser from '@/components/customer/MenuBrowser'
import NotSetUp from '@/components/customer/NotSetUp'
import TableDetector from '@/components/customer/TableDetector'
import TableHint from '@/components/customer/TableHint'
import { getRequestRestaurant } from '@/lib/services/restaurant'
import { getPublicMenu } from '@/lib/services/menu'
import { serialize } from '@/lib/serialize'

export const metadata: Metadata = { title: 'Menu' }

export default async function MenuPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const [restaurant, { q }] = await Promise.all([getRequestRestaurant(), searchParams])
  if (!restaurant) return <NotSetUp />
  const groups = serialize(await getPublicMenu(restaurant._id.toString()))

  return (
    <div className="space-y-5">
      <Suspense fallback={null}><TableDetector /></Suspense>
      <div className="text-center">
        <h1 className="text-2xl font-bold text-ink">Our Menu</h1>
        <p className="text-sm text-gray-500">Freshly made. Just for you.</p>
        <span className="mx-auto mt-2 block h-0.5 w-10 rounded bg-brand-gold" />
      </div>
      <TableHint />
      {groups.length === 0 ? (
        <p className="py-16 text-center text-gray-500">The menu is being updated. Please check back soon.</p>
      ) : (
        <MenuBrowser groups={groups} currency={restaurant.currency || 'PKR'} initialQuery={q ?? ''} />
      )}
    </div>
  )
}
