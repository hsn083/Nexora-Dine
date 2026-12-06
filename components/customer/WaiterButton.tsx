'use client'

import { useState } from 'react'
import { BellRing, GlassWater, HandHelping, X } from 'lucide-react'
import { useCart } from './CartProvider'
import { api } from '@/lib/client-api'
import { toast } from '@/hooks/use-toast'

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
      toast({ title: 'Could not send request', description: (e as Error).message, variant: 'error' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed right-4 bottom-24 z-40 flex flex-col items-end gap-2">
      {open && (
        <div className="rounded-2xl bg-white border border-gray-100 shadow-premium p-2 w-48">
          {OPTIONS.map(({ type, label, icon: Icon }) => (
            <button key={type} disabled={busy} onClick={() => send(type)} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-ink hover:bg-gray-50 disabled:opacity-50">
              <Icon className="w-4 h-4 text-brand-purple" /> {label}
            </button>
          ))}
        </div>
      )}
      <button aria-label="Call waiter" onClick={() => setOpen((o) => !o)} className="w-12 h-12 rounded-full bg-primary text-white shadow-premium flex items-center justify-center hover:bg-primaryHover">
        {open ? <X className="w-5 h-5" /> : <BellRing className="w-5 h-5" />}
      </button>
    </div>
  )
}
