'use client'

import * as React from 'react'

export type ToastData = { id: number; title?: string; description?: string; variant?: 'default' | 'error' }

let nextId = 1
let toasts: ToastData[] = []
const listeners = new Set<(t: ToastData[]) => void>()
const emit = () => listeners.forEach((l) => l(toasts))

export function dismissToast(id: number) {
  toasts = toasts.filter((t) => t.id !== id)
  emit()
}

/** Call from anywhere in client code: toast({ title: 'Saved' }) */
export function toast(data: Omit<ToastData, 'id'>) {
  const id = nextId++
  toasts = [...toasts, { ...data, id }].slice(-4)
  emit()
  setTimeout(() => dismissToast(id), 3500)
  return id
}

export function useToasts() {
  const [state, setState] = React.useState<ToastData[]>(toasts)
  React.useEffect(() => {
    listeners.add(setState)
    return () => {
      listeners.delete(setState)
    }
  }, [])
  return state
}
