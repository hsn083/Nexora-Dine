import 'server-only'
import { cache } from 'react'
import { connectToDatabase } from '../db'
import Category from '../models/Category'
import MenuItem from '../models/MenuItem'
import { escapeRegex, isValidObjectId } from '../utils'

export async function getPublicMenu(restaurantId: string) {
  await connectToDatabase()
  const [categories, items] = await Promise.all([
    Category.find({ restaurant: restaurantId, isActive: true })
      .select('_id name displayOrder')
      .sort({ displayOrder: 1, name: 1 })
      .lean(),
    MenuItem.find({ restaurant: restaurantId, isAvailable: true })
      .select('_id category name slug price imageUrl isVegetarian variations.name variations.price variations.priceAdjustment addOns.name addOns.price displayOrder')
      .sort({ displayOrder: 1, name: 1 })
      .lean(),
  ])

  const itemsByCategory = new Map<string, typeof items>()
  for (const item of items) {
    const categoryId = item.category.toString()
    const categoryItems = itemsByCategory.get(categoryId)
    if (categoryItems) categoryItems.push(item)
    else itemsByCategory.set(categoryId, [item])
  }

  return categories
    .map((category) => ({ category, items: itemsByCategory.get(category._id.toString()) ?? [] }))
    .filter(({ items: categoryItems }) => categoryItems.length > 0)
}

export const getMenuItemBySlug = cache(async (restaurantId: string, slug: string) => {
  await connectToDatabase()
  return MenuItem.findOne({ restaurant: restaurantId, slug, isAvailable: true })
    .select('_id name slug description price imageUrl isAvailable isVegetarian labels variations addOns')
    .lean()
})

export async function getFeaturedItems(restaurantId: string, limit = 6) {
  await connectToDatabase()
  return MenuItem.find({ restaurant: restaurantId, isAvailable: true, isFeatured: true })
    .select('_id name slug price imageUrl isVegetarian variations.name variations.price variations.priceAdjustment addOns.name addOns.price')
    .sort({ displayOrder: 1 })
    .limit(limit)
    .lean()
}

export async function listCategories(restaurantId: string) {
  await connectToDatabase()
  return Category.find({ restaurant: restaurantId }).sort({ displayOrder: 1, name: 1 }).lean()
}

export async function listMenuItems(
  restaurantId: string,
  filters: { category?: string; isAvailable?: boolean; search?: string } = {}
) {
  await connectToDatabase()
  const query: Record<string, unknown> = { restaurant: restaurantId }
  if (filters.category && isValidObjectId(filters.category)) query.category = filters.category
  if (filters.isAvailable !== undefined) query.isAvailable = filters.isAvailable
  if (filters.search) {
    const rx = new RegExp(escapeRegex(filters.search), 'i')
    query.$or = [{ name: rx }, { description: rx }]
  }
  return MenuItem.find(query).sort({ displayOrder: 1, name: 1 }).lean()
}
