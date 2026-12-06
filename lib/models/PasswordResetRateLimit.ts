import mongoose, { Schema, Model } from 'mongoose'

interface IPasswordResetRateLimit {
  _id: string
  count: number
  windowStartedAt: Date
  expiresAt: Date
}

const PasswordResetRateLimitSchema = new Schema<IPasswordResetRateLimit>(
  {
    _id: { type: String, required: true },
    count: { type: Number, required: true },
    windowStartedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false }
)

PasswordResetRateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

const PasswordResetRateLimit: Model<IPasswordResetRateLimit> =
  mongoose.models.PasswordResetRateLimit ||
  mongoose.model<IPasswordResetRateLimit>('PasswordResetRateLimit', PasswordResetRateLimitSchema)

export default PasswordResetRateLimit
