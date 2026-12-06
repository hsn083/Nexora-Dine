/**
 * Demo data: one restaurant, one owner account, categories, menu items and 5 tables.
 * Run with:  npm run seed      (reads .env.local)
 * Safe to run twice - it stops if the restaurant already exists.
 */
import mongoose from 'mongoose'
import { connectToDatabase } from '../lib/db'
import Restaurant from '../lib/models/Restaurant'
import Admin from '../lib/models/Admin'
import Category from '../lib/models/Category'
import MenuItem from '../lib/models/MenuItem'
import Table from '../lib/models/Table'

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@nexora.com'
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'password123'

async function seed() {
  await connectToDatabase()

  if (await Restaurant.exists({ slug: 'nexora-dine' })) {
    console.log('Seed skipped: restaurant "nexora-dine" already exists.')
    return
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  const restaurant = await Restaurant.create({
    name: process.env.NEXT_PUBLIC_RESTAURANT_NAME || 'Nexora Dine',
    slug: 'nexora-dine',
    domains: [appUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')],
    description: 'Premium dining experience with authentic flavors.',
    phone: '+1 234 567 8900',
    address: '123 Gourmet Street, Food City',
    currency: 'PKR',
    taxRate: 0,
    serviceCharge: 0,
    openingTime: '08:00',
    closingTime: '23:00',
    isAvailable: true,
    isActive: true,
  })

  const admin = await Admin.create({
    name: 'Restaurant Admin',
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD, // hashed by the model's pre-save hook
    role: 'owner',
    restaurant: restaurant._id,
    isActive: true,
  })

  const [main, fast, drinks] = await Category.create([
    { restaurant: restaurant._id, name: 'Main Course', slug: 'main-course', description: 'Hearty main dishes', displayOrder: 1 },
    { restaurant: restaurant._id, name: 'Fast Food', slug: 'fast-food', description: 'Burgers, fries and more', displayOrder: 2 },
    { restaurant: restaurant._id, name: 'Beverages', slug: 'beverages', description: 'Cold and hot drinks', displayOrder: 3 },
  ])

  const base = { restaurant: restaurant._id, isAvailable: true, isFeatured: false, isVegetarian: false }
  await MenuItem.create([
    { ...base, category: main._id, name: 'Chicken Biryani', slug: 'chicken-biryani', description: 'Fragrant basmati rice with tender chicken and spices.', price: 1200, isFeatured: true, labels: ['Signature'], displayOrder: 1,
      variations: [{ name: 'Full', priceAdjustment: 0 }, { name: 'Half', priceAdjustment: -400 }],
      addOns: [{ name: 'Extra Chicken', price: 200 }, { name: 'Raita', price: 100 }] },
    { ...base, category: main._id, name: 'Beef Karahi', slug: 'beef-karahi', description: 'Traditional beef karahi cooked with tomatoes and green chilies.', price: 1400, isFeatured: true, labels: ['Spicy'], displayOrder: 2,
      variations: [{ name: 'Full', priceAdjustment: 0 }, { name: 'Half', priceAdjustment: -500 }],
      addOns: [{ name: 'Naan', price: 120 }] },
    { ...base, category: main._id, name: 'Paneer Tikka', slug: 'paneer-tikka', description: 'Grilled cottage cheese with spices and mint chutney.', price: 650, isAvailable: false, isVegetarian: true, labels: ['Veg'], displayOrder: 3 },
    { ...base, category: fast._id, name: 'Zinger Burger', slug: 'zinger-burger', description: 'Crispy chicken fillet with lettuce and special sauce.', price: 450, labels: ['Popular'], displayOrder: 1,
      addOns: [{ name: 'Cheese', price: 60 }, { name: 'Fries', price: 150 }] },
    { ...base, category: drinks._id, name: 'Cold Coffee', slug: 'cold-coffee', description: 'Chilled coffee with milk and ice cream.', price: 250, isVegetarian: true, labels: ['Cold'], displayOrder: 1 },
  ])

  // Table numbers are strings (the admin UI and API use strings).
  await Table.create(
    [1, 2, 3, 4, 5].map((n) => ({ restaurant: restaurant._id, tableNumber: String(n), name: `Table ${n}`, capacity: n === 3 ? 6 : n === 4 ? 2 : 4 }))
  )

  console.log('Seed complete.')
  console.log(`Admin login: ${admin.email} / ${ADMIN_PASSWORD}  (change this before going live!)`)
}

seed()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect())
