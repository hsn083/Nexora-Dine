'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useCart } from './CartProvider'

/** QR landing: stores the (server-validated) table in the cart, then opens the menu. */
export default function TableSetter({ tableId, tableNumber }: { tableId: string; tableNumber: string | number }) {
  const router = useRouter()
  const { setTable } = useCart()

  useEffect(() => {
    setTable(tableId, tableNumber)
    router.replace('/menu')
  }, [router, setTable, tableId, tableNumber])

  return (
    <div className="min-h-screen flex items-center justify-center text-gray-500 text-sm">
      Opening menu for table {tableNumber}…
    </div>
  )
}
