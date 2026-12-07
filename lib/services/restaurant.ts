import 'server-only'
import { cache } from 'react'
import { headers } from 'next/headers'
import { connectToDatabase } from '../db'
import Restaurant from '../models/Restaurant'

/**
 * Resolve the restaurant for a hostname (Restaurant.domains), falling back to
 * the first active restaurant. Every request is scoped to exactly one restaurant.
 */
export async function getCurrentRestaurant(hostname?: string) {
  await connectToDatabase()
  const host = (hostname || '').toLowerCase().replace(/^www\./, '')
  const hostNoPort = host.split(':')[0]

  let restaurant = null
  if (host && hostNoPort !== 'localhost') {
    restaurant = await Restaurant.findOne({ domains: { $in: [host, hostNoPort] }, isActive: true }).lean()
  }
  if (!restaurant) restaurant = await Restaurant.findOne({ isActive: true }).lean()
  return restaurant
}

/** Same as above, but reads the hostname from the incoming request. Cached per request. */
export const getRequestRestaurant = cache(async () => {
  const h = await headers()
  return getCurrentRestaurant(h.get('host') ?? undefined)
})

export const getRestaurantById = cache(async (id: string) => {
  await connectToDatabase()
  return Restaurant.findById(id).lean()
})
