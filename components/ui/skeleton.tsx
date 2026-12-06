'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string
}

const Skeleton = React.forwardRef<HTMLDivElement, SkeletonProps>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'animate-pulse rounded-lg bg-gray-200 bg-[linear-gradient(to_right,#e5e7eb_0%,#f3f4f6_50%,#e5e7eb_100%)] bg-[length:200%_100%]',
        className
      )}
      {...props}
    />
  )
)
Skeleton.displayName = 'Skeleton'
export { Skeleton }
