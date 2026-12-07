import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IMenuItemAddOn {
  name: string
  price: number
}

export interface IMenuItemVariation {
  name: string
  price?: number
  priceAdjustment?: number
}

export interface IMenuItem extends Document {
  restaurant: mongoose.Types.ObjectId
  category: mongoose.Types.ObjectId
  name: string
  slug: string
  description?: string
  price: number
  imageUrl?: string
  isAvailable: boolean
  isFeatured: boolean
  isVegetarian: boolean
  labels: string[]
  displayOrder: number
  variations: IMenuItemVariation[]
  addOns: IMenuItemAddOn[]
}

const MenuItemSchema = new Schema<IMenuItem>(
  {
    restaurant: { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    description: { type: String, trim: true },
    price: { type: Number, required: true, min: 0 },
    imageUrl: { type: String, trim: true },
    isAvailable: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    isVegetarian: { type: Boolean, default: false },
    labels: [{ type: String, trim: true }],
    displayOrder: { type: Number, default: 0 },
    variations: [
      {
        name: { type: String, required: true, trim: true },
        price: { type: Number, min: 0 },
        priceAdjustment: { type: Number },
      },
    ],
    addOns: [
      {
        name: { type: String, required: true, trim: true },
        price: { type: Number, required: true, min: 0 },
      },
    ],
  },
  { timestamps: true }
)

MenuItemSchema.index({ restaurant: 1, slug: 1 }, { unique: true })
MenuItemSchema.index({ restaurant: 1, category: 1 })
MenuItemSchema.index({ restaurant: 1, isAvailable: 1, isFeatured: 1 })
MenuItemSchema.index({ restaurant: 1, displayOrder: 1 })
MenuItemSchema.index({ restaurant: 1, isAvailable: 1, displayOrder: 1, name: 1 })
MenuItemSchema.index({ name: 'text', description: 'text' })

export const MenuItem: Model<IMenuItem> =
  mongoose.models.MenuItem || mongoose.model<IMenuItem>('MenuItem', MenuItemSchema)

export default MenuItem
