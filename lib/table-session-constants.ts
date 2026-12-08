export const TABLE_SESSION_DURATION_MS = 10 * 60 * 1000
export const TABLE_QR_TOKEN_STORAGE_PREFIX = 'nexora-table-qr-token'
export const TABLE_SESSION_EXPIRED_MESSAGE =
  'Your table session has expired. Please scan the table QR code again to continue.'

export function isTableSessionEnabled(enabled?: boolean | null) {
  return enabled !== false
}

export function getTableSessionDecision(
  expiresAt: Date | number | null,
  serverNow = Date.now(),
  reopen = false
): 'reuse' | 'expired' | 'reopen' {
  if (reopen) return 'reopen'
  if (expiresAt === null) return 'expired'
  const expiryTime = expiresAt instanceof Date ? expiresAt.getTime() : expiresAt
  return Number.isFinite(expiryTime) && expiryTime > serverNow ? 'reuse' : 'expired'
}
