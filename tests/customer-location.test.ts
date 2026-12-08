import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  CUSTOMER_LOCATION_INACCURATE_MESSAGE,
  CUSTOMER_LOCATION_REQUIRED_MESSAGE,
  CUSTOMER_OUTSIDE_RADIUS_MESSAGE,
  DEFAULT_ORDER_RADIUS_METERS,
  RESTAURANT_LOCATION_UNCONFIGURED_MESSAGE,
  haversineDistanceMeters,
  isLocationVerificationEnabled,
  validateRequiredCustomerLocation,
  validateCustomerLocation,
} from '../lib/customer-location'

const now = 1_000_000
const restaurant = { latitude: 0, longitude: 0 }

test('allows fresh accurate GPS readings inside the configured restaurant radius', () => {
  const result = validateCustomerLocation(
    { latitude: 0.0001, longitude: 0, accuracy: 10, timestamp: now },
    restaurant,
    now
  )

  assert.equal(result.allowed, true)
  if (result.allowed) {
    assert.ok(result.distanceMeters < DEFAULT_ORDER_RADIUS_METERS)
    assert.equal(result.verifiedAt.getTime(), now)
  }
})

test('rejects GPS readings outside the configured restaurant radius', () => {
  const result = validateCustomerLocation(
    { latitude: 0.001, longitude: 0, accuracy: 10, timestamp: now },
    restaurant,
    now
  )

  assert.deepEqual(result, { allowed: false, reason: CUSTOMER_OUTSIDE_RADIUS_MESSAGE })
})

test('rejects missing restaurant coordinates and inaccurate, stale, or invalid customer coordinates', () => {
  const validLocation = { latitude: 0, longitude: 0, accuracy: 10, timestamp: now }

  assert.deepEqual(
    validateCustomerLocation(validLocation, {}, now),
    { allowed: false, reason: RESTAURANT_LOCATION_UNCONFIGURED_MESSAGE }
  )
  assert.deepEqual(
    validateCustomerLocation({ ...validLocation, accuracy: 101 }, restaurant, now),
    { allowed: false, reason: CUSTOMER_LOCATION_INACCURATE_MESSAGE }
  )
  assert.deepEqual(
    validateCustomerLocation({ ...validLocation, timestamp: now - 30_001 }, restaurant, now),
    { allowed: false, reason: CUSTOMER_LOCATION_REQUIRED_MESSAGE }
  )
  assert.deepEqual(
    validateCustomerLocation({ ...validLocation, latitude: 91 }, restaurant, now),
    { allowed: false, reason: CUSTOMER_LOCATION_REQUIRED_MESSAGE }
  )
})

test('Haversine distance returns near zero for the same coordinates', () => {
  assert.equal(haversineDistanceMeters({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 0 }), 0)
})

test('rejects order submissions that omit GPS coordinates', () => {
  assert.deepEqual(validateRequiredCustomerLocation(), {
    allowed: false,
    reason: CUSTOMER_LOCATION_REQUIRED_MESSAGE,
  })
})

test('location verification remains enabled for existing restaurants and can be disabled explicitly', () => {
  assert.equal(isLocationVerificationEnabled(undefined), true)
  assert.equal(isLocationVerificationEnabled(true), true)
  assert.equal(isLocationVerificationEnabled(false), false)
})
