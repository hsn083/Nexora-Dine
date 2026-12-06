'use client'

import { useRef, useState } from 'react'
import { toast } from '@/hooks/use-toast'
import { api } from '@/lib/client-api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [sending, setSending] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const inFlight = useRef(false)

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (inFlight.current) return
    inFlight.current = true
    setSending(true)
    setSubmitted(false)
    try {
      const result = await api<{ message: string }>('/api/admin/auth/forgot-password', 'POST', { email })
      setSubmitted(true)
      toast({ title: 'Request received', description: result.message })
    } catch (error) {
      toast({ title: 'Could not request reset', description: (error as Error).message, variant: 'error' })
    } finally {
      inFlight.current = false
      setSending(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Input
        label="Registered admin email"
        type="email"
        autoComplete="email"
        maxLength={254}
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        disabled={sending}
      />
      {submitted && (
        <p className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800" role="status">
          If an active admin account matches, check its inbox. The reset link expires in 15 minutes. If no email arrives, contact your system administrator.
        </p>
      )}
      <Button type="submit" loading={sending} className="w-full">Send reset link</Button>
    </form>
  )
}
