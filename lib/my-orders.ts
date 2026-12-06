/** Orders placed from THIS phone (the guest has no account) - kept in localStorage for the Orders tab. */
export type MyOrder = { id: string; token: string; orderNumber: string; at: number }
const KEY = 'nd_orders'

export function getMyOrders(): MyOrder[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

export function addMyOrder(order: MyOrder) {
  try {
    const next = [order, ...getMyOrders().filter((o) => o.id !== order.id)].slice(0, 15)
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {}
}
