import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, MailCheck } from 'lucide-react'
import VerifyEmailChange from '@/components/admin/VerifyEmailChange'

export const metadata: Metadata = { title: 'Verify email address' }

export default function VerifyEmailChangePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-page p-4">
      <section className="card w-full max-w-md space-y-6 p-6 sm:p-8">
        <div className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-soft-indigo text-primary">
            <MailCheck className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-xl font-bold text-ink">Verify email address</h1>
          <p className="mt-2 text-sm text-gray-500">Confirm ownership of your new Nexora Dine admin email.</p>
        </div>
        <VerifyEmailChange />
        <Link href="/admin/login" className="flex items-center justify-center gap-2 text-sm font-medium text-primary hover:text-primary-hover">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to sign in
        </Link>
      </section>
    </main>
  )
}
