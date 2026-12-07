'use client'

import { useEffect, useState } from 'react'
import { Loader2, MoreHorizontal } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { api } from '@/lib/client-api'
import { toast } from '@/hooks/use-toast'
import { ORDER_STATUSES, STATUS_LABEL, STATUS_VARIANT } from '@/lib/order-status'

const TARGETS = ORDER_STATUSES.filter((s) => s !== 'new')

export default function OrderStatusDropdown({ orderId, currentStatus }: { orderId: string; currentStatus: string }) {
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState<string | null>(null)
  const [status, setStatus] = useState(currentStatus)

  useEffect(() => setStatus(currentStatus), [currentStatus])

  async function update(status: string) {
    setSaving(status)
    try {
      const result = await api<{ status: string }>(`/api/admin/orders/${orderId}/status`, 'PATCH', { status })
      setStatus(result.status)
      setOpen(false)
    } catch (e) {
      toast({ title: 'Could not update order', description: (e as Error).message, variant: 'error' })
    } finally {
      setSaving(null)
    }
  }

  return (
    <div className="relative inline-block">
      <button onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1 rounded-lg px-1 py-0.5 hover:bg-gray-100" aria-haspopup="menu" aria-expanded={open}>
        <Badge variant={STATUS_VARIANT[status] ?? 'default'}>{STATUS_LABEL[status] ?? status}</Badge>
        <MoreHorizontal className="w-4 h-4 text-gray-400" />
      </button>
      {open && (
        <div className="absolute right-0 mt-1 w-36 rounded-xl border border-gray-200 bg-white shadow-premium z-20 py-1" onMouseLeave={() => setOpen(false)}>
          {TARGETS.map((s) => (
            <button key={s} disabled={s === status || saving !== null} onClick={() => update(s)}
              className="flex w-full items-center gap-2 text-left px-3 py-2 text-sm text-ink hover:bg-gray-50 disabled:text-gray-300 disabled:hover:bg-transparent">
              {saving === s && <Loader2 className="w-3 h-3 animate-spin" />}
              {STATUS_LABEL[s]}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
