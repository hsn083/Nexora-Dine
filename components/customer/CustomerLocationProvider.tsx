'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import {
  CUSTOMER_LOCATION_INACCURATE_MESSAGE,
  CUSTOMER_LOCATION_REQUIRED_MESSAGE,
  CUSTOMER_OUTSIDE_RADIUS_MESSAGE,
  RESTAURANT_LOCATION_UNCONFIGURED_MESSAGE,
  isLocationVerificationEnabled,
  validateCustomerLocation,
  type CustomerLocation,
  type RestaurantLocation,
} from '@/lib/customer-location'

type LocationStatus = 'disabled' | 'requesting' | 'inside' | 'permission-required' | 'outside' | 'unconfigured' | 'inaccurate'

interface CustomerLocationContextValue {
  enabled: boolean
  status: LocationStatus
  location: CustomerLocation | null
  requestLocation: () => Promise<{ location: CustomerLocation | null; allowed: boolean; reason?: string }>
  message: string
}

const CustomerLocationContext = createContext<CustomerLocationContextValue | null>(null)

export function CustomerLocationProvider({
  restaurantLocation,
  children,
}: {
  restaurantLocation: RestaurantLocation
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const enabled = isLocationVerificationEnabled(restaurantLocation.locationVerificationEnabled)
  const [status, setStatus] = useState<LocationStatus>(enabled ? 'requesting' : 'disabled')
  const [location, setLocation] = useState<CustomerLocation | null>(null)
  const requestStarted = useRef(false)

  const requestLocation = useCallback(() => {
    if (!enabled) {
      setStatus('disabled')
      return Promise.resolve({ location: null, allowed: true })
    }
    setStatus('requesting')
    return new Promise<{ location: CustomerLocation | null; allowed: boolean; reason?: string }>((resolve) => {
      if (!navigator.geolocation) {
        setLocation(null)
        setStatus('permission-required')
        resolve({ location: null, allowed: false, reason: CUSTOMER_LOCATION_REQUIRED_MESSAGE })
        return
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const current: CustomerLocation = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp,
          }
          const check = validateCustomerLocation(current, restaurantLocation)
          setLocation(current)
          if (check.allowed) {
            setStatus('inside')
          } else if (check.reason === CUSTOMER_OUTSIDE_RADIUS_MESSAGE) {
            setStatus('outside')
          } else if (check.reason === RESTAURANT_LOCATION_UNCONFIGURED_MESSAGE) {
            setStatus('unconfigured')
          } else if (check.reason === CUSTOMER_LOCATION_INACCURATE_MESSAGE) {
            setStatus('inaccurate')
          } else {
            setStatus('permission-required')
          }
          resolve({
            location: current,
            allowed: check.allowed,
            reason: check.allowed ? undefined : check.reason,
          })
        },
        (error) => {
          console.error('Unable to obtain customer location', error)
          setLocation(null)
          setStatus('permission-required')
          resolve({ location: null, allowed: false, reason: CUSTOMER_LOCATION_REQUIRED_MESSAGE })
        },
        { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 }
      )
    })
  }, [enabled, restaurantLocation])

  useEffect(() => {
    if (!enabled) {
      setStatus('disabled')
      return
    }
    const shouldRequestLocation =
      pathname === '/' ||
      pathname === '/menu' ||
      pathname.startsWith('/menu/') ||
      pathname.startsWith('/table/') ||
      pathname === '/cart' ||
      pathname === '/checkout'
    if (!shouldRequestLocation) return
    if (requestStarted.current) return
    requestStarted.current = true
    void requestLocation()
  }, [enabled, pathname, requestLocation])

  const message =
    status === 'disabled'
      ? ''
      : status === 'permission-required'
      ? CUSTOMER_LOCATION_REQUIRED_MESSAGE
      : status === 'outside'
        ? CUSTOMER_OUTSIDE_RADIUS_MESSAGE
        : status === 'inaccurate'
          ? CUSTOMER_LOCATION_INACCURATE_MESSAGE
          : status === 'unconfigured'
            ? RESTAURANT_LOCATION_UNCONFIGURED_MESSAGE
            : status === 'requesting'
              ? 'Checking your location…'
              : 'Your location is verified for ordering.'

  return (
    <CustomerLocationContext.Provider value={{ enabled, status, location, requestLocation, message }}>
      {children}
    </CustomerLocationContext.Provider>
  )
}

export function useCustomerLocation() {
  const context = useContext(CustomerLocationContext)
  if (!context) throw new Error('useCustomerLocation must be used within CustomerLocationProvider')
  return context
}

export function CustomerLocationNotice() {
  const { enabled, status, message, requestLocation } = useCustomerLocation()
  if (!enabled) return null

  return (
    <div
      className={`mx-4 mt-3 rounded-xl border px-3 py-2 text-xs ${
        status === 'inside'
          ? 'border-green-100 bg-green-50 text-green-800'
          : status === 'requesting'
            ? 'border-blue-100 bg-blue-50 text-blue-800'
            : 'border-amber-200 bg-amber-50 text-amber-900'
      }`}
      role={status === 'inside' || status === 'requesting' ? 'status' : 'alert'}
    >
      <p>{message}</p>
      {status !== 'inside' && status !== 'requesting' && (
        <button
          type="button"
          onClick={() => void requestLocation()}
          className="mt-1 font-semibold underline underline-offset-2"
        >
          Retry location permission
        </button>
      )}
      {status === 'requesting' && (
        <span className="sr-only">Please allow location access in your browser.</span>
      )}
    </div>
  )
}

