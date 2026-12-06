'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, Loader2, XCircle } from 'lucide-react'
import { api } from '@/lib/client-api'

type VerificationState =
  | { status: 'verifying' }
  | { status: 'success'; message: string }
  | { status: 'error'; message: string }

export default function VerifyEmailChange() {
  const [state, setState] = useState<VerificationState>({ status: 'verifying' })
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true

    const token = new URLSearchParams(window.location.hash.slice(1)).get('token')
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
    if (!token) {
      setState({ status: 'error', message: 'This verification link is missing or invalid.' })
      return
    }

    void api<{ message: string }>('/api/admin/auth/verify-email-change', 'POST', { token })
      .then((result) => setState({ status: 'success', message: result.message }))
      .catch((error: unknown) => {
        setState({
          status: 'error',
          message: error instanceof Error ? error.message : 'Could not verify this email address.',
        })
      })
  }, [])

  if (state.status === 'verifying') {
    return (
      <div className="flex items-center justify-center gap-2 text-sm text-gray-600" role="status">
        <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
        Verifying your email address…
      </div>
    )
  }

  const success = state.status === 'success'
  return (
    <div className="space-y-5 text-center">
      <div
        className={`rounded-xl border p-4 text-sm ${
          success ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-700'
        }`}
        role={success ? 'status' : 'alert'}
      >
        <span className="mb-2 flex justify-center">
          {success
            ? <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            : <XCircle className="h-6 w-6" aria-hidden="true" />}
        </span>
        {state.message}
      </div>
      <p className="text-sm text-gray-500">
        {success
          ? 'For your security, sign in again using your new email address.'
          : 'Verification links can only be used once and expire after 15 minutes.'}
      </p>
      <Link
        href="/admin/login"
        className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
      >
        {success ? 'Continue to sign in' : 'Return to sign in'}
      </Link>
    </div>
  )
}
