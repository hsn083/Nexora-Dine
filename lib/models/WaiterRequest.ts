import mongoose, { Schema, Document, Model } from 'mongoose'

export type WaiterRequestType = 'call_waiter' | 'water' | 'assistance'
export type WaiterRequestStatus = 'pending' | 'completed'

export interface IWaiterRequest extends Document {
  restaurant: mongoose.Types.ObjectId
  table: mongoose.Types.ObjectId
  tableNumber: string | number
  type: WaiterRequestType
  status: WaiterRequestStatus
  note?: string
  completedAt?: Date
  completedBy?: string
  createdAt: Date
  updatedAt: Date
}

const WaiterRequestSchema = new Schema<IWaiterRequest>(
  {
    restaurant: { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
    table: { type: Schema.Types.ObjectId, ref: 'Table', required: true, index: true },
    tableNumber: { type: Schema.Types.Mixed, required: true },
    type: { type: String, enum: ['call_waiter', 'water', 'assistance'], required: true },
    status: { type: String, enum: ['pending', 'completed'], default: 'pending', index: true },
    note: { type: String, trim: true },
    completedAt: { type: Date },
    completedBy: { type: String },
  },
  { timestamps: true }
)

WaiterRequestSchema.index({ restaurant: 1, status: 1, createdAt: -1 })
WaiterRequestSchema.index({ restaurant: 1, createdAt: -1 })
WaiterRequestSchema.index({ table: 1, createdAt: -1 })

export const WaiterRequest: Model<IWaiterRequest> =
  mongoose.models.WaiterRequest ||
  mongoose.model<IWaiterRequest>('WaiterRequest', WaiterRequestSchema)

export default WaiterRequest
