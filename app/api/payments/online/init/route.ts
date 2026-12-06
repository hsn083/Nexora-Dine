import { NextResponse } from 'next/server'
import { getOrderForTracking } from '@/lib/services/orders'
import { connectToDatabase } from '@/lib/db'
import Payment from '@/lib/models/Payment'
import { initiatePayment } from '@/lib/payments/gateways'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const orderId = searchParams.get('orderId')
  const token = searchParams.get('token')
  if (!orderId || !token) return NextResponse.json({ error: 'Missing orderId or token' }, { status: 400 })

  const order = await getOrderForTracking(orderId, token)
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  if (order.paymentMethod !== 'online') return NextResponse.json({ error: 'Order is not an online payment' }, { status: 400 })

  await connectToDatabase()
  const payment = await Payment.findOne({ order: order._id }).sort({ createdAt: -1 }).lean()
  if (!payment || payment.gateway === 'cash') return NextResponse.json({ error: 'No online payment for this order' }, { status: 400 })

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin
  const result = await initiatePayment(payment.gateway, {
    orderId: order._id.toString(),
    amount: order.total,
    currency: payment.currency || 'PKR',
    customerName: order.customer.name,
    customerPhone: order.customer.phone,
    returnUrl: `${appUrl}/order-success/${order._id}?token=${token}`,
  })

  if (result.actionUrl) return NextResponse.redirect(new URL(result.actionUrl, appUrl))

  return NextResponse.json({
    status: result.status,
    orderId: order._id,
    message: result.message,
    requiresServerVerification: result.requiresServerVerification,
  })
}
