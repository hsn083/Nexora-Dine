'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

/** Re-fetches the server component data every few seconds (live orders / waiter calls). */
export default function AutoRefresh({ seconds = 15 }: { seconds?: number }) {
  const router = useRouter()
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>

    const scheduleRefresh = () => {
      clearTimeout(timeout)
      if (document.visibilityState !== 'visible') return
      timeout = setTimeout(() => {
        router.refresh()
        scheduleRefresh()
      }, seconds * 1000)
    }

    const onVisibilityChange = () => {
      clearTimeout(timeout)
      if (document.visibilityState === 'visible') {
        router.refresh()
        scheduleRefresh()
      }
    }

    scheduleRefresh()
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      clearTimeout(timeout)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [router, seconds])
  return null
}
