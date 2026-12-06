'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { ChefHat, ChevronLeft, ClipboardList, Home, ShoppingCart, UtensilsCrossed } from 'lucide-react'
import { useCart } from './CartProvider'
import { cn } from '@/lib/utils'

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

  const isActive = (href: string) => (href === '/' ? isHome : pathname.startsWith(href))

  return (
    <div className="min-h-screen bg-page">
      <div className="relative mx-auto min-h-screen w-full max-w-md bg-white shadow-premium">
        <header className="sticky top-0 z-30 border-b border-border bg-white px-4 pb-3 pt-4 text-ink">
          <div className="flex items-center justify-between">
            {isHome ? (
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-soft-indigo"><ChefHat className="h-5 w-5 text-primary" /></span>
            ) : (
              <button onClick={() => router.back()} aria-label="Go back" className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-700 active:scale-95">
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <Link href="/" className="flex items-center gap-1.5 font-serif text-lg font-semibold tracking-wide">
              {!isHome && <ChefHat className="h-5 w-5 text-primary" />}
              <span className="max-w-[170px] truncate">{name}</span>
            </Link>

            <div className="flex items-center gap-2">
              {ready && tableNumber && (
                <span className="rounded-lg border border-border bg-page px-2 py-0.5 text-center text-[10px] leading-tight">
                  Table<br /><b className="text-sm">{tableNumber.padStart(2, '0')}</b>
                </span>
              )}
              <Link href="/cart" aria-label="Cart" className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-700 active:scale-95">
                <ShoppingCart className="h-5 w-5" />
                {count > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold">{count}</span>}
              </Link>
            </div>
          </div>
          {isHome && <p className="mt-1 text-center text-[11px] tracking-widest text-accent">— GOOD FOOD · GOOD MOOD —</p>}
        </header>

        <main className="px-4 pb-28 pt-5">{children}</main>

        <nav
          aria-label="Primary navigation"
          className="fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto flex w-[calc(100%-1rem)] max-w-md items-center gap-1 rounded-[1.35rem] border border-white/80 bg-white/95 p-1.5 shadow-[0_12px_36px_rgba(15,23,42,0.16)] ring-1 ring-slate-900/5 backdrop-blur-xl"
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
                    ? 'bg-primary text-white shadow-[0_6px_14px_rgba(37,99,235,0.24)]'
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
