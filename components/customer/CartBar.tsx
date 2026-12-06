'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ShoppingBag } from 'lucide-react'
import { useCart } from './CartProvider'
import { formatCurrency } from '@/lib/utils'

/** Floating "view cart" bar shown on menu pages once something is in the cart. */
export default function CartBar({ currency }: { currency: string }) {
  const { itemCount, subtotal, ready } = useCart()
  const pathname = usePathname()
  if (!ready || itemCount === 0 || !pathname.startsWith('/menu')) return null
  return (
    <Link href="/cart" className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md flex items-center justify-between rounded-2xl bg-brand-purple text-white px-5 py-4 shadow-premium">
      <span className="flex items-center gap-2 font-medium"><ShoppingBag className="w-5 h-5" /> {itemCount} item{itemCount > 1 ? 's' : ''}</span>
      <span className="font-semibold">View cart · {formatCurrency(subtotal, currency)}</span>
    </Link>
  )
}
