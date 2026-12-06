import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { CreditCard } from 'lucide-react'
import { getOrderForTracking } from '@/lib/services/orders'
import { getOnlineGateways } from '@/lib/payments/gateways'

export const metadata: Metadata = { title: 'Payment' }

export default async function PaymentInitPage({ searchParams }: { searchParams: Promise<{ orderId?: string; token?: string }> }) {
  const { orderId, token } = await searchParams
  const order = orderId && token ? await getOrderForTracking(orderId, token) : null
  if (!order || !orderId || !token) notFound()

  const trackUrl = `/order-success/${orderId}?token=${token}`
  const online = getOnlineGateways().length > 0

  return (
    <div className="text-center py-12 space-y-4">
      <CreditCard className="w-12 h-12 mx-auto text-brand-purple" />
      <h1 className="text-xl font-bold text-ink">Order {order.orderNumber} received</h1>
      {online ? (
        <>
          <p className="text-sm text-gray-500">Continue to the payment page to complete your online payment.</p>
          <a href={`/api/payments/online/init?orderId=${orderId}&token=${token}`} className="inline-flex rounded-2xl bg-brand-purple px-8 py-3 font-semibold text-white">Pay now</a>
        </>
      ) : (
        <p className="text-sm text-gray-500">Online payment isn&apos;t available right now. Your order is with the kitchen - you can pay at the table.</p>
      )}
      <div><Link href={trackUrl} className="text-sm text-brand-purple underline">Track my order</Link></div>
    </div>
  )
}
