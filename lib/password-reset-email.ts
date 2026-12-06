import 'server-only'

export type EmailConfiguration = {
  apiKey: string
  from: string
  appUrl: URL
}

export function getEmailConfiguration():
  | { configuration: EmailConfiguration; error?: never }
  | { configuration?: never; error: string } {
  const missing = ['RESEND_API_KEY', 'EMAIL_FROM', 'NEXT_PUBLIC_APP_URL']
    .filter((key) => !process.env[key]?.trim())

  if (missing.length) {
    return {
      error: `Email delivery is not configured. Set ${missing.join(', ')} in .env.local.`,
    }
  }

  let appUrl: URL
  try {
    appUrl = new URL(process.env.NEXT_PUBLIC_APP_URL!)
  } catch {
    return { error: 'Set NEXT_PUBLIC_APP_URL to the public base URL of this application.' }
  }

  if (appUrl.protocol !== 'https:' && process.env.NODE_ENV === 'production') {
    return { error: 'Email verification requires NEXT_PUBLIC_APP_URL to use HTTPS in production.' }
  }

  return {
    configuration: {
      apiKey: process.env.RESEND_API_KEY!,
      from: process.env.EMAIL_FROM!,
      appUrl,
    },
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]!)
}

async function sendEmail(
  to: string,
  subject: string,
  text: string,
  html: string,
  config: EmailConfiguration,
  purpose: string
): Promise<boolean> {
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: config.from, to: [to], subject, text, html }),
      signal: AbortSignal.timeout(10_000),
      cache: 'no-store',
    })

    if (!response.ok) {
      console.error(`${purpose} email delivery failed`, { status: response.status })
      return false
    }
    return true
  } catch {
    console.error(`${purpose} email delivery failed`)
    return false
  }
}

export async function sendPasswordResetEmail(to: string, token: string, config: EmailConfiguration): Promise<boolean> {
  const resetUrl = new URL('/admin/reset-password', config.appUrl)
  resetUrl.hash = `token=${token}`
  const safeUrl = escapeHtml(resetUrl.toString())

  return sendEmail(
    to,
    'Reset your Nexora Dine admin password',
    `Use this link within 15 minutes to reset your Nexora Dine admin password: ${resetUrl.toString()}\n\nIf you did not request this, you can ignore this email.`,
    `<p>Use this link within 15 minutes to reset your Nexora Dine admin password:</p><p><a href="${safeUrl}">Reset admin password</a></p><p>If you did not request this, you can ignore this email.</p>`,
    config,
    'Password reset'
  )
}

export async function sendEmailChangeVerificationEmail(
  to: string,
  token: string,
  config: EmailConfiguration
): Promise<boolean> {
  const verificationUrl = new URL('/admin/verify-email-change', config.appUrl)
  verificationUrl.hash = `token=${token}`
  const safeUrl = escapeHtml(verificationUrl.toString())

  return sendEmail(
    to,
    'Verify your Nexora Dine admin email address',
    `Verify this email address within 15 minutes: ${verificationUrl.toString()}\n\nIf you did not request this change, you can ignore this email.`,
    `<p>Verify this email address within 15 minutes:</p><p><a href="${safeUrl}">Verify email address</a></p><p>If you did not request this change, you can ignore this email.</p>`,
    config,
    'Email verification'
  )
}
