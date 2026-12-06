import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-6xl font-bold text-brand-purple">404</p>
      <h1 className="text-xl font-semibold text-ink">Page not found</h1>
      <Link href="/" className="btn-primary">Back to home</Link>
    </main>
  )
}
