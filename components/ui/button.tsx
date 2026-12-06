'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
}

const variants = {
  primary: 'bg-brand-purple text-white hover:bg-brand-purpleDark focus:ring-brand-purpleLight',
  secondary: 'bg-white text-ink border border-gray-200 hover:bg-gray-50 focus:ring-brand-purpleLight',
  ghost: 'bg-transparent text-ink hover:bg-gray-100 focus:ring-brand-purpleLight',
  danger: 'bg-red-50 text-red-700 border border-red-100 hover:bg-red-100 focus:ring-red-500',
}
const sizes = { sm: 'px-3 py-1.5 text-sm', md: 'px-6 py-3 text-base', lg: 'px-8 py-4 text-lg' }

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading = false, disabled, type = 'button', children, ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      disabled={loading || disabled}
      className={cn(
        'inline-flex items-center justify-center rounded-xl font-medium transition-all duration-200 disabled:opacity-60 disabled:pointer-events-none outline-none focus:ring-2 focus:ring-offset-2 touch-target',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading && (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      )}
      {children}
    </button>
  )
)
Button.displayName = 'Button'
