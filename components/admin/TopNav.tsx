'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronDown, Menu, Volume2, VolumeX } from 'lucide-react'

interface Props {
  onMenu: () => void
  admin: { name: string; email: string; role: string }
  soundEnabled: boolean
  onToggleSound: () => void
}

export default function TopNav({ onMenu, admin, soundEnabled, onToggleSound }: Props) {
  const [open, setOpen] = useState(false)
  const initials = admin.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-6 py-3 border-b border-gray-100 bg-white/90 backdrop-blur-md">
      <button onClick={onMenu} className="lg:hidden p-2 -ml-2 rounded-xl text-ink hover:bg-gray-100" aria-label="Open menu"><Menu className="w-5 h-5" /></button>
      <div className="hidden lg:block text-sm text-gray-500">Restaurant dashboard</div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Mute notification sound' : 'Enable notification sound'}
          aria-pressed={soundEnabled}
          title={soundEnabled ? 'Mute notification sound' : 'Enable notification sound'}
          className="p-2 rounded-xl text-ink hover:bg-gray-100"
        >
          {soundEnabled ? <Volume2 className="w-5 h-5 text-primary" /> : <VolumeX className="w-5 h-5 text-gray-500" />}
        </button>
        <div className="relative">
          <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 px-2 py-1.5 rounded-xl text-ink hover:bg-gray-100">
            <span className="w-8 h-8 rounded-full bg-brand-purple text-white text-xs font-semibold flex items-center justify-center">{initials}</span>
            <span className="text-sm font-medium hidden sm:block">{admin.name}</span>
            <ChevronDown className="w-4 h-4" />
          </button>
          {open && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl border border-gray-200 bg-white shadow-premium py-2 z-20" onMouseLeave={() => setOpen(false)}>
              <div className="px-4 py-2 text-xs text-gray-500 border-b border-gray-100">
                <p className="truncate">{admin.email}</p>
                <p className="capitalize">{admin.role}</p>
              </div>
              <Link href="/admin/profile" onClick={() => setOpen(false)} className="block px-4 py-2 text-sm text-ink hover:bg-gray-50">Profile</Link>
              <Link href="/admin/settings" onClick={() => setOpen(false)} className="block px-4 py-2 text-sm text-ink hover:bg-gray-50">Settings</Link>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
