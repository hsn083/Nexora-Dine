import { Suspense } from 'react'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Utensils } from 'lucide-react'
import LoginForm from '@/components/admin/LoginForm'
import { getCurrentAdmin } from '@/lib/auth'

export const metadata: Metadata = { title: 'Admin login' }

export default async function AdminLoginPage() {
  if (await getCurrentAdmin()) redirect('/admin')

  return (
    <main className="min-h-screen flex items-center justify-center bg-page p-4">
      <div className="w-full max-w-sm card p-7 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-primary flex items-center justify-center"><Utensils className="w-6 h-6 text-white" /></div>
          <h1 className="text-xl font-bold text-ink">Nexora Dine</h1>
          <p className="text-sm text-gray-500">Sign in to manage your restaurant</p>
        </div>
        <Suspense fallback={null}><LoginForm /></Suspense>
      </div>
    </main>
  )
}
