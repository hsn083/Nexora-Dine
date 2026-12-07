'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Check, ChefHat, Copy, Utensils, XCircle } from 'lucide-react'
import WaiterActions from './WaiterActions'
import { toast } from '@/hooks/use-toast'
import { cn, formatCurrency } from '@/lib/utils'
import { PAYMENT_VARIANT } from '@/lib/order-status'
import { addMyOrder } from '@/lib/my-orders'

type TrackedOrder = {
  orderNumber: string
  tableNumber: string | number
  status: string
  paymentStatus: string
  paymentMethod: string
  total: number
  items: { name: string; quantity: number; price: number; variations?: { name: string }[] }[]
  rejectionReason?: string
}

const STAGES = [
  { label: 'Received', icon: Check },
  { label: 'Preparing', icon: ChefHat },
  { label: 'Ready', icon: Utensils },
] as const
const stageOf = (status: string) => (status === 'new' ? 0 : status === 'accepted' || status === 'preparing' ? 1 : 2)

export default function OrderTracker({ orderId, token, currency }: { orderId: string; token: string; currency: string }) {
  const [order, setOrder] = useState<TrackedOrder | null>(null)
  const [error, setError] = useState('')
  const savedOrder = useRef(false)

  const load = useCallback(async (signal: AbortSignal) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/track?token=${encodeURIComponent(token)}`, {
        cache: 'no-store',
        signal,
      })
      if (!res.ok) throw new Error(`Order status request failed (${res.status})`)
      const result: { order: TrackedOrder } = await res.json()
      setOrder((current) => {
        if (
          current &&
          current.status === result.order.status &&
          current.paymentStatus === result.order.paymentStatus &&
          current.rejectionReason === result.order.rejectionReason
        ) {
          return current
        }
        return result.order
      })
      setError('')
      if (!savedOrder.current) {
        addMyOrder({ id: orderId, token, orderNumber: result.order.orderNumber, at: Date.now() })
        savedOrder.current = true
      }
      return result.order
    } catch {
      if (!signal.aborted) setError('We could not load this order.')
      return null
    }
  }, [orderId, token])

  useEffect(() => {
    let stopped = false
    let inFlight = false
    let timeout: ReturnType<typeof setTimeout>
    const controller = new AbortController()

    const poll = async () => {
      if (stopped || inFlight || document.visibilityState !== 'visible') return
      inFlight = true
      const latest = await load(controller.signal)
      inFlight = false
      const terminal =
        latest &&
        (latest.status === 'completed' || latest.status === 'rejected') &&
        latest.paymentStatus !== 'pending'
      if (!stopped && !terminal && document.visibilityState === 'visible') {
        timeout = setTimeout(poll, 15_000)
      }
    }

    const onVisibilityChange = () => {
      clearTimeout(timeout)
      if (document.visibilityState === 'visible') void poll()
    }

    void poll()
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      stopped = true
      clearTimeout(timeout)
      controller.abort()
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [load])

  if (error && !order) return <p className="py-16 text-center text-red-600">{error}</p>
  if (!order) return <p className="py-16 text-center text-gray-400">Loading your order…</p>

  const rejected = order.status === 'rejected'
  const stage = stageOf(order.status)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(order.orderNumber)
      toast({ title: 'Order number copied' })
    } catch {}
  }

  return (
    <div className="space-y-6 text-center">
      <div className="space-y-2 pt-2">
        {rejected ? (
          <XCircle className="mx-auto h-20 w-20 text-red-500" />
        ) : (
          <span className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-green-100">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-green-500 shadow-lg shadow-green-500/40"><Check className="h-9 w-9 text-white" strokeWidth={3} /></span>
          </span>
        )}
        <h1 className={cn('text-3xl font-bold', rejected ? 'text-red-600' : 'text-green-600')}>{rejected ? 'Order not accepted' : 'Order Received!'}</h1>
        <p className="text-sm text-gray-500">{rejected ? order.rejectionReason || 'The restaurant could not accept this order.' : 'Your order has been placed successfully.'}</p>
        <button onClick={copy} className="mx-auto inline-flex items-center gap-2 rounded-xl bg-brand-goldLight px-4 py-2 text-sm font-semibold text-ink ring-1 ring-brand-gold/40">
          Order #{order.orderNumber} <Copy className="h-4 w-4 text-brand-purple" />
        </button>
        <p className="text-xs text-gray-400">Table {order.tableNumber}</p>
      </div>

      {!rejected && (
        <div className="flex items-start justify-center">
          {STAGES.map(({ label, icon: Icon }, i) => (
            <div key={label} className="flex items-start">
              <div className="flex w-20 flex-col items-center gap-1.5">
                <span className={cn('flex h-9 w-9 items-center justify-center rounded-full', i <= stage ? 'bg-brand-purple text-white' : 'bg-white text-gray-400 ring-2 ring-gray-200')}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className={cn('text-xs font-medium', i <= stage ? 'text-ink' : 'text-gray-400')}>{label}</span>
              </div>
              {i < STAGES.length - 1 && <span className={cn('mt-[18px] h-0.5 w-8', i < stage ? 'bg-brand-purple' : 'bg-gray-200')} />}
            </div>
          ))}
        </div>
      )}

      <WaiterActions />

      <div className="space-y-2 rounded-2xl bg-white p-4 text-left text-sm shadow-soft ring-1 ring-gray-100">
        {order.items.map((it, i) => (
          <div key={i} className="flex justify-between">
            <span className="text-gray-600">{it.name}{it.variations?.length ? ` (${it.variations.map((variation) => variation.name).join(', ')})` : ''} × {it.quantity}</span>
            <span>{formatCurrency(it.price * it.quantity, currency)}</span>
          </div>
        ))}
        <div className="flex justify-between border-t border-gray-100 pt-2 font-bold"><span>Total</span><span className="text-brand-purple">{formatCurrency(order.total, currency)}</span></div>
        <div className="flex items-center justify-between text-gray-500">
          <span className="capitalize">{order.paymentMethod} payment</span>
          <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize', PAYMENT_VARIANT[order.paymentStatus] === 'success' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700')}>{order.paymentStatus}</span>
        </div>
      </div>

      <div className="space-y-3">
        <Link href="/menu" className="block rounded-2xl py-3 font-semibold text-brand-purple ring-2 ring-brand-purple/30">Order more</Link>
        <p className="text-xs text-gray-500">Thank you for dining with us! <span className="text-brand-purple">♥</span></p>
      </div>
    </div>
  )
}
