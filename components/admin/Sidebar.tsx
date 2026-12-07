'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, ShoppingCart, Utensils, LayoutGrid, Building, QrCode, Users,
  Headset, CreditCard, BarChart3, Settings, Shield, LogOut, ChevronRight, X,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV = [
  { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { name: 'Orders', href: '/admin/orders', icon: ShoppingCart, notification: 'orders' as const },
  { name: 'Menu', href: '/admin/menu', icon: Utensils },
  { name: 'Categories', href: '/admin/categories', icon: LayoutGrid },
  { name: 'Tables', href: '/admin/tables', icon: Building },
  { name: 'QR Codes', href: '/admin/qr-codes', icon: QrCode },
  { name: 'Customers', href: '/admin/customers', icon: Users },
  { name: 'Waiter Requests', href: '/admin/waiter-requests', icon: Headset, notification: 'waiterRequests' as const },
  { name: 'Payments', href: '/admin/payments', icon: CreditCard },
  { name: 'Reports', href: '/admin/reports', icon: BarChart3 },
  { name: 'Settings', href: '/admin/settings', icon: Settings },
  { name: 'Profile', href: '/admin/profile', icon: Shield },
]

interface Props {
  restaurantName: string
  open: boolean
  onClose: () => void
  onLogout: () => void
  orderNotifications: number
  waiterRequestNotifications: number
}

export default function Sidebar({
  restaurantName,
  open,
  onClose,
  onLogout,
  orderNotifications,
  waiterRequestNotifications,
}: Props) {
  const pathname = usePathname()
  const isActive = (href: string) => (href === '/admin' ? pathname === href : pathname.startsWith(href))

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={onClose} aria-hidden />}
      <aside
        className={cn(
          'fixed left-0 top-0 h-screen w-64 bg-white text-ink z-40 flex flex-col border-r border-border shadow-soft transition-transform duration-200',
          open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shrink-0"><Utensils className="w-5 h-5 text-white" /></div>
            <div className="min-w-0">
              <span className="block font-bold text-base tracking-tight">Nexora Dine</span>
              <span className="block truncate text-xs text-gray-500">{restaurantName}</span>
            </div>
          </div>
          <button onClick={onClose} className="lg:hidden p-1 text-gray-500" aria-label="Close menu"><X className="w-5 h-5" /></button>
        </div>

        <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
          {NAV.map(({ name, href, icon: Icon, notification }) => {
            const active = isActive(href)
            const notificationCount =
              notification === 'orders'
                ? orderNotifications
                : notification === 'waiterRequests'
                  ? waiterRequestNotifications
                  : 0
            return (
              <Link key={href} href={href} onClick={onClose}
                className={cn('flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors text-sm font-medium',
                  active ? 'bg-soft-indigo text-primary' : 'text-gray-600 hover:bg-gray-50 hover:text-ink')}>
                <Icon className={cn('w-5 h-5 shrink-0', active ? 'text-primary' : 'text-gray-400')} />
                {name}
                {(notificationCount > 0 || active) && (
                  <span className="ml-auto flex items-center gap-2">
                    {notificationCount > 0 && (
                      <span className="min-w-5 h-5 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold leading-none flex items-center justify-center">
                        {notificationCount}
                      </span>
                    )}
                    {active && <ChevronRight className="w-3.5 h-3.5" />}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        <div className="p-4 border-t border-border">
          <button onClick={onLogout} className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-ink transition-colors">
            <LogOut className="w-4 h-4 shrink-0" /> Logout
          </button>
        </div>
      </aside>
    </>
  )
}
