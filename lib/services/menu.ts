import 'server-only'
import { connectToDatabase } from '../db'
import Category from '../models/Category'
import MenuItem from '../models/MenuItem'
import { escapeRegex, isValidObjectId } from '../utils'

export async function getPublicMenu(restaurantId: string) {
  await connectToDatabase()
  const [categories, items] = await Promise.all([
    Category.find({ restaurant: restaurantId, isActive: true }).sort({ displayOrder: 1, name: 1 }).lean(),
    MenuItem.find({ restaurant: restaurantId, isAvailable: true }).sort({ displayOrder: 1, name: 1 }).lean(),
  ])
  return categories
    .map((category) => ({
      category,
      items: items.filter((i) => i.category.toString() === category._id.toString()),
    }))
    .filter((g) => g.items.length > 0)
}

export async function getMenuItemBySlug(restaurantId: string, slug: string) {
  await connectToDatabase()
  return MenuItem.findOne({ restaurant: restaurantId, slug, isAvailable: true }).lean()
}

export async function getFeaturedItems(restaurantId: string, limit = 6) {
  await connectToDatabase()
  return MenuItem.find({ restaurant: restaurantId, isAvailable: true, isFeatured: true })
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
