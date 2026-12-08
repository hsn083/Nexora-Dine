export const DEFAULT_ORDER_RADIUS_METERS = 50
export const MAX_CUSTOMER_LOCATION_ACCURACY_METERS = 100
export const MAX_CUSTOMER_LOCATION_AGE_MS = 30_000
export const CUSTOMER_LOCATION_REQUIRED_MESSAGE =
  'Location access is required to place an order. Please enable location permission and try again.'
export const CUSTOMER_OUTSIDE_RADIUS_MESSAGE =
  'You must be near the restaurant to place an order.'
export const RESTAURANT_LOCATION_UNCONFIGURED_MESSAGE =
  'Restaurant location is not configured. Please contact restaurant staff.'
export const CUSTOMER_LOCATION_INACCURATE_MESSAGE =
  'Your location could not be verified accurately. Please enable precise location and try again.'

export interface CustomerLocation {
  latitude: number
  longitude: number
  accuracy: number
  timestamp: number
}

export interface RestaurantLocation {
  latitude?: number | null
  longitude?: number | null
  orderRadiusMeters?: number | null
  locationVerificationEnabled?: boolean | null
}

export type CustomerLocationCheck =
  | { allowed: true; distanceMeters: number; verifiedAt: Date }
  | { allowed: false; reason: string }

export function validateRequiredCustomerLocation(location?: CustomerLocation | null) {
  return location
    ? { allowed: true as const, location }
    : { allowed: false as const, reason: CUSTOMER_LOCATION_REQUIRED_MESSAGE }
}

export function isLocationVerificationEnabled(enabled?: boolean | null) {
  return enabled !== false
}

export function haversineDistanceMeters(
  first: Pick<CustomerLocation, 'latitude' | 'longitude'>,
  second: Pick<CustomerLocation, 'latitude' | 'longitude'>
) {
  const radians = (degrees: number) => (degrees * Math.PI) / 180
  const latitudeDelta = radians(second.latitude - first.latitude)
  const longitudeDelta = radians(second.longitude - first.longitude)
  const firstLatitude = radians(first.latitude)
  const secondLatitude = radians(second.latitude)
  const rawHaversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(firstLatitude) * Math.cos(secondLatitude) * Math.sin(longitudeDelta / 2) ** 2
  const haversine = Math.min(1, Math.max(0, rawHaversine))

  return 6_371_000 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
}

export function validateCustomerLocation(
  location: CustomerLocation,
  restaurant: RestaurantLocation,
  serverNow = Date.now()
): CustomerLocationCheck {
  const { latitude, longitude, accuracy, timestamp } = location
  if (
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90 ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180 ||
    !Number.isFinite(accuracy) ||
    accuracy <= 0 ||
    !Number.isFinite(timestamp)
  ) {
    return { allowed: false, reason: CUSTOMER_LOCATION_REQUIRED_MESSAGE }
  }

  if (accuracy > MAX_CUSTOMER_LOCATION_ACCURACY_METERS) {
    return { allowed: false, reason: CUSTOMER_LOCATION_INACCURATE_MESSAGE }
  }

  const age = serverNow - timestamp
  if (age < -5_000 || age > MAX_CUSTOMER_LOCATION_AGE_MS) {
    return { allowed: false, reason: CUSTOMER_LOCATION_REQUIRED_MESSAGE }
  }

  const restaurantLatitude = restaurant.latitude
  const restaurantLongitude = restaurant.longitude
  if (
    !Number.isFinite(restaurantLatitude) ||
    restaurantLatitude === null ||
    restaurantLatitude === undefined ||
    restaurantLatitude < -90 ||
    restaurantLatitude > 90 ||
    !Number.isFinite(restaurantLongitude) ||
    restaurantLongitude === null ||
    restaurantLongitude === undefined ||
    restaurantLongitude < -180 ||
    restaurantLongitude > 180
  ) {
    return { allowed: false, reason: RESTAURANT_LOCATION_UNCONFIGURED_MESSAGE }
  }

  const configuredRadius = restaurant.orderRadiusMeters ?? DEFAULT_ORDER_RADIUS_METERS
  const radius = Number.isFinite(configuredRadius) && configuredRadius > 0
    ? configuredRadius
    : DEFAULT_ORDER_RADIUS_METERS
  const distanceMeters = haversineDistanceMeters(
    { latitude, longitude },
    { latitude: restaurantLatitude, longitude: restaurantLongitude }
  )

  if (distanceMeters > radius) {
    return { allowed: false, reason: CUSTOMER_OUTSIDE_RADIUS_MESSAGE }
  }

  return { allowed: true, distanceMeters, verifiedAt: new Date(serverNow) }
}
