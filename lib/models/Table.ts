import mongoose, { Schema, Document, Model } from "mongoose"
import { nanoid } from "nanoid"

export interface ITable extends Document {
  restaurant: mongoose.Types.ObjectId
  tableNumber: string | number
  name?: string
  capacity?: number
  status: "active" | "inactive" | "maintenance"
  isActive: boolean
  publicToken: string
  qrUrl?: string
  lastOrderAt?: Date
}

const TableSchema = new Schema<ITable>(
  {
    restaurant: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true, index: true },
    tableNumber: { type: Schema.Types.Mixed, required: true },
    name: { type: String, trim: true },
    capacity: { type: Number, default: 4, min: 1 },
    status: { type: String, enum: ["active", "inactive", "maintenance"], default: "active" },
    isActive: { type: Boolean, default: true },
    publicToken: { type: String, unique: true, index: true },
    qrUrl: { type: String, trim: true },
    lastOrderAt: { type: Date },
  },
  { timestamps: true }
)

TableSchema.index({ restaurant: 1, tableNumber: 1 }, { unique: true })
TableSchema.index({ restaurant: 1, isActive: 1 })

TableSchema.pre<ITable>("validate", function (next) {
  if (!this.publicToken) {
    this.publicToken = nanoid(10)
  }
  next()
})

export const Table: Model<ITable> =
  mongoose.models.Table || mongoose.model<ITable>("Table", TableSchema)

export default Table
