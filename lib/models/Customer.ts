import mongoose, { Schema, Document, Model } from 'mongoose'

export interface ICustomer extends Document {
  restaurant: mongoose.Types.ObjectId
  name: string
  phone: string
  totalOrders: number
  totalSpent: number
  lastOrderAt?: Date
}

const CustomerSchema = new Schema<ICustomer>(
  {
    restaurant: { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    totalOrders: { type: Number, default: 0, min: 0 },
    totalSpent: { type: Number, default: 0, min: 0 },
    lastOrderAt: { type: Date },
  },
  { timestamps: true }
)

CustomerSchema.index({ restaurant: 1, phone: 1 }, { unique: true })
CustomerSchema.index({ restaurant: 1, totalOrders: -1 })

export const Customer: Model<ICustomer> =
  mongoose.models.Customer || mongoose.model<ICustomer>('Customer', CustomerSchema)

export default Customer
