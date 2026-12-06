'use client'

import { useToasts } from '@/hooks/use-toast'
import { Toast } from './toast'

/** Mounted once in the root layout; renders everything fired with toast(). */
export function Toaster() {
  const toasts = useToasts()
  return (
    <div className="fixed inset-x-0 top-3 z-[100] mx-auto flex w-full max-w-sm flex-col gap-2 px-3 pointer-events-none">
      {toasts.map((t) => (
        <Toast key={t.id} title={t.title} description={t.description} variant={t.variant} />
      ))}
    </div>
  )
}
