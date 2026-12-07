'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronRight, ClipboardList } from 'lucide-react'
import WaiterActions from './WaiterActions'
import { getMyOrders, type MyOrder } from '@/lib/my-orders'
import { STATUS_LABEL } from '@/lib/order-status'
import { cn, formatCurrency, formatTime } from '@/lib/utils'

type Live = { status: string; total: number }

export default function OrdersList({ currency }: { currency: string }) {
  const [orders, setOrders] = useState<MyOrder[] | null>(null)
  const [live, setLive] = useState<Record<string, Live>>({})

  useEffect(() => {
    const mine = getMyOrders()
    setOrders(mine)
    const requested = mine.slice(0, 10)
    if (requested.length === 0) return

    const controller = new AbortController()
    const loadStatuses = async () => {
      try {
        const response = await fetch('/api/orders/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orders: requested.map(({ id, token }) => ({ id, token })) }),
          signal: controller.signal,
        })
        if (!response.ok) throw new Error(`Order status request failed (${response.status})`)
        const result: { orders: Array<{ id: string; status: string; total: number }> } = await response.json()
        setLive(Object.fromEntries(result.orders.map((order) => [order.id, { status: order.status, total: order.total }])))
      } catch (error) {
        if (!controller.signal.aborted) console.error('Failed to load order statuses', error)
      }
    }

    void loadStatuses()
    return () => controller.abort()
  }, [])

  if (!orders) return null
  if (orders.length === 0) {
    return (
      <div className="space-y-3 py-20 text-center">
        <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand-purple/10"><ClipboardList className="h-9 w-9 text-brand-purple" /></span>
        <p className="font-semibold text-ink">No orders yet</p>
        <p className="text-sm text-gray-500">Orders you place from this phone show up here.</p>
        <Link href="/menu" className="inline-flex rounded-2xl bg-brand-purple px-8 py-3 font-semibold text-white">Browse menu</Link>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {orders.map((o) => {
          const l = live[o.id]
          const done = l?.status === 'completed' || l?.status === 'rejected'
          return (
            <Link key={o.id} href={`/order-success/${o.id}?token=${o.token}`} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-soft ring-1 ring-gray-100">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-ink">#{o.orderNumber}</p>
                <p className="text-xs text-gray-400">{formatTime(new Date(o.at))}{l ? ` · ${formatCurrency(l.total, currency)}` : ''}</p>
              </div>
              {l && <span className={cn('rounded-full px-3 py-1 text-xs font-semibold', done ? 'bg-gray-100 text-gray-500' : 'bg-brand-purple/10 text-brand-purple')}>{STATUS_LABEL[l.status] ?? l.status}</span>}
              <ChevronRight className="h-5 w-5 text-gray-300" />
            </Link>
          )
        })}
      </div>
      <WaiterActions />
    </div>
  )
}
