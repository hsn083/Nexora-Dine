import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IPayment extends Document {
  restaurant: mongoose.Types.ObjectId
  order: mongoose.Types.ObjectId
  transactionReference?: string
  gatewayReference?: string
  gateway: 'cash' | 'jazzcash' | 'easypaisa'
  amount: number
  currency: string
  status: 'pending' | 'paid' | 'failed' | 'refunded'
  gatewayResponse?: Record<string, unknown>
  paidAt?: Date
  createdAt: Date
  updatedAt: Date
}

const PaymentSchema = new Schema<IPayment>(
  {
    restaurant: { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
    order: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    transactionReference: { type: String, trim: true },
    gatewayReference: { type: String, trim: true, index: true },
    gateway: { type: String, enum: ['cash', 'jazzcash', 'easypaisa'], required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'PKR', trim: true },
    status: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
      index: true,
    },
    gatewayResponse: { type: Schema.Types.Mixed },
    paidAt: { type: Date },
  },
  { timestamps: true }
)

PaymentSchema.index({ restaurant: 1, status: 1, createdAt: -1 })

export const Payment: Model<IPayment> =
  mongoose.models.Payment || mongoose.model<IPayment>('Payment', PaymentSchema)

export default Payment
