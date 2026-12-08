'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { ChefHat, ChevronLeft, ClipboardList, Home, ShoppingCart, UtensilsCrossed } from 'lucide-react'
import { useCart } from './CartProvider'
import { cn } from '@/lib/utils'
import WaiterButton from './WaiterButton'
import TableSessionMonitor from './TableSessionMonitor'
import { CustomerLocationNotice } from './CustomerLocationProvider'

const TABS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/menu', label: 'Menu', icon: UtensilsCrossed },
  { href: '/cart', label: 'Cart', icon: ShoppingCart },
  { href: '/orders', label: 'Orders', icon: ClipboardList },
] as const

/** Phone-sized app frame with a light header and bottom tab bar, centered on desktop. */
export default function CustomerShell({ name, children }: { name: string; children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { itemCount, tableNumber, ready } = useCart()
  const isHome = pathname === '/'
  const count = ready ? itemCount : 0
  const showLocationNotice =
    pathname === '/' ||
    pathname === '/menu' ||
    pathname.startsWith('/menu/') ||
    pathname.startsWith('/table/') ||
    pathname === '/cart' ||
    pathname === '/checkout'

  const isActive = (href: string) => (href === '/' ? isHome : pathname.startsWith(href))

  return (
    <div className="customer-theme min-h-screen bg-page text-ink">
      <div className="relative mx-auto min-h-screen w-full max-w-md bg-white shadow-premium">
        <header className="sticky top-0 z-30 border-b border-border bg-white/95 px-4 pb-3 pt-3 text-ink shadow-sm backdrop-blur-xl">
          <div className="flex items-center gap-2.5">
            {!isHome && (
              <button onClick={() => router.back()} aria-label="Go back" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-soft-indigo text-primary transition hover:scale-[1.03] active:scale-95">
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <Link href="/" className="flex min-w-0 flex-1 items-center gap-2.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#792d40] to-[#c58a4d] text-white shadow-md shadow-[#792d40]/20 ring-1 ring-white/70">
                <ChefHat className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-[9px] font-semibold uppercase tracking-[0.2em] text-accent">Welcome to</span>
                <span className="block truncate font-serif text-base font-bold leading-tight tracking-wide text-ink">{name}</span>
              </span>
            </Link>

            <div className="flex shrink-0 items-center gap-2">
              {ready && tableNumber && (
                <span className="flex h-10 items-center gap-1 rounded-xl border border-border bg-page px-2.5 text-xs font-semibold text-ink">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-accent">Table</span>
                  <b className="text-sm">{tableNumber.padStart(2, '0')}</b>
                </span>
              )}
              <Link href="/cart" aria-label={`Cart${count > 0 ? `, ${count} items` : ''}`} className="relative flex h-10 items-center gap-1.5 rounded-xl bg-primary px-3 text-white shadow-sm transition hover:bg-primary-hover active:scale-95">
                <ShoppingCart className="h-[18px] w-[18px]" />
                <span className="text-xs font-semibold">Cart</span>
                {count > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-amber-300 px-1 text-[10px] font-bold text-[#4b1d2a] ring-2 ring-white">{count}</span>}
              </Link>
            </div>
          </div>
        </header>

        <TableSessionMonitor />
        {showLocationNotice && <CustomerLocationNotice />}
        <main className="px-4 pb-28 pt-5">{children}</main>

        <WaiterButton />

        <nav
          aria-label="Primary navigation"
          className="fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto flex w-[calc(100%-1rem)] max-w-md items-center gap-1 rounded-[1.35rem] border border-white/80 bg-white/95 p-1.5 shadow-[0_12px_36px_rgba(61,35,29,0.16)] ring-1 ring-amber-950/5 backdrop-blur-xl"
        >
          {TABS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href)
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'group relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[10px] font-semibold tracking-wide transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100',
                  active
                    ? 'bg-primary text-white shadow-[0_6px_14px_rgba(121,45,64,0.28)]'
                    : 'text-slate-500 hover:bg-soft-indigo/70 hover:text-primary'
                )}
              >
                <Icon
                  aria-hidden="true"
                  className="h-5 w-5 transition-transform duration-200 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:transform-none"
                />
                {label}
                {href === '/cart' && count > 0 && <span className="absolute right-[26%] top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{count}</span>}
              </Link>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
