'use client'

import { useState } from 'react'
import { BellRing, GlassWater, HandHelping, X } from 'lucide-react'
import { useCart } from './CartProvider'
import { api } from '@/lib/client-api'
import { toast } from '@/hooks/use-toast'
import { TABLE_SESSION_EXPIRED_MESSAGE } from '@/lib/table-session-constants'

const OPTIONS = [
  { type: 'call_waiter', label: 'Call waiter', icon: BellRing },
  { type: 'water', label: 'Water please', icon: GlassWater },
  { type: 'assistance', label: 'Need help', icon: HandHelping },
] as const

export default function WaiterButton() {
  const { tableId, ready } = useCart()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  if (!ready || !tableId) return null

  const send = async (type: (typeof OPTIONS)[number]['type']) => {
    setBusy(true)
    try {
      await api('/api/waiter-requests', 'POST', { tableId, type })
      toast({ title: 'Request sent', description: 'A waiter will be with you shortly.' })
      setOpen(false)
    } catch (e) {
      const message = (e as Error).message
      if (message === TABLE_SESSION_EXPIRED_MESSAGE) {
        window.dispatchEvent(new Event('table-session-refresh'))
      }
      toast({ title: 'Could not send request', description: message, variant: 'error' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 mx-auto flex w-full max-w-md justify-end px-4">
      <div className="pointer-events-auto flex flex-col items-end gap-2">
        {open && (
          <div className="w-48 rounded-2xl border border-gray-100 bg-white p-2 shadow-premium">
            {OPTIONS.map(({ type, label, icon: Icon }) => (
              <button key={type} disabled={busy} onClick={() => send(type)} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-ink hover:bg-gray-50 disabled:opacity-50">
                <Icon className="h-4 w-4 text-brand-purple" /> {label}
              </button>
            ))}
          </div>
        )}
        <button
          aria-label={open ? 'Close waiter options' : 'Call waiter'}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="flex min-h-10 items-center gap-1.5 rounded-full bg-primary px-3 text-xs font-semibold text-white shadow-premium transition hover:bg-primary-hover active:scale-95"
        >
          {open ? <X className="h-3.5 w-3.5" /> : <BellRing className="h-3.5 w-3.5" />}
          {open ? 'Close' : 'Call waiter'}
        </button>
      </div>
    </div>
  )
}
