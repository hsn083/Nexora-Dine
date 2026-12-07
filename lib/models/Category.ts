import mongoose, { Schema, Document, Model } from 'mongoose'

export interface ICategory extends Document {
  restaurant: mongoose.Types.ObjectId
  name: string
  slug: string
  description?: string
  imageUrl?: string
  displayOrder: number
  isActive: boolean
}

const CategorySchema = new Schema<ICategory>(
  {
    restaurant: { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    description: { type: String, trim: true },
    imageUrl: { type: String, trim: true },
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
)

CategorySchema.index({ restaurant: 1, slug: 1 }, { unique: true })
CategorySchema.index({ restaurant: 1, isActive: 1 })
CategorySchema.index({ restaurant: 1, displayOrder: 1 })
CategorySchema.index({ restaurant: 1, isActive: 1, displayOrder: 1, name: 1 })

export const Category: Model<ICategory> =
  mongoose.models.Category || mongoose.model<ICategory>('Category', CategorySchema)

export default Category
