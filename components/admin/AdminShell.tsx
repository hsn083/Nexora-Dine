'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Sidebar from './Sidebar'
import TopNav from './TopNav'

interface NotificationSummary {
  orders: number
  waiterRequests: number
  latestOrderId: string | null
  latestWaiterRequestId: string | null
}

interface Props {
  restaurantName: string
  admin: { name: string; email: string; role: string }
  children: React.ReactNode
}

function playNotificationSound(context: AudioContext | null) {
  if (!context || context.state !== 'running') return

  const startAt = context.currentTime
  const notes = [
    { frequency: 880, offset: 0, duration: 0.14 },
    { frequency: 1174.66, offset: 0.17, duration: 0.25 },
  ]

  for (const note of notes) {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    const noteStart = startAt + note.offset
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(note.frequency, noteStart)
    gain.gain.setValueAtTime(0.0001, noteStart)
    gain.gain.exponentialRampToValueAtTime(0.12, noteStart + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + note.duration)
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start(noteStart)
    oscillator.stop(noteStart + note.duration)
  }
}

export default function AdminShell({ restaurantName, admin, children }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const [notifications, setNotifications] = useState({ orders: 0, waiterRequests: 0 })
  const [soundEnabled, setSoundEnabled] = useState(false)
  const audioContext = useRef<AudioContext | null>(null)
  const soundEnabledRef = useRef(false)
  const latestNotifications = useRef<Pick<NotificationSummary, 'latestOrderId' | 'latestWaiterRequestId'> | null>(null)
  const pathnameRef = useRef(pathname)
  const routerRef = useRef(router)
  pathnameRef.current = pathname
  routerRef.current = router

  useEffect(() => {
    let stopped = false
    let inFlight = false
    let timeout: ReturnType<typeof setTimeout>

    const pollNotifications = async () => {
      if (stopped || inFlight || document.visibilityState !== 'visible') return
      inFlight = true
      try {
        const response = await fetch('/api/admin/notifications', { cache: 'no-store' })
        if (!response.ok) throw new Error(`Notification request failed (${response.status})`)
        const summary: NotificationSummary = await response.json()
        if (stopped) return

        const previous = latestNotifications.current
        const newOrder =
          !!previous && !!summary.latestOrderId && summary.latestOrderId !== previous.latestOrderId
        const newWaiterRequest =
          !!previous &&
          !!summary.latestWaiterRequestId &&
          summary.latestWaiterRequestId !== previous.latestWaiterRequestId

        if ((newOrder || newWaiterRequest) && soundEnabledRef.current) {
          playNotificationSound(audioContext.current)
        }

        const currentPath = pathnameRef.current
        if (
          newOrder &&
          (currentPath === '/admin' ||
            currentPath === '/admin/orders' ||
            currentPath === '/admin/payments' ||
            currentPath === '/admin/reports' ||
            currentPath === '/admin/customers')
        ) {
          routerRef.current.refresh()
        } else if (newWaiterRequest && currentPath === '/admin/waiter-requests') {
          routerRef.current.refresh()
        }

        latestNotifications.current = {
          latestOrderId: summary.latestOrderId,
          latestWaiterRequestId: summary.latestWaiterRequestId,
        }
        setNotifications((current) =>
          current.orders === summary.orders && current.waiterRequests === summary.waiterRequests
            ? current
            : { orders: summary.orders, waiterRequests: summary.waiterRequests }
        )
      } catch (error) {
        if (!stopped) console.error('Failed to load admin notifications', error)
      } finally {
        inFlight = false
        if (!stopped && document.visibilityState === 'visible') {
          timeout = setTimeout(pollNotifications, 8_000)
        }
      }
    }

    const onVisibilityChange = () => {
      clearTimeout(timeout)
      if (document.visibilityState === 'visible') void pollNotifications()
    }

    if (document.visibilityState === 'visible') void pollNotifications()
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      stopped = true
      clearTimeout(timeout)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  useEffect(() => () => {
    void audioContext.current?.close()
    audioContext.current = null
  }, [])

  const toggleNotificationSound = async () => {
    if (soundEnabledRef.current) {
      soundEnabledRef.current = false
      setSoundEnabled(false)
      return
    }

    try {
      if (!window.AudioContext) throw new Error('Audio notifications are not supported by this browser')
      const context = audioContext.current ?? new window.AudioContext()
      audioContext.current = context
      await context.resume()
      soundEnabledRef.current = true
      setSoundEnabled(true)
    } catch (error) {
      console.error('Failed to enable notification sound', error)
    }
  }

  const logout = async () => {
    await fetch('/api/admin/auth/logout', { method: 'POST' })
    router.replace('/admin/login')
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-page">
      <Sidebar
        restaurantName={restaurantName}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onLogout={logout}
        orderNotifications={notifications.orders}
        waiterRequestNotifications={notifications.waiterRequests}
      />
      <div className="lg:pl-64">
        <TopNav
          admin={admin}
          onMenu={() => setMenuOpen(true)}
          soundEnabled={soundEnabled}
          onToggleSound={toggleNotificationSound}
        />
        <main className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">{children}</main>
      </div>
    </div>
  )
}
