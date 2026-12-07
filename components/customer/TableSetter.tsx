'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Clock3, QrCode } from 'lucide-react'
import { useCartActions } from './CartProvider'
import {
  TABLE_QR_TOKEN_STORAGE_PREFIX,
  TABLE_SESSION_EXPIRED_MESSAGE,
} from '@/lib/table-session-constants'

interface Props {
  tableId: string
  tableNumber: string | number
  tableToken: string
}

/** QR landing: opens or reuses the server session before binding the table to the cart. */
export default function TableSetter({ tableId, tableNumber, tableToken }: Props) {
  const router = useRouter()
  const { setTable } = useCartActions()
  const [state, setState] = useState<'opening' | 'expired' | 'error'>('opening')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const requestStarted = useRef(false)

  const openSession = useCallback(async (reopen: boolean) => {
    setBusy(true)
    setError('')
    try {
      try {
        window.sessionStorage.setItem(`${TABLE_QR_TOKEN_STORAGE_PREFIX}:${tableId}`, tableToken)
      } catch (storageError) {
        console.error('Unable to retain table QR link for this tab', storageError)
      }

      const response = await fetch('/api/table-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tableToken, reopen }),
      })
      const result = await response.json()
      if (!response.ok) {
        setState(response.status === 410 ? 'expired' : 'error')
        setError(result.error || 'Unable to open table session. Please try again.')
        return
      }

      setTable(tableId, tableNumber)
      router.replace('/menu')
    } catch {
      setState('error')
      setError('Unable to open table session. Please check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }, [router, setTable, tableId, tableNumber, tableToken])

  useEffect(() => {
    if (requestStarted.current) return
    requestStarted.current = true
    void openSession(false)
  }, [openSession])

  if (state === 'expired') {
    return (
      <div className="mx-auto max-w-sm rounded-3xl bg-white px-6 py-9 text-center shadow-soft ring-1 ring-gray-100">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <Clock3 className="h-7 w-7" />
        </span>
        <h1 className="mt-4 text-xl font-bold text-ink">Table session expired</h1>
        <p className="mt-2 text-sm leading-6 text-gray-600">{TABLE_SESSION_EXPIRED_MESSAGE}</p>
        {error && error !== TABLE_SESSION_EXPIRED_MESSAGE && (
          <p className="mt-3 text-sm text-red-600" role="alert">{error}</p>
        )}
        <button
          type="button"
          onClick={() => void openSession(true)}
          disabled={busy}
          className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3 font-semibold text-white shadow-soft transition hover:bg-primary-hover disabled:opacity-60"
        >
          <QrCode className="h-5 w-5" />
          {busy ? 'Reopening table…' : 'Scan QR code again'}
        </button>
      </div>
    )
  }

  if (state === 'error') {
    return (
      <div className="mx-auto max-w-sm rounded-3xl bg-white px-6 py-9 text-center shadow-soft ring-1 ring-gray-100">
        <QrCode className="mx-auto h-10 w-10 text-brand-purple" />
        <h1 className="mt-4 text-xl font-bold text-ink">Unable to open this table</h1>
        <p className="mt-2 text-sm text-gray-600" role="alert">{error}</p>
        <button
          type="button"
          onClick={() => void openSession(false)}
          disabled={busy}
          className="mt-6 min-h-12 w-full rounded-2xl bg-primary px-5 py-3 font-semibold text-white disabled:opacity-60"
        >
          {busy ? 'Please wait…' : 'Try again'}
        </button>
      </div>
    )
  }

  return (
    <div className="flex min-h-[50vh] items-center justify-center gap-3 text-sm text-gray-500" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-gray-200 border-t-primary" />
      Opening menu for table {tableNumber}…
    </div>
  )
}
