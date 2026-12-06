'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/client-api'

export default function LoginForm() {
  const router = useRouter()
  const params = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await api('/api/admin/auth/login', 'POST', { email, password })
      // Only allow redirects back into /admin (prevents open-redirect abuse).
      const cb = params.get('callbackUrl')
      router.replace(cb && cb.startsWith('/admin') && !cb.startsWith('//') ? cb : '/admin')
      router.refresh()
    } catch (err) {
      setError((err as Error).message)
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Input label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      <Input label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      <Button type="submit" loading={loading} className="w-full">Sign in</Button>
      <div className="text-right">
        <Link href="/admin/forgot-password" className="text-sm font-medium text-primary hover:text-primary-hover">
          Forgot password?
        </Link>
      </div>
    </form>
  )
}
