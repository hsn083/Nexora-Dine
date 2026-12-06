import QRCode from 'qrcode'

export interface QRCodeOptions {
  text: string
  size?: number
  color?: string
}

/**
 * Generate a QR code as a data URL (PNG).
 */
export async function generateQRCodeDataUrl(options: QRCodeOptions): Promise<string> {
  const { text, size = 300, color = '#0F172A' } = options
  return QRCode.toDataURL(text, {
    width: size,
    margin: 2,
    color: { dark: color, light: '#ffffff' },
  })
}

/**
 * Generate a QR code as an SVG string.
 */
export async function generateQRCodeSVG(text: string): Promise<string> {
  return QRCode.toString(text, { type: 'svg', margin: 2 })
}

/**
 * Build the customer-facing table URL from a table's public token.
 */
export function buildTableUrl(baseUrl: string, publicToken: string): string {
  return `${baseUrl.replace(/\/$/, '')}/table/${publicToken}`
}
