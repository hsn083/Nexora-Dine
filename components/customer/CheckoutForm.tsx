'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Banknote, Check, CreditCard, Phone, QrCode, User } from 'lucide-react'
import { nanoid } from 'nanoid'
import { useCart } from './CartProvider'
import { placeOrder } from '@/lib/actions/place-order'
import { addMyOrder } from '@/lib/my-orders'
import { cn, formatCurrency } from '@/lib/utils'
import { TABLE_SESSION_EXPIRED_MESSAGE } from '@/lib/table-session-constants'
import { CUSTOMER_LOCATION_REQUIRED_MESSAGE } from '@/lib/customer-location'
import { useCustomerLocation } from './CustomerLocationProvider'

interface Props { canPayOnline: boolean; taxRate: number; serviceCharge: number; currency: string }

export default function CheckoutForm({ canPayOnline, taxRate, serviceCharge, currency }: Props) {
  const router = useRouter()
  const { items, tableNumber, tableId, subtotal, isEmpty, ready, clearCart } = useCart()
  const { enabled: locationRequired, status: locationStatus, requestLocation } = useCustomerLocation()
  const [form, setForm] = useState({ customerName: '', customerPhone: '', specialInstructions: '' })
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'online'>('cash')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const placed = useRef(false) // stops the "empty cart" redirect firing after a successful order
  const submissionKey = useRef<{ tableId: string; key: string } | null>(null)

  useEffect(() => {
    if (ready && isEmpty && !placed.current) router.replace('/menu')
  }, [ready, isEmpty, router])

  if (!ready || (isEmpty && !placed.current)) return null

  if (!tableId || !tableNumber) {
    return (
      <div className="space-y-3 rounded-2xl bg-white p-6 text-center shadow-soft">
        <QrCode className="mx-auto h-10 w-10 text-brand-purple" />
        <p className="font-semibold text-ink">Scan your table&apos;s QR code first</p>
        <p className="text-sm text-gray-500">We need to know which table to bring your order to.</p>
        <Link href="/cart" className="inline-flex rounded-xl px-5 py-2 text-sm font-semibold text-brand-purple ring-1 ring-brand-purple/30">Back to cart</Link>
      </div>
    )
  }

  const tax = Math.round(((subtotal * taxRate) / 100) * 100) / 100
  const service = Math.round(((subtotal * serviceCharge) / 100) * 100) / 100
  const total = subtotal + tax + service

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const locationResult = locationRequired ? await requestLocation() : null
      if (locationRequired && (!locationResult?.allowed || !locationResult.location)) {
        setError(locationResult?.reason || CUSTOMER_LOCATION_REQUIRED_MESSAGE)
        setSubmitting(false)
        return
      }

      const storageKey = `nd_order_submission_${tableId}`
      let currentSubmissionKey =
        submissionKey.current?.tableId === tableId ? submissionKey.current.key : null
      if (!currentSubmissionKey) {
        try {
          currentSubmissionKey = sessionStorage.getItem(storageKey)
        } catch {
          currentSubmissionKey = null
        }
      }
      if (!currentSubmissionKey) currentSubmissionKey = nanoid(24)
      submissionKey.current = { tableId, key: currentSubmissionKey }
      try {
        sessionStorage.setItem(storageKey, currentSubmissionKey)
      } catch {
        // Server-side uniqueness remains active when browser storage is unavailable.
      }
      const res = await placeOrder({
        tableId,
        submissionKey: currentSubmissionKey,
        customerName: form.customerName,
        customerPhone: form.customerPhone || undefined,
        paymentMethod,
        ...(locationResult?.location ? { location: locationResult.location } : {}),
        specialInstructions: form.specialInstructions || undefined,
        items: items.map((it) => ({
          menuItemId: it.menuItemId,
          quantity: it.quantity,
          variations: (it.variations ?? []).map((v) => ({ name: v.name })),
          addOns: (it.addOns ?? []).map((a) => ({ name: a.name })),
          specialInstructions: it.specialInstructions,
        })),
      })
      if (!res.success) {
        setError(res.error)
        if (res.error === TABLE_SESSION_EXPIRED_MESSAGE) {
          window.dispatchEvent(new Event('table-session-refresh'))
        }
        setSubmitting(false)
        return
      }
      placed.current = true
      submissionKey.current = null
      try {
        sessionStorage.removeItem(storageKey)
      } catch {
        // A later retry still resolves to the same order on the server.
      }
      const { id, trackingToken, orderNumber } = res.order
      addMyOrder({ id, token: trackingToken, orderNumber, at: Date.now() })
      clearCart()
      router.push(paymentMethod === 'online' ? `/payment/init?orderId=${id}&token=${trackingToken}` : `/order-success/${id}?token=${trackingToken}`)
    } catch {
      setError('Failed to place order. Please try again.')
      setSubmitting(false)
    }
  }

  const field = 'flex items-start gap-3'
  const inputCls = 'w-full rounded-xl border border-border bg-white px-3.5 py-3 text-base outline-none focus:border-primary focus:ring-1 focus:ring-primary'

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-4 rounded-2xl bg-white p-4 shadow-soft ring-1 ring-gray-100">
        <div className={field}>
          <User className="mt-8 h-5 w-5 shrink-0 text-gray-400" />
          <label className="flex-1 text-sm font-semibold text-ink">Your Name <span className="text-red-500">*</span>
            <input className={`${inputCls} mt-1.5 font-normal`} placeholder="Enter your name" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} required maxLength={80} autoComplete="name" />
          </label>
        </div>
        <div className={field}>
          <Phone className="mt-8 h-5 w-5 shrink-0 text-gray-400" />
          <label className="flex-1 text-sm font-semibold text-ink">Phone Number (Optional)
            <input className={`${inputCls} mt-1.5 font-normal`} type="tel" placeholder="Enter phone number" value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} maxLength={20} autoComplete="tel" />
          </label>
        </div>
        <label className="block text-sm font-semibold text-ink">Special instructions (optional)
          <input className={`${inputCls} mt-1.5 font-normal`} placeholder="e.g. Less spicy" value={form.specialInstructions} onChange={(e) => setForm({ ...form, specialInstructions: e.target.value })} maxLength={500} />
        </label>
        <p className="rounded-xl bg-brand-purple/5 px-3 py-2 text-sm text-brand-purple">Serving to <b>Table {tableNumber}</b> · detected from your QR code</p>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-bold text-ink">Order Summary</h2>
        <div className="space-y-2 rounded-2xl bg-white p-4 text-sm shadow-soft ring-1 ring-gray-100">
          {items.map((it, i) => (
            <div key={i} className="flex justify-between gap-3">
              <span className="text-gray-700">
                {it.name} {!!it.variations?.length && <span className="text-gray-500">({it.variations.map((v) => v.name).join(', ')})</span>}
                <span className="text-gray-400"> x{it.quantity}</span>
              </span>
              <span className="font-medium">{formatCurrency(it.price * it.quantity, currency)}</span>
            </div>
          ))}
          <div className="space-y-1 border-t border-gray-100 pt-2 text-gray-500">
            {(tax > 0 || service > 0) && <div className="flex justify-between"><span>Subtotal</span><span>{formatCurrency(subtotal, currency)}</span></div>}
            {tax > 0 && <div className="flex justify-between"><span>Tax ({taxRate}%)</span><span>{formatCurrency(tax, currency)}</span></div>}
            {service > 0 && <div className="flex justify-between"><span>Service ({serviceCharge}%)</span><span>{formatCurrency(service, currency)}</span></div>}
            <div className="flex justify-between text-base font-bold text-ink"><span>Total</span><span className="text-brand-purple">{formatCurrency(total, currency)}</span></div>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-bold text-ink">Payment Method:</h2>
        <div className="grid grid-cols-2 gap-3">
          {([['cash', 'Cash', Banknote, true], ['online', 'Online Payment', CreditCard, canPayOnline]] as const).map(([value, label, Icon, enabled]) => {
            const on = paymentMethod === value
            return (
              <button key={value} type="button" disabled={!enabled} onClick={() => setPaymentMethod(value)}
                className={cn('flex flex-col items-center gap-1 rounded-2xl p-3 text-sm font-semibold ring-2 transition disabled:opacity-50', on ? 'bg-brand-purple/5 text-brand-purple ring-brand-purple' : 'bg-white text-ink ring-gray-200')}>
                <span className="flex items-center gap-2">
                  <span className={cn('flex h-5 w-5 items-center justify-center rounded-full', on ? 'bg-brand-purple text-white' : 'ring-2 ring-gray-300')}>{on && <Check className="h-3 w-3" />}</span>
                  <Icon className="h-5 w-5" />
                </span>
                {label}
                {!enabled && <span className="text-[10px] font-normal text-gray-400">Not available</span>}
              </button>
            )
          })}
        </div>
      </div>

      {error && <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</div>}

      <button type="submit" disabled={submitting || !form.customerName.trim() || (locationRequired && locationStatus !== 'inside')} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-4 text-base font-semibold text-white shadow-soft transition hover:bg-primaryHover active:scale-[0.98] disabled:opacity-50">
        <Check className="h-5 w-5" /> {submitting ? 'Placing order…' : `Place Order · ${formatCurrency(total, currency)}`}
      </button>
    </form>
  )
}
