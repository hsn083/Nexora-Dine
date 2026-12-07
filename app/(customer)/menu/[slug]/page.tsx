import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Image from 'next/image'
import { Utensils } from 'lucide-react'
import AddToCartButton from '@/components/customer/AddToCartButton'
import { getRequestRestaurant } from '@/lib/services/restaurant'
import { getMenuItemBySlug } from '@/lib/services/menu'
import { formatCurrency } from '@/lib/utils'
import { serialize } from '@/lib/serialize'
import { getMenuStartingPrice } from '@/lib/menu-pricing'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const restaurant = await getRequestRestaurant()
  const item = restaurant && (await getMenuItemBySlug(restaurant._id.toString(), slug))
  return { title: item ? item.name : 'Menu item' }
}

export default async function MenuItemPage({ params }: Props) {
  const { slug } = await params
  const restaurant = await getRequestRestaurant()
  if (!restaurant) notFound()
  const found = await getMenuItemBySlug(restaurant._id.toString(), slug)
  if (!found) notFound()
  const item = serialize(found)
  const currency = restaurant.currency || 'PKR'
  const startingPrice = getMenuStartingPrice(item)

  return (
    <div className="-mx-4 -mt-5">
      <div className="relative aspect-[4/3] w-full bg-soft-indigo">
        {item.imageUrl ? (
          <Image src={item.imageUrl} alt={item.name} fill priority sizes="100vw" className="object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center"><Utensils className="h-16 w-16 text-brand-gold" /></div>
        )}
      </div>

      <div className="relative -mt-6 space-y-5 rounded-t-3xl bg-cream px-5 pb-6 pt-6">
        <div>
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-2xl font-bold text-ink">{item.name}</h1>
            <span className="shrink-0 text-xl font-bold text-brand-purple">{item.variations?.length ? 'From ' : ''}{formatCurrency(startingPrice, currency)}</span>
          </div>
          {(item.isVegetarian || !!item.labels?.length) && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {item.isVegetarian && <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700">Vegetarian</span>}
              {item.labels?.map((l: string) => <span key={l} className="rounded-full bg-brand-purple/10 px-2.5 py-0.5 text-xs font-semibold text-brand-purple">{l}</span>)}
            </div>
          )}
          {item.description && <p className="mt-3 text-gray-600">{item.description}</p>}
        </div>
        <AddToCartButton item={item} currency={currency} />
      </div>
    </div>
  )
}
