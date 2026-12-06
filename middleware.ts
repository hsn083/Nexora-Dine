import { NextResponse, type NextRequest } from 'next/server'
import { ADMIN_COOKIE, verifyAdminToken } from './lib/jwt'

/** Admin routes reachable WITHOUT a session. */
const PUBLIC_PATHS = [
  '/admin/login',
  '/admin/forgot-password',
  '/admin/reset-password',
  '/admin/verify-email-change',
  '/api/admin/auth/login',
  '/api/admin/auth/logout',
  '/api/admin/auth/forgot-password',
  '/api/admin/auth/reset-password',
  '/api/admin/auth/verify-email-change',
]

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isApi = pathname.startsWith('/api/')
  const token = request.cookies.get(ADMIN_COOKIE)?.value
  const session = token ? await verifyAdminToken(token) : null

  if (PUBLIC_PATHS.includes(pathname)) {
    return NextResponse.next()
  }

  if (!session) {
    if (isApi) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const loginUrl = new URL('/admin/login', request.url)
    loginUrl.searchParams.set('callbackUrl', pathname)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

// Note: API routes ALSO verify the cookie themselves (lib/api.ts) - middleware is only the first gate.
export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
}
