'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, KeyRound, LogOut, ShieldCheck } from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import { api } from '@/lib/client-api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

type PasswordField = 'currentPassword' | 'newPassword' | 'confirmPassword'

const FIELD_LABELS: Record<PasswordField, string> = {
  currentPassword: 'Current password',
  newPassword: 'New password',
  confirmPassword: 'Confirm new password',
}

export default function AccountSecurity({
  isActive,
  passwordChangedAt,
}: {
  isActive: boolean
  passwordChangedAt?: string
}) {
  const router = useRouter()
  const [passwords, setPasswords] = useState<Record<PasswordField, string>>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [visible, setVisible] = useState<Record<PasswordField, boolean>>({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  })
  const [updating, setUpdating] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const updateInFlight = useRef(false)

  const changePassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (updateInFlight.current) return
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast({ title: 'Passwords do not match', variant: 'error' })
      return
    }

    updateInFlight.current = true
    setUpdating(true)
    try {
      await api('/api/admin/auth/change-password', 'POST', passwords)
      toast({ title: 'Password updated', description: 'Sign in again with your new password.' })
      router.replace('/admin/login?passwordChanged=1')
      router.refresh()
    } catch (error) {
      toast({ title: 'Could not update password', description: (error as Error).message, variant: 'error' })
    } finally {
      updateInFlight.current = false
      setUpdating(false)
    }
  }

  const logout = async () => {
    setLoggingOut(true)
    try {
      await api('/api/admin/auth/logout', 'POST')
      router.replace('/admin/login')
      router.refresh()
    } catch (error) {
      toast({ title: 'Could not sign out', description: (error as Error).message, variant: 'error' })
      setLoggingOut(false)
    }
  }

  return (
    <Card className="max-w-2xl p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-soft-indigo text-primary">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-semibold text-ink">Account Security</h2>
          <p className="text-sm text-gray-500">Manage your admin sign-in and password.</p>
        </div>
      </div>

      <div className="grid gap-4 border-b border-border pb-5 sm:grid-cols-2">
        <div>
          <p className="text-xs font-medium text-gray-500">Account status</p>
          <div className="mt-1">
            <Badge variant={isActive ? 'success' : 'danger'}>{isActive ? 'Active' : 'Disabled'}</Badge>
          </div>
        </div>
        <div className="sm:col-span-2">
          <p className="text-xs font-medium text-gray-500">Last password change</p>
          <p className="mt-1 text-sm text-ink">{passwordChangedAt ?? 'Not recorded'}</p>
        </div>
      </div>

      <form onSubmit={changePassword} className="mt-5 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-primary" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-ink">Change Password</h3>
        </div>
        <p className="text-xs text-gray-500">Use at least 8 characters. Changing your password signs out all active sessions.</p>

        {(Object.keys(FIELD_LABELS) as PasswordField[]).map((field) => {
          const shown = visible[field]
          const isNewPassword = field !== 'currentPassword'
          return (
            <div key={field} className="relative">
              <Input
                label={FIELD_LABELS[field]}
                type={shown ? 'text' : 'password'}
                autoComplete={field === 'currentPassword' ? 'current-password' : 'new-password'}
                value={passwords[field]}
                onChange={(event) => setPasswords((current) => ({ ...current, [field]: event.target.value }))}
                minLength={isNewPassword ? 8 : undefined}
                maxLength={72}
                required
                disabled={updating}
                className="pr-12"
              />
              <button
                type="button"
                aria-label={`${shown ? 'Hide' : 'Show'} ${FIELD_LABELS[field].toLowerCase()}`}
                aria-pressed={shown}
                onClick={() => setVisible((current) => ({ ...current, [field]: !current[field] }))}
                className="absolute right-2 top-[30px] flex h-10 w-10 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-ink"
                disabled={updating}
              >
                {shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          )
        })}

        <Button type="submit" loading={updating} disabled={!isActive}>
          Update Password
        </Button>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <div>
          <p className="text-sm font-medium text-ink">Secure logout</p>
          <p className="text-xs text-gray-500">Clear this device&apos;s admin session.</p>
        </div>
        <Button type="button" variant="secondary" loading={loggingOut} onClick={logout}>
          <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
          Sign out
        </Button>
      </div>
    </Card>
  )
}
