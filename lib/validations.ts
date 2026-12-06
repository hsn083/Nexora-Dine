import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

export const categorySchema = z.object({
  name: z.string().min(2, 'Name is required').trim(),
  slug: z.string().min(2, 'Slug is required').trim().toLowerCase(),
  description: z.string().optional(),
  imageUrl: z.string().optional().or(z.literal('')),
  displayOrder: z.coerce.number().default(0),
  isActive: z.boolean().default(true),
})

export const menuItemSchema = z.object({
  categoryId: z.string().min(1, 'Category is required'),
  name: z.string().min(2, 'Name is required').trim(),
  slug: z.string().min(2, 'Slug is required').trim().toLowerCase(),
  description: z.string().optional(),
  price: z.coerce.number().min(0, 'Price must be positive'),
  imageUrl: z.string().optional(),
  isAvailable: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isVegetarian: z.boolean().default(false),
  labels: z.array(z.string()).default([]),
  displayOrder: z.coerce.number().default(0),
  variations: z
    .array(
      z.object({
        name: z.string().min(1),
        priceAdjustment: z.coerce.number().default(0),
      })
    )
    .default([]),
  addOns: z
    .array(
      z.object({
        name: z.string().min(1),
        price: z.coerce.number().min(0),
      })
    )
    .default([]),
})

export const tableSchema = z.object({
  tableNumber: z.string().min(1, 'Table number is required').trim(),
  name: z.string().optional(),
  capacity: z.coerce.number().min(1).default(4),
  status: z.enum(['active', 'inactive', 'maintenance']).default('active'),
  isActive: z.boolean().default(true),
})

export const orderCreateSchema = z.object({
  tableId: z.string().min(1, 'Table is required'),
  customerName: z.string().min(1, 'Name is required').trim(),
  customerPhone: z.string().min(1, 'Phone is required').trim(),
  paymentMethod: z.enum(['cash', 'online']),
  specialInstructions: z.string().optional(),
  items: z
    .array(
      z.object({
        menuItemId: z.string().optional(),
        name: z.string().min(1),
        price: z.coerce.number().min(0),
        quantity: z.coerce.number().min(1),
        variations: z
          .array(z.object({ name: z.string(), priceAdjustment: z.coerce.number().default(0) }))
          .default([]),
        addOns: z
          .array(z.object({ name: z.string(), price: z.coerce.number().min(0) }))
          .default([]),
        specialInstructions: z.string().optional(),
      })
    )
    .min(1, 'At least one item is required'),
  subtotal: z.coerce.number().min(0),
  taxAmount: z.coerce.number().min(0).default(0),
  serviceChargeAmount: z.coerce.number().min(0).default(0),
  total: z.coerce.number().min(0),
})

export const orderStatusSchema = z.object({
  status: z.enum(['accepted', 'preparing', 'ready', 'completed', 'rejected']),
  rejectionReason: z.string().optional(),
})

export const waiterRequestSchema = z.object({
  tableId: z.string().min(1),
  type: z.enum(['call_waiter', 'water', 'assistance']),
  note: z.string().trim().max(300).optional(),
})

export const restaurantSettingsSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2).toLowerCase(),
  description: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  currency: z.string().optional(),
  taxRate: z.coerce.number().min(0).optional(),
  serviceCharge: z.coerce.number().min(0).optional(),
  openingTime: z.string().optional(),
  closingTime: z.string().optional(),
  isAvailable: z.boolean().optional(),
})
