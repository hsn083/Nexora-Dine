import mongoose, { Schema, Document, Model } from "mongoose"
import { nanoid } from "nanoid"

export interface IOrderItem {
  menuItem?: mongoose.Types.ObjectId
  name: string
  price: number
  quantity: number
  variations?: Array<{ name: string; price?: number; priceAdjustment?: number }>
  addOns?: Array<{ name: string; price: number }>
  specialInstructions?: string
}

export interface IOrderStatusHistory {
  status: string
  changedBy?: string
  changedAt: Date
  note?: string
}

export interface ICustomerInfo {
  name: string
  phone?: string
  customerId?: mongoose.Types.ObjectId
}

export interface IOrder extends Document {
  restaurant: mongoose.Types.ObjectId
  table: mongoose.Types.ObjectId
  tableNumber: string | number
  orderNumber: string
  submissionKey?: string
  trackingToken: string
  customer: ICustomerInfo
  items: IOrderItem[]
  subtotal: number
  taxAmount: number
  serviceChargeAmount: number
  discountAmount: number
  total: number
  paymentMethod: "cash" | "online"
  paymentStatus: "pending" | "paid" | "failed" | "refunded"
  status: "new" | "accepted" | "preparing" | "ready" | "completed" | "rejected"
  rejectionReason?: string
  specialInstructions?: string
  estimatedPrepTime?: number
  statusHistory: IOrderStatusHistory[]
  source: "qr" | "admin"
  createdAt: Date
  updatedAt: Date
}

const OrderSchema = new Schema<IOrder>(
  {
    restaurant: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true, index: true },
    table: { type: Schema.Types.ObjectId, ref: "Table", required: true, index: true },
    tableNumber: { type: Schema.Types.Mixed, required: true },
    orderNumber: { type: String, required: true, unique: true, index: true },
    submissionKey: { type: String, trim: true },
    trackingToken: { type: String, required: true, unique: true, index: true },
    customer: {
      name: { type: String, required: true, trim: true },
     phone: { type: String, trim: true },
      customerId: { type: Schema.Types.ObjectId, ref: "Customer" },
    },
    items: [
      {
        menuItem: { type: Schema.Types.ObjectId, ref: "MenuItem" },
        name: { type: String, required: true },
        price: { type: Number, required: true, min: 0 },
        quantity: { type: Number, required: true, min: 1 },
        variations: [{ name: String, price: Number, priceAdjustment: Number }],
        addOns: [{ name: String, price: Number }],
        specialInstructions: { type: String, trim: true },
      },
    ],
    subtotal: { type: Number, required: true, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    serviceChargeAmount: { type: Number, default: 0, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, enum: ["cash", "online"], required: true },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },
    status: {
      type: String,
      enum: ["new", "accepted", "preparing", "ready", "completed", "rejected"],
      default: "new",
      index: true,
    },
    rejectionReason: { type: String, trim: true },
    specialInstructions: { type: String, trim: true },
    estimatedPrepTime: { type: Number, min: 0 },
    statusHistory: [
      {
        status: { type: String, required: true },
        changedBy: { type: String },
        changedAt: { type: Date, default: Date.now },
        note: { type: String, trim: true },
      },
    ],
    source: { type: String, enum: ["qr", "admin"], default: "qr" },
  },
  { timestamps: true }
)

OrderSchema.index({ restaurant: 1, status: 1, createdAt: -1 })
OrderSchema.index({ restaurant: 1, createdAt: -1 })
OrderSchema.index({ restaurant: 1, paymentMethod: 1, createdAt: -1 })
OrderSchema.index({ restaurant: 1, paymentStatus: 1, createdAt: -1 })
OrderSchema.index({ table: 1, createdAt: -1 })
OrderSchema.index(
  { restaurant: 1, submissionKey: 1 },
  { unique: true, partialFilterExpression: { submissionKey: { $type: 'string' } } }
)

OrderSchema.pre<IOrder>("validate", function (next) {
  if (!this.orderNumber) {
    this.orderNumber = `ND-${nanoid(8).toUpperCase()}`
  }
  if (!this.trackingToken) {
    this.trackingToken = nanoid(24)
  }
  if (this.isNew && !this.statusHistory.length) {
    this.statusHistory = [
      {
        status: this.status,
        changedAt: new Date(),
        note: "Order placed",
      },
    ]
  }
  next()
})

export const Order: Model<IOrder> =
  mongoose.models.Order || mongoose.model<IOrder>("Order", OrderSchema)

export default Order
