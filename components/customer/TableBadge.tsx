'use client'

import Link from 'next/link'
import { QrCode, Hash } from 'lucide-react'
import { useCart } from './CartProvider'

export default function TableBadge() {
  const { tableNumber, ready } = useCart()
  if (!ready) return null
  return tableNumber ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-brand-purple/10 text-brand-purple px-3 py-1 text-xs font-semibold"><Hash className="w-3 h-3" />Table {tableNumber}</span>
  ) : (
    <Link href="/" className="inline-flex items-center gap-1 rounded-full bg-amber-50 text-amber-700 px-3 py-1 text-xs font-semibold"><QrCode className="w-3 h-3" />Scan table QR</Link>
  )
}
