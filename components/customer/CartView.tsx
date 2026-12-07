'use client'

import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Utensils } from 'lucide-react'
import { useCart } from './CartProvider'
import { formatCurrency } from '@/lib/utils'

export default function CartView({ currency }: { currency: string }) {
  const { items, ready, isEmpty, subtotal, updateQuantity, removeItem } = useCart()
  if (!ready) return null

  if (isEmpty) {
    return (
      <div className="space-y-4 py-20 text-center">
        <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand-purple/10"><ShoppingBag className="h-9 w-9 text-brand-purple" /></span>
        <p className="font-semibold text-ink">Your cart is empty</p>
        <p className="text-sm text-gray-500">Add something delicious from the menu.</p>
        <Link href="/menu" className="inline-flex rounded-2xl bg-brand-purple px-8 py-3 font-semibold text-white">Browse menu</Link>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        {items.map((it, i) => (
          <div key={`${it.menuItemId}-${i}`} className="flex gap-3 rounded-2xl bg-white p-3 shadow-soft ring-1 ring-gray-100">
            <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-soft-indigo">
              {it.imageUrl ? <Image src={it.imageUrl} alt="" fill sizes="80px" className="object-cover" /> : <Utensils className="h-6 w-6 text-brand-gold" />}
            </div>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-2">
                <p className="truncate font-semibold text-ink">{it.name}</p>
                <p className="shrink-0 text-sm font-semibold text-ink">{formatCurrency(it.price * it.quantity, currency)}</p>
              </div>
              {!!it.variations?.length && <p className="text-xs text-gray-500">{it.variations.map((v) => v.name).join(', ')}</p>}
              {!!it.addOns?.length && <p className="truncate text-xs text-gray-500">+ {it.addOns.map((a) => a.name).join(', ')}</p>}
              <div className="mt-auto flex items-center justify-between pt-2">
                <div className="flex items-center gap-2">
                  <button aria-label="Decrease" onClick={() => updateQuantity(i, it.quantity - 1)} className="flex h-8 w-8 items-center justify-center rounded-lg ring-1 ring-gray-200"><Minus className="h-4 w-4" /></button>
                  <span className="w-5 text-center text-sm font-semibold">{it.quantity}</span>
                  <button aria-label="Increase" onClick={() => updateQuantity(i, it.quantity + 1)} className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-purple text-white"><Plus className="h-4 w-4" /></button>
                </div>
                <button aria-label={`Remove ${it.name}`} onClick={() => removeItem(i)} className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-500"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-2 rounded-2xl bg-white p-4 shadow-soft ring-1 ring-gray-100">
        <div className="flex justify-between text-gray-600"><span>Subtotal:</span><span>{formatCurrency(subtotal, currency)}</span></div>
        <div className="flex items-baseline justify-between border-t border-gray-100 pt-2 text-lg font-bold"><span>Total:</span><span className="text-brand-purple">{formatCurrency(subtotal, currency)}</span></div>
        <p className="text-xs text-gray-400">Tax / service charge (if any) are added at checkout.</p>
      </div>

      <Link href="/checkout" className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-4 font-semibold text-white shadow-soft transition hover:bg-primary-hover">
        Proceed to Checkout <ArrowRight className="h-5 w-5" />
      </Link>
    </div>
  )
}
