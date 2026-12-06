'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Sidebar from './Sidebar'
import TopNav from './TopNav'

interface Props {
  restaurantName: string
  admin: { name: string; email: string; role: string }
  children: React.ReactNode
}

export default function AdminShell({ restaurantName, admin, children }: Props) {
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)

  const logout = async () => {
    await fetch('/api/admin/auth/logout', { method: 'POST' })
    router.replace('/admin/login')
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-page">
      <Sidebar restaurantName={restaurantName} open={menuOpen} onClose={() => setMenuOpen(false)} onLogout={logout} />
      <div className="lg:pl-64">
        <TopNav admin={admin} onMenu={() => setMenuOpen(true)} />
        <main className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">{children}</main>
      </div>
    </div>
  )
}
