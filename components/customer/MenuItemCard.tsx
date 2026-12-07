'use client'

import Link from 'next/link'
import Image from 'next/image'
import { memo } from 'react'
import { Plus, Utensils } from 'lucide-react'
import { useCartActions } from './CartProvider'
import { toast } from '@/hooks/use-toast'
import { formatCurrency } from '@/lib/utils'
import { getMenuStartingPrice } from '@/lib/menu-pricing'

export type CardItem = {
  _id: string
  name: string
  slug: string
  price: number
  imageUrl?: string
  isVegetarian?: boolean
  variations?: { name: string; price?: number; priceAdjustment?: number }[]
  addOns?: unknown[]
}

/** Grid card. The (+) adds straight to the cart, or opens the item when it has options to choose. */
function MenuItemCard({ item, currency }: { item: CardItem; currency: string }) {
  const { addItem } = useCartActions()
  const hasOptions = !!item.variations?.length || !!item.addOns?.length
  const href = `/menu/${item.slug}`

  const quickAdd = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    addItem({ menuItemId: item._id, name: item.name, price: item.price, quantity: 1, imageUrl: item.imageUrl })
    toast({ title: 'Added to cart', description: item.name })
  }

  return (
    <Link href={href} className="group block overflow-hidden rounded-2xl bg-white shadow-soft ring-1 ring-gray-100 transition active:scale-[0.98]">
      <div className="relative aspect-[4/3] bg-soft-indigo">
        {item.imageUrl ? (
          <Image
            src={item.imageUrl}
            alt={item.name}
            fill
            sizes="(max-width: 448px) 50vw, 224px"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center"><Utensils className="h-9 w-9 text-brand-gold" /></div>
        )}
        {item.isVegetarian && <span className="absolute left-2 top-2 rounded-full bg-white/90 px-1.5 py-0.5 text-[9px] font-semibold text-green-700">VEG</span>}
      </div>
      <div className="flex items-end justify-between gap-2 p-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-ink">{item.name}</h3>
          <p className="text-sm font-bold text-brand-purple">{item.variations?.length ? 'From ' : ''}{formatCurrency(getMenuStartingPrice(item), currency)}</p>
        </div>
        {hasOptions ? (
          <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-purple text-white"><Plus className="h-4 w-4" /></span>
        ) : (
          <button onClick={quickAdd} aria-label={`Add ${item.name} to cart`} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-purple text-white active:scale-90">
            <Plus className="h-4 w-4" />
          </button>
        )}
      </div>
    </Link>
  )
}

export default memo(MenuItemCard)
