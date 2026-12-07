'use client'

import { useState } from 'react'
import { BellRing, Droplet } from 'lucide-react'
import { useCart } from './CartProvider'
import { api } from '@/lib/client-api'
import { toast } from '@/hooks/use-toast'
import { TABLE_SESSION_EXPIRED_MESSAGE } from '@/lib/table-session-constants'

export default function WaiterActions() {
  const { tableId, ready } = useCart()
  const [busy, setBusy] = useState<string | null>(null)
  if (!ready || !tableId) return null

  const send = async (type: 'call_waiter' | 'water') => {
    setBusy(type)
    try {
      await api('/api/waiter-requests', 'POST', { tableId, type })
      toast({ title: 'Request sent', description: 'A waiter will be with you shortly.' })
    } catch (e) {
      const message = (e as Error).message
      if (message === TABLE_SESSION_EXPIRED_MESSAGE) {
        window.dispatchEvent(new Event('table-session-refresh'))
      }
      toast({ title: 'Could not send request', description: message, variant: 'error' })
    } finally {
      setBusy(null)
    }
  }

  const base = 'flex flex-1 flex-col items-center gap-1 rounded-xl py-3 text-sm font-semibold active:scale-95 disabled:opacity-60'
  return (
    <div className="flex gap-3">
      <button disabled={busy !== null} onClick={() => send('call_waiter')} className={`${base} bg-brand-purple text-white`}><BellRing className="h-5 w-5" />Call Waiter</button>
      <button disabled={busy !== null} onClick={() => send('water')} className={`${base} bg-white text-ink ring-1 ring-brand-purple/40`}><Droplet className="h-5 w-5 text-brand-purple" />Request Water</button>
    </div>
  )
}
