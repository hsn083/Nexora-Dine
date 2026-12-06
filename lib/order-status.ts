export const ORDER_STATUSES = ['new', 'accepted', 'preparing', 'ready', 'completed', 'rejected'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const STATUS_LABEL: Record<string, string> = {
  new: 'New', accepted: 'Accepted', preparing: 'Preparing', ready: 'Ready', completed: 'Completed', rejected: 'Rejected',
}

export const STATUS_VARIANT: Record<string, 'default' | 'success' | 'warning' | 'danger' | 'info'> = {
  new: 'warning', accepted: 'info', preparing: 'default', ready: 'success', completed: 'success', rejected: 'danger',
}

export const PAYMENT_VARIANT: Record<string, 'default' | 'success' | 'warning' | 'danger' | 'info'> = {
  pending: 'warning', paid: 'success', failed: 'danger', refunded: 'info',
}
