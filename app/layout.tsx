import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Toaster } from '@/components/ui/toaster'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: { default: 'Nexora Dine', template: '%s · Nexora Dine' },
  description: 'Premium QR Ordering & Restaurant Management',
  openGraph: {
    title: 'Nexora Dine',
    description: 'Scan, order, and pay at your table.',
    type: 'website',
  },
}

export const viewport: Viewport = {
  themeColor: '#F5F8FF',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.className}>
      <body className="min-h-screen">
        {children}
        <Toaster />
      </body>
    </html>
  )
}
