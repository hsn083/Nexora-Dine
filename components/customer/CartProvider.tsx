'use client'

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

export interface CartAddOn { name: string; price: number }
export interface CartVariation { name: string; price?: number; priceAdjustment?: number }

export interface CartItem {
  menuItemId: string
  name: string
  /** Unit price INCLUDING the chosen variation and add-ons (display only - the server re-prices everything). */
  price: number
  quantity: number
  imageUrl?: string
  variations?: CartVariation[]
  addOns?: CartAddOn[]
  specialInstructions?: string
}

interface CartContextType {
  items: CartItem[]
  tableNumber: string | null
  tableId: string | null
  /** false until the cart has been read from localStorage (avoids redirecting on a not-yet-loaded cart) */
  ready: boolean
  setTable: (tableId: string, tableNumber: string | number) => void
  clearTable: () => void
  addItem: (item: CartItem) => void
  updateQuantity: (index: number, quantity: number) => void
  removeItem: (index: number) => void
  /** Empties the cart but keeps the table, so the guest can order again. */
  clearCart: () => void
  subtotal: number
  itemCount: number
  isEmpty: boolean
}

interface CartActions {
  setTable: (tableId: string, tableNumber: string | number) => void
  clearTable: () => void
  addItem: (item: CartItem) => void
  updateQuantity: (index: number, quantity: number) => void
  removeItem: (index: number) => void
  clearCart: () => void
}

const STORAGE_KEY = 'nd_cart'
const CartContext = createContext<CartContextType | undefined>(undefined)
const CartActionsContext = createContext<CartActions | undefined>(undefined)

const sameLine = (a: CartItem, b: CartItem) =>
  a.menuItemId === b.menuItemId &&
  JSON.stringify(a.variations ?? []) === JSON.stringify(b.variations ?? []) &&
  JSON.stringify(a.addOns ?? []) === JSON.stringify(b.addOns ?? []) &&
  (a.specialInstructions ?? '') === (b.specialInstructions ?? '')

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [tableNumber, setTableNumber] = useState<string | null>(null)
  const [tableId, setTableId] = useState<string | null>(null)
  const [ready, setReady] = useState(false)

  // Load once. Children's effects (e.g. TableSetter) run first, so never overwrite a table they just set.
  useEffect(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
      if (parsed) {
        if (Array.isArray(parsed.items)) setItems((prev) => (prev.length ? prev : parsed.items))
        setTableNumber((prev) => prev ?? parsed.tableNumber ?? null)
        setTableId((prev) => prev ?? parsed.tableId ?? null)
      }
    } catch {}
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ items, tableNumber, tableId }))
    } catch {}
  }, [items, tableNumber, tableId, ready])

  const addItem = useCallback((item: CartItem) => {
    setItems((prev) => {
      const i = prev.findIndex((p) => sameLine(p, item))
      if (i >= 0) {
        const next = [...prev]
        next[i] = { ...next[i], quantity: next[i].quantity + item.quantity }
        return next
      }
      return [...prev, item]
    })
  }, [])

  const updateQuantity = useCallback((index: number, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) return prev.filter((_, i) => i !== index)
      return prev.map((it, i) => (i === index ? { ...it, quantity: Math.min(quantity, 50) } : it))
    })
  }, [])

  const removeItem = useCallback((index: number) => setItems((prev) => prev.filter((_, i) => i !== index)), [])
  const clearCart = useCallback(() => setItems([]), [])

  const setTable = useCallback((id: string, number: string | number) => {
    setTableId(id)
    setTableNumber(String(number))
  }, [])
  const clearTable = useCallback(() => {
    setTableId(null)
    setTableNumber(null)
  }, [])

  const value = useMemo<CartContextType>(() => {
    const subtotal = items.reduce((sum, it) => sum + it.price * it.quantity, 0)
    return {
      items, tableNumber, tableId, ready, setTable, clearTable, addItem, updateQuantity, removeItem, clearCart,
      subtotal,
      itemCount: items.reduce((n, it) => n + it.quantity, 0),
      isEmpty: items.length === 0,
    }
  }, [items, tableNumber, tableId, ready, setTable, clearTable, addItem, updateQuantity, removeItem, clearCart])

  const actions = useMemo<CartActions>(
    () => ({ setTable, clearTable, addItem, updateQuantity, removeItem, clearCart }),
    [setTable, clearTable, addItem, updateQuantity, removeItem, clearCart]
  )

  return (
    <CartActionsContext.Provider value={actions}>
      <CartContext.Provider value={value}>{children}</CartContext.Provider>
    </CartActionsContext.Provider>
  )
}

export const useCart = (): CartContextType => {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}

export const useCartActions = (): CartActions => {
  const ctx = useContext(CartActionsContext)
  if (!ctx) throw new Error('useCartActions must be used within CartProvider')
  return ctx
}
