import mongoose, { Schema, Document, Model } from 'mongoose'
import { compareAdminPassword, hashAdminPassword } from '../passwords'

export interface IAdmin extends Document {
  name: string
  email: string
  password: string
  role: 'owner' | 'manager' | 'staff'
  restaurant: mongoose.Types.ObjectId
  isActive: boolean
  lastLoginAt?: Date
  passwordChangedAt?: Date
  authVersion: number
  comparePassword(candidate: string): Promise<boolean>
}

const AdminSchema = new Schema<IAdmin>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['owner', 'manager', 'staff'], default: 'staff' },
    restaurant: { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date },
    passwordChangedAt: { type: Date },
    authVersion: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
)

AdminSchema.pre<IAdmin>('save', async function (next) {
  if (!this.isModified('password')) return next()
  this.password = await hashAdminPassword(this.password)
  next()
})

AdminSchema.methods.comparePassword = async function (candidate: string): Promise<boolean> {
  return compareAdminPassword(candidate, this.password)
}

export const Admin: Model<IAdmin> =
  mongoose.models.Admin || mongoose.model<IAdmin>('Admin', AdminSchema)

export default Admin
