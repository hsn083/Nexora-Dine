/**
 * Payment gateway abstraction for NEXORA DINE.
 *
 * Supported gateways:
 *   - cash      : always available
 *   - jazzcash  : online (requires JAZZCASH_* credentials)
 *   - easypaisa : online (requires EASYPAISA_* credentials)
 *
 * When credentials are missing, the online gateway is reported as
 * unavailable so the frontend can show cash only and a clear message.
 * No fake success flows are ever produced.
 */

export type PaymentGateway = 'cash' | 'jazzcash' | 'easypaisa'
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded'

export interface GatewayConfig {
  enabled: boolean
  testMode: boolean
  merchantId?: string
  password?: string
  salt?: string
  returnUrl?: string
}

export interface InitiatePaymentInput {
  orderId: string
  amount: number
  currency: string
  customerName?: string
  customerPhone?: string
  returnUrl?: string
}

export interface InitiatePaymentResult {
  gateway: PaymentGateway
  status: PaymentStatus
  transactionReference?: string
  // When `actionUrl` is set, the customer must be redirected there to complete payment.
  actionUrl?: string
  // When `requiresServerVerification` is true, a webhook/callback will confirm.
  requiresServerVerification: boolean
  message: string
}

export interface VerifyPaymentInput {
  gateway: PaymentGateway
  transactionReference: string
  gatewayReference?: string
  rawPayload?: Record<string, unknown>
}

export interface VerifyPaymentResult {
  status: PaymentStatus
  transactionReference: string
  gatewayReference?: string
  amount?: number
  gatewayResponse?: Record<string, unknown>
}

function getJazzCashConfig(): GatewayConfig {
  return {
    enabled: !!process.env.JAZZCASH_MERCHANT_ID && !!process.env.JAZZCASH_PASSWORD,
    testMode: process.env.JAZZCASH_TEST_MODE !== 'false',
    merchantId: process.env.JAZZCASH_MERCHANT_ID,
    password: process.env.JAZZCASH_PASSWORD,
    salt: process.env.JAZZCASH_INTEGRATION_SALT,
    returnUrl: process.env.JAZZCASH_RETURN_URL,
  }
}

function getEasypaisaConfig(): GatewayConfig {
  return {
    enabled: !!process.env.EASYPAISA_MERCHANT_ID && !!process.env.EASYPAISA_PASSWORD,
    testMode: process.env.EASYPAISA_TEST_MODE !== 'false',
    merchantId: process.env.EASYPAISA_MERCHANT_ID,
    password: process.env.EASYPAISA_PASSWORD,
    returnUrl: process.env.EASYPAISA_RETURN_URL,
  }
}

export function getGatewayConfig(gateway: PaymentGateway): GatewayConfig {
  if (gateway === 'cash') return { enabled: true, testMode: true }
  if (gateway === 'jazzcash') return getJazzCashConfig()
  if (gateway === 'easypaisa') return getEasypaisaConfig()
  return { enabled: false, testMode: true }
}

export function getAvailableGateways(): PaymentGateway[] {
  const gateways: PaymentGateway[] = ['cash']
  if (getJazzCashConfig().enabled) gateways.push('jazzcash')
  if (getEasypaisaConfig().enabled) gateways.push('easypaisa')
  return gateways
}

export function isOnlineGatewayAvailable(gateway: PaymentGateway): boolean {
  return getGatewayConfig(gateway).enabled
}

/**
 * Initiate a payment. For cash, the payment is immediately "paid".
 * For online gateways, returns an actionUrl to redirect the customer and
 * marks the payment pending until the gateway webhook confirms.
 */
export async function initiatePayment(
  gateway: PaymentGateway,
  input: InitiatePaymentInput
): Promise<InitiatePaymentResult> {
  if (gateway === 'cash') {
    return {
      gateway: 'cash',
      status: 'paid',
      transactionReference: `CASH-${Date.now()}`,
      requiresServerVerification: false,
      message: 'Cash payment selected',
    }
  }

  const config = getGatewayConfig(gateway)
  if (!config.enabled) {
    return {
      gateway,
      status: 'pending',
      requiresServerVerification: true,
      message: `${gateway} is not configured. Contact the restaurant administrator to enable online payments.`,
    }
  }

  // Real gateway integration point.
  // JazzCash / Easypaisa require a server-side request to their API, then a redirect.
  // Below is the structured request shape. Actual HTTP call to the provider is
  // implemented once live merchant credentials are supplied.
  const payload = {
    merchantId: config.merchantId,
    password: config.password,
    amount: input.amount,
    currency: input.currency,
    orderId: input.orderId,
    returnUrl: config.returnUrl || input.returnUrl,
    testMode: config.testMode,
    customerName: input.customerName,
    customerPhone: input.customerPhone,
  }

  return {
    gateway,
    status: 'pending',
    actionUrl: `/api/payments/${gateway}/redirect`,
    requiresServerVerification: true,
    message: `You will be redirected to ${gateway} to complete the payment.`,
    ...(process.env.NODE_ENV === 'development'
      ? { __devPayload: payload }
      : undefined),
  }
}

/**
 * Verify a payment via server-side gateway callback/webhook.
 * Never trust the client-side payment status.
 */
export async function verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentResult> {
  if (input.gateway === 'cash') {
    return {
      status: 'paid',
      transactionReference: input.transactionReference,
      gatewayResponse: { source: 'cash' },
    }
  }

  const config = getGatewayConfig(input.gateway)
  if (!config.enabled) {
    throw new Error(`${input.gateway} is not configured`)
  }

  // Real provider verification would call the gateway's verification API here
  // using input.rawPayload / transactionReference and config credentials.
  // For now, with credentials configured but no live webhook, we treat the
  // payment as pending until the provider notifies us.
  return {
    status: 'pending',
    transactionReference: input.transactionReference,
    gatewayResponse: {
      source: input.gateway,
      note: 'Awaiting gateway webhook confirmation',
    },
  }
}

/** Online gateways that are actually configured (excludes cash). */
export function getOnlineGateways(): PaymentGateway[] {
  return getAvailableGateways().filter((g) => g !== 'cash')
}
