'use client'

import { QrCode } from 'lucide-react'
import { useCart } from './CartProvider'

/** Shown only when the guest hasn't scanned a table QR yet (they can browse, but not order). */
export default function TableHint() {
  const { tableNumber, ready } = useCart()
  if (!ready || tableNumber) return null
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-amber-100">
      <QrCode className="h-6 w-6 shrink-0" />
      <p>Scan the QR code on your table to start ordering.</p>
    </div>
  )
}
