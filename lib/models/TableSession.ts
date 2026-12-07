import mongoose, { Document, Model, Schema } from 'mongoose'

export interface ITableSession extends Document {
  table: mongoose.Types.ObjectId
  restaurant: mongoose.Types.ObjectId
  tokenHash: string
  expiresAt: Date
  cleanupAt: Date
  createdAt: Date
  updatedAt: Date
}

const TableSessionSchema = new Schema<ITableSession>(
  {
    table: { type: Schema.Types.ObjectId, ref: 'Table', required: true, index: true },
    restaurant: { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true, index: true },
    cleanupAt: { type: Date, required: true },
  },
  { timestamps: true }
)

TableSessionSchema.index({ cleanupAt: 1 }, { expireAfterSeconds: 0 })

export const TableSession: Model<ITableSession> =
  mongoose.models.TableSession || mongoose.model<ITableSession>('TableSession', TableSessionSchema)

export default TableSession
