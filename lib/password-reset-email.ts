import 'server-only'

export type EmailConfiguration = {
  apiKey: string
  from: string
  appUrl: URL
}

export type EmailDeliveryResult =
  | { sent: true }
  | { sent: false; error: string }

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
): Promise<EmailDeliveryResult> {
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
      const details = await response.json().catch(() => null) as { name?: string; statusCode?: number } | null
      console.error(`${purpose} email delivery failed`, {
        status: response.status,
        code: details?.name,
      })

      if (response.status === 401 || response.status === 403) {
        return {
          sent: false,
          error: 'Resend rejected the email. Check that RESEND_API_KEY is valid and EMAIL_FROM uses a domain verified in Resend. The onboarding@resend.dev sender can only send to your own Resend account email.',
        }
      }
      if (response.status === 422) {
        return {
          sent: false,
          error: 'Resend rejected the sender or recipient. Check that the recipient is valid and EMAIL_FROM uses a domain verified in Resend.',
        }
      }
      return { sent: false, error: 'Resend could not deliver the email. Please try again later.' }
    }
    return { sent: true }
  } catch (error) {
    console.error(`${purpose} email delivery failed`, {
      error: error instanceof Error ? error.name : 'Unknown error',
    })
    return { sent: false, error: 'Could not reach Resend to deliver the email. Please try again.' }
  }
}

export async function sendPasswordResetEmail(to: string, token: string, config: EmailConfiguration): Promise<boolean> {
  const resetUrl = new URL('/admin/reset-password', config.appUrl)
  resetUrl.hash = `token=${token}`
  const safeUrl = escapeHtml(resetUrl.toString())

  const result = await sendEmail(
    to,
    'Reset your Nexora Dine admin password',
    `Use this link within 15 minutes to reset your Nexora Dine admin password: ${resetUrl.toString()}\n\nIf you did not request this, you can ignore this email.`,
    `<p>Use this link within 15 minutes to reset your Nexora Dine admin password:</p><p><a href="${safeUrl}">Reset admin password</a></p><p>If you did not request this, you can ignore this email.</p>`,
    config,
    'Password reset'
  )
  return result.sent
}

export async function sendEmailChangeVerificationEmail(
  to: string,
  token: string,
  config: EmailConfiguration
): Promise<EmailDeliveryResult> {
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
