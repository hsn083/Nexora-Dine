import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/db'
import Payment from '@/lib/models/Payment'
import { getOrderForTracking } from '@/lib/services/orders'

export async function GET(request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  const token = new URL(request.url).searchParams.get('token')
  const { orderId } = await params
  // Only someone holding the order's tracking token may read its payment status.
  const order = token ? await getOrderForTracking(orderId, token) : null
  if (!order) return NextResponse.json({ error: 'Payment not found' }, { status: 404 })

  await connectToDatabase()
  const payment = await Payment.findOne({ order: order._id }).sort({ createdAt: -1 }).lean()
  if (!payment) return NextResponse.json({ error: 'Payment not found' }, { status: 404 })

  return NextResponse.json({
    status: payment.status,
    gateway: payment.gateway,
    amount: payment.amount,
    transactionReference: payment.transactionReference,
  })
}
