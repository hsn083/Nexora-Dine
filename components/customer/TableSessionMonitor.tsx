'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Clock3, QrCode } from 'lucide-react'
import type { IScannerControls } from '@zxing/browser'
import { useCart } from './CartProvider'
import {
  TABLE_QR_TOKEN_STORAGE_PREFIX,
  TABLE_SESSION_EXPIRED_MESSAGE,
} from '@/lib/table-session-constants'

interface SessionStatusResponse {
  status: 'none' | 'active' | 'expired'
  tableId?: string
  tableNumber?: string | number | null
  tableToken?: string | null
  remainingMs?: number
  message?: string
  error?: string
}

function isSessionPage(pathname: string) {
  return (
    pathname === '/' ||
    pathname === '/menu' ||
    pathname.startsWith('/menu/') ||
    pathname === '/cart' ||
    pathname === '/checkout'
  )
}

function formatRemaining(milliseconds: number) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function getTableTokenFromQr(value: string) {
  try {
    const match = new URL(value, window.location.origin).pathname.match(/^\/table\/([^/]+)\/?$/)
    return match ? decodeURIComponent(match[1]) : null
  } catch {
    return null
  }
}

interface TableQrScannerProps {
  onDetected: (token: string) => void
  onError: (message: string) => void
  onCancel: () => void
}

function TableQrScanner({ onDetected, onError, onCancel }: TableQrScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    let active = true
    let scannerControls: IScannerControls | null = null

    const startScanner = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        onError('Camera access is unavailable. Use your device camera to open the table QR link.')
        return
      }

      try {
        const video = videoRef.current
        if (!video) return
        const { BrowserQRCodeReader } = await import('@zxing/browser')
        const reader = new BrowserQRCodeReader()
        scannerControls = await reader.decodeFromConstraints(
          { video: { facingMode: { ideal: 'environment' } }, audio: false },
          video,
          (result, _error, controls) => {
            if (!result || !active) return
            controls.stop()
            const token = getTableTokenFromQr(result.getText())
            if (!token) {
              onError('That QR code is not a valid restaurant table link.')
              return
            }
            onDetected(token)
          }
        )
        if (!active) scannerControls.stop()
      } catch (error) {
        if (!active) return
        console.error('Unable to start table QR scanner', error)
        onError('Unable to start the QR scanner. Allow camera access and try again.')
      }
    }

    void startScanner()
    return () => {
      active = false
      scannerControls?.stop()
    }
  }, [onDetected, onError])

  return (
    <div className="mt-5">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        aria-label="Camera view for scanning the table QR code"
        className="aspect-video w-full rounded-2xl bg-slate-950 object-cover"
      />
      <p className="mt-2 text-sm text-gray-600">Point your camera at the QR code on the table.</p>
      <button type="button" onClick={onCancel} className="mt-3 text-sm font-medium text-primary underline underline-offset-4">
        Cancel scan
      </button>
    </div>
  )
}

export default function TableSessionMonitor() {
  const pathname = usePathname()
  const { tableId, tableNumber, ready, setTable } = useCart()
  const [status, setStatus] = useState<'none' | 'active' | 'expired'>('none')
  const [remainingMs, setRemainingMs] = useState(0)
  const [tableToken, setTableToken] = useState<string | null>(null)
  const [scanning, setScanning] = useState(false)
  const [reopening, setReopening] = useState(false)
  const [error, setError] = useState('')
  const deadline = useRef<number | null>(null)
  const expirationCheckRequested = useRef(false)
  const refreshStatus = useRef<() => Promise<void>>(async () => {})

  useEffect(() => {
    if (!ready || !isSessionPage(pathname)) {
      deadline.current = null
      setStatus('none')
      return
    }

    let cancelled = false
    let checking = false

    const checkStatus = async () => {
      if (checking || document.visibilityState !== 'visible') return
      checking = true
      try {
        let savedTableToken: string | null = null
        if (tableId) {
          try {
            savedTableToken = window.sessionStorage.getItem(`${TABLE_QR_TOKEN_STORAGE_PREFIX}:${tableId}`)
          } catch (storageError) {
            console.error('Unable to read the saved table QR link', storageError)
          }
        }

        const query = tableId ? `?tableId=${encodeURIComponent(tableId)}` : ''
        const response = await fetch(`/api/table-session${query}`, { cache: 'no-store' })
        if (!response.ok) throw new Error(`Table session check failed (${response.status})`)
        const result: SessionStatusResponse = await response.json()
        if (cancelled) return

        const usableTableToken = result.tableToken ?? savedTableToken
        setTableToken(usableTableToken)
        if (result.tableToken && tableId) {
          try {
            window.sessionStorage.setItem(`${TABLE_QR_TOKEN_STORAGE_PREFIX}:${tableId}`, result.tableToken)
          } catch (storageError) {
            console.error('Unable to retain table QR link for this tab', storageError)
          }
        }
        if (result.status === 'active' && typeof result.remainingMs === 'number') {
          if (!tableId && result.tableId && result.tableNumber != null) {
            setTable(result.tableId, result.tableNumber)
          }
          deadline.current = performance.now() + result.remainingMs
          expirationCheckRequested.current = false
          setRemainingMs(result.remainingMs)
          setStatus('active')
          setError('')
        } else if (result.status === 'expired') {
          deadline.current = null
          setRemainingMs(0)
          setStatus('expired')
        } else {
          deadline.current = null
          setRemainingMs(0)
          setStatus('none')
        }
      } catch (reason) {
        if (!cancelled) console.error('Failed to check table session', reason)
      } finally {
        checking = false
      }
    }

    refreshStatus.current = checkStatus
    void checkStatus()
    const interval = window.setInterval(() => void checkStatus(), 30_000)
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') void checkStatus()
    }
    window.addEventListener('table-session-refresh', checkStatus)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      cancelled = true
      window.clearInterval(interval)
      window.removeEventListener('table-session-refresh', checkStatus)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [pathname, ready, setTable, tableId])

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (deadline.current === null) return
      const remaining = Math.max(0, deadline.current - performance.now())
      setRemainingMs(remaining)
      if (remaining === 0 && !expirationCheckRequested.current) {
        expirationCheckRequested.current = true
        void refreshStatus.current()
      }
    }, 1000)
    return () => window.clearInterval(interval)
  }, [])

  const reopenSession = useCallback(async (scannedToken?: string) => {
    if (reopening) return
    let tokenToUse = scannedToken ?? tableToken
    if (!tokenToUse && tableId) {
      try {
        tokenToUse = window.sessionStorage.getItem(`${TABLE_QR_TOKEN_STORAGE_PREFIX}:${tableId}`)
      } catch (storageError) {
        console.error('Unable to read the saved table QR link', storageError)
      }
    }
    if (!tokenToUse) {
      setError('')
      setScanning(true)
      return
    }

    setReopening(true)
    setError('')
    try {
      const response = await fetch('/api/table-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tableToken: tokenToUse, reopen: true }),
      })
      const result: SessionStatusResponse = await response.json()
      if (!response.ok) throw new Error(result.error || 'Unable to reopen table session.')

      if (result.tableId && result.tableNumber != null) {
        setTable(result.tableId, result.tableNumber)
      }
      setStatus('active')
      setRemainingMs(result.remainingMs ?? 0)
      deadline.current = performance.now() + (result.remainingMs ?? 0)
      expirationCheckRequested.current = false
      setError('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to reopen table session.')
    } finally {
      setReopening(false)
    }
  }, [reopening, setTable, tableId, tableToken])

  const onQrDetected = useCallback((token: string) => {
    setScanning(false)
    setTableToken(token)
    void reopenSession(token)
  }, [reopenSession])

  const onQrScanError = useCallback((message: string) => {
    setScanning(false)
    setError(message)
  }, [])

  const showSessionUi = isSessionPage(pathname)

  return (
    <>
      {showSessionUi && status === 'active' && (
        <div className="mx-4 mt-3 flex items-center justify-center gap-2 rounded-xl border border-amber-100 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900" role="status">
          <Clock3 className="h-4 w-4 shrink-0" />
          <span>
            Table {tableNumber ?? ''} session ends in{' '}
            <time className="font-bold tabular-nums">{formatRemaining(remainingMs)}</time>
          </span>
        </div>
      )}

      {showSessionUi && status === 'expired' && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4" role="presentation">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="table-session-expired-title"
            aria-describedby="table-session-expired-description"
            className="w-full max-w-sm rounded-3xl bg-white px-6 py-8 text-center shadow-2xl"
          >
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <Clock3 className="h-7 w-7" />
            </span>
            <h2 id="table-session-expired-title" className="mt-4 text-xl font-bold text-ink">
              Table session expired
            </h2>
            <p id="table-session-expired-description" className="mt-2 text-sm leading-6 text-gray-600">
              {TABLE_SESSION_EXPIRED_MESSAGE}
            </p>
            {error && <p className="mt-3 text-sm text-red-600" role="alert">{error}</p>}
            {scanning ? (
              <TableQrScanner
                onDetected={onQrDetected}
                onError={onQrScanError}
                onCancel={() => setScanning(false)}
              />
            ) : (
              <button
                type="button"
                onClick={() => {
                  setError('')
                  setScanning(true)
                }}
                disabled={reopening}
                className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3 font-semibold text-white shadow-soft transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                <QrCode className="h-5 w-5" />
                {reopening ? 'Reopening table…' : 'Scan QR code again'}
              </button>
            )}
            <Link href="/orders" className="mt-4 inline-block text-sm font-medium text-primary underline underline-offset-4">
              View existing orders
            </Link>
          </section>
        </div>
      )}
    </>
  )
}
