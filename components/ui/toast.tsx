import * as React from 'react'
import { CheckCircle2, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Toast({
  title, description, variant = 'default', className,
}: { title?: string; description?: string; variant?: 'default' | 'error'; className?: string }) {
  const Icon = variant === 'error' ? AlertCircle : CheckCircle2
  return (
    <div className={cn('flex items-start gap-3 w-full p-4 text-sm bg-white border border-border rounded-xl shadow-premium', className)} role="status">
      <Icon className={cn('h-5 w-5 shrink-0', variant === 'error' ? 'text-red-600' : 'text-brand-purple')} />
      <div className="space-y-0.5 flex-1">
        {title && <p className="font-semibold text-ink">{title}</p>}
        {description && <p className="text-gray-500">{description}</p>}
      </div>
    </div>
  )
}
