'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, KeyRound } from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import { api } from '@/lib/client-api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export default function ResetPasswordForm() {
  const router = useRouter()
  const [token, setToken] = useState('')
  const [tokenReady, setTokenReady] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [saving, setSaving] = useState(false)
  const inFlight = useRef(false)

  useEffect(() => {
    const resetToken = new URLSearchParams(window.location.hash.slice(1)).get('token')
    if (resetToken) {
      setToken(resetToken)
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
    }
    setTokenReady(true)
  }, [])

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (inFlight.current || !token) return
    if (newPassword !== confirmPassword) {
      toast({ title: 'Passwords do not match', variant: 'error' })
      return
    }

    inFlight.current = true
    setSaving(true)
    try {
      await api('/api/admin/auth/reset-password', 'POST', { token, newPassword, confirmPassword })
      toast({ title: 'Password reset', description: 'Sign in with your new password.' })
      setToken('')
      setNewPassword('')
      setConfirmPassword('')
      router.replace('/admin/login?passwordReset=1')
      router.refresh()
    } catch (error) {
      toast({ title: 'Could not reset password', description: (error as Error).message, variant: 'error' })
    } finally {
      inFlight.current = false
      setSaving(false)
    }
  }

  if (!tokenReady) return <p className="text-sm text-gray-500">Checking reset link…</p>
  if (!token) {
    return (
      <div className="space-y-4">
        <p className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700" role="alert">
          This reset link is invalid or has expired. Request a new link to continue.
        </p>
        <Button type="button" className="w-full" onClick={() => router.replace('/admin/forgot-password')}>Request a new link</Button>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-gray-600">
        <KeyRound className="h-4 w-4 text-primary" aria-hidden="true" />
        Choose a new password with at least 8 characters.
      </div>
      <div className="relative">
        <Input
          label="New password"
          type={showNew ? 'text' : 'password'}
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          disabled={saving}
          className="pr-12"
        />
        <button
          type="button"
          aria-label={`${showNew ? 'Hide' : 'Show'} new password`}
          aria-pressed={showNew}
          onClick={() => setShowNew((visible) => !visible)}
          className="absolute right-2 top-[30px] flex h-10 w-10 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-ink"
          disabled={saving}
        >
          {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      <div className="relative">
        <Input
          label="Confirm new password"
          type={showConfirm ? 'text' : 'password'}
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          disabled={saving}
          className="pr-12"
        />
        <button
          type="button"
          aria-label={`${showConfirm ? 'Hide' : 'Show'} password confirmation`}
          aria-pressed={showConfirm}
          onClick={() => setShowConfirm((visible) => !visible)}
          className="absolute right-2 top-[30px] flex h-10 w-10 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-ink"
          disabled={saving}
        >
          {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      <Button type="submit" loading={saving} className="w-full">Reset password</Button>
    </form>
  )
}
