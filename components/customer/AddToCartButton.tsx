'use client'

import { useState } from 'react'
import { Check, Minus, Plus, ShoppingCart } from 'lucide-react'
import { useCartActions } from './CartProvider'
import { toast } from '@/hooks/use-toast'
import { cn, formatCurrency } from '@/lib/utils'
import { getVariationPrice } from '@/lib/menu-pricing'

interface MenuItemLike {
  _id: string
  name: string
  price: number
  imageUrl?: string
  isAvailable: boolean
  variations?: { name: string; price?: number; priceAdjustment?: number }[]
  addOns?: { name: string; price: number }[]
}

export default function AddToCartButton({ item, currency = 'PKR' }: { item: MenuItemLike; currency?: string }) {
  const { addItem } = useCartActions()
  const [quantity, setQuantity] = useState(1)
  const [note, setNote] = useState('')
  const [variation, setVariation] = useState<string | null>(item.variations?.[0]?.name ?? null)
  const [addOnNames, setAddOnNames] = useState<string[]>([])

  const chosenVariation = item.variations?.find((v) => v.name === variation)
  const chosenAddOns = (item.addOns ?? []).filter((a) => addOnNames.includes(a.name))
  const variationPrice = chosenVariation ? getVariationPrice(item.price, chosenVariation) : item.price
  const unitPrice = variationPrice + chosenAddOns.reduce((s, a) => s + a.price, 0)
  const toggleAddOn = (n: string) => setAddOnNames((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n]))

  const handleAdd = () => {
    addItem({
      menuItemId: item._id,
      name: item.name,
      price: unitPrice,
      quantity,
      imageUrl: item.imageUrl,
      variations: chosenVariation ? [{ name: chosenVariation.name, price: variationPrice }] : [],
      addOns: chosenAddOns.map((a) => ({ name: a.name, price: a.price })),
      specialInstructions: note.trim() || undefined,
    })
    toast({ title: 'Added to cart', description: `${item.name} × ${quantity}` })
    setQuantity(1)
    setNote('')
  }

  const pill = (on: boolean) =>
    cn('rounded-full px-5 py-2 text-sm font-medium transition', on ? 'bg-brand-purple text-white shadow-sm' : 'bg-gray-100 text-ink')

  return (
    <div className="space-y-5">
      {!!item.variations?.length && (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-ink">Choose option:</p>
          <div className="flex flex-wrap gap-2">
            {item.variations.map((v) => (
              <button key={v.name} type="button" onClick={() => setVariation(v.name)} className={pill(variation === v.name)}>
                {v.name}<span className="ml-1 text-xs opacity-80">({formatCurrency(getVariationPrice(item.price, v), currency)})</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {!!item.addOns?.length && (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-ink">Add-ons:</p>
          <div className="flex flex-wrap gap-2">
            {item.addOns.map((a) => {
              const on = addOnNames.includes(a.name)
              return (
                <button key={a.name} type="button" onClick={() => toggleAddOn(a.name)} className={cn(pill(on), 'flex items-center gap-1')}>
                  {on && <Check className="h-3.5 w-3.5" />}{a.name} <span className="text-xs opacity-80">+{a.price}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Special instructions (optional)" className="input !rounded-xl !py-2.5 text-sm" aria-label="Special instructions" />

      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-ink">Quantity:</span>
        <div className="flex items-center gap-1 rounded-xl ring-1 ring-gray-200">
          <button type="button" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="flex h-10 w-10 items-center justify-center disabled:opacity-30"><Minus className="h-4 w-4" /></button>
          <span className="w-8 text-center font-semibold">{quantity}</span>
          <button type="button" aria-label="Increase quantity" onClick={() => setQuantity((q) => Math.min(50, q + 1))} className="flex h-10 w-10 items-center justify-center"><Plus className="h-4 w-4" /></button>
        </div>
      </div>

      <button onClick={handleAdd} disabled={!item.isAvailable} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-4 text-base font-semibold text-white shadow-soft transition hover:bg-primary-hover active:scale-[0.98] disabled:opacity-50">
        <ShoppingCart className="h-5 w-5" />
        {item.isAvailable ? `Add to Cart · ${formatCurrency(unitPrice * quantity, currency)}` : 'Unavailable'}
      </button>
    </div>
  )
}
