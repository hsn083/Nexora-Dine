'use client'

import { useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { useCart } from './CartProvider'

/**
 * Reads `?table=` and `?tableId=` (set by the QR landing page) and binds them to the cart.
 * Scanning a different table's QR replaces the previous table. The server re-validates
 * the table on every order, so this is a convenience - not a trust boundary.
 * Must be rendered inside <Suspense> (uses useSearchParams).
 */
export default function TableDetector() {
  const params = useSearchParams()
  const { tableId, setTable } = useCart()
  const table = params.get('table')
  const id = params.get('tableId')

  useEffect(() => {
    if (id && table && id !== tableId) setTable(id, table)
  }, [id, table, tableId, setTable])

  return null
}
