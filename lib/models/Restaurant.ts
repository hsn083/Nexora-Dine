import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IRestaurant extends Document {
  name: string
  slug: string
  domains: string[]
  description?: string
  phone?: string
  address?: string
  currency?: string
  taxRate?: number
  serviceCharge?: number
  logoUrl?: string
  coverUrl?: string
  brandColorPurple?: string
  brandColorGold?: string
  brandColorNavy?: string
  openingTime?: string
  closingTime?: string
  latitude?: number
  longitude?: number
  orderRadiusMeters?: number
  locationVerificationEnabled?: boolean
  tableSessionEnabled?: boolean
  isAvailable?: boolean
  isActive?: boolean
  paymentSettings?: Record<string, unknown>
}

const RestaurantSchema = new Schema<IRestaurant>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    domains: [{ type: String, trim: true, lowercase: true }],
    description: { type: String, trim: true },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
    currency: { type: String, default: 'PKR', trim: true },
    taxRate: { type: Number, default: 0, min: 0 },
    serviceCharge: { type: Number, default: 0, min: 0 },
    logoUrl: { type: String, trim: true },
    coverUrl: { type: String, trim: true },
    brandColorPurple: { type: String, default: '#6D28D9', trim: true },
    brandColorGold: { type: String, default: '#D4A373', trim: true },
    brandColorNavy: { type: String, default: '#0F172A', trim: true },
    openingTime: { type: String, trim: true },
    closingTime: { type: String, trim: true },
    latitude: { type: Number, min: -90, max: 90 },
    longitude: { type: Number, min: -180, max: 180 },
    orderRadiusMeters: { type: Number, min: 1, max: 5000, default: 50 },
    locationVerificationEnabled: { type: Boolean, default: true },
    tableSessionEnabled: { type: Boolean, default: true },
    isAvailable: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
    paymentSettings: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
)

RestaurantSchema.index({ domains: 1 })
RestaurantSchema.index({ isActive: 1 })

export const Restaurant: Model<IRestaurant> =
  mongoose.models.Restaurant || mongoose.model<IRestaurant>('Restaurant', RestaurantSchema)

export default Restaurant
