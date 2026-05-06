// middleware.ts  — Route protection based on role & approval status

import { auth } from '@/lib/auth'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export default auth((req) => {
  const { pathname } = req.nextUrl
  const session = req.auth

  // ─── Public routes ──────────────────────────────────────────────────────────
  const publicRoutes = ['/', '/login', '/register', '/api/auth']
  if (publicRoutes.some((r) => pathname.startsWith(r))) {
    // Redirect logged-in users away from auth pages
    if (session && (pathname === '/login' || pathname === '/register')) {
      return NextResponse.redirect(new URL(getDashboard(session.user), req.url))
    }
    return NextResponse.next()
  }

  // ─── Protected: must be authenticated ──────────────────────────────────────
  if (!session?.user) {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  const user = session.user as any

  // ─── Role-based route guards ────────────────────────────────────────────────
  if (pathname.startsWith('/admin') && user.role !== 'ADMIN') {
    return NextResponse.redirect(new URL('/unauthorized', req.url))
  }
  if (pathname.startsWith('/student') && user.role !== 'STUDENT') {
    return NextResponse.redirect(new URL('/unauthorized', req.url))
  }
  if (pathname.startsWith('/alumni') && user.role !== 'ALUMNI') {
    return NextResponse.redirect(new URL('/unauthorized', req.url))
  }

  // ─── Unapproved users ───────────────────────────────────────────────────────
  if (user.role !== 'ADMIN' && user.approvalStatus !== 'APPROVED') {
    if (!pathname.startsWith('/pending-approval')) {
      return NextResponse.redirect(new URL('/pending-approval', req.url))
    }
  }

  return NextResponse.next()
})

function getDashboard(user: any) {
  switch (user?.role) {
    case 'ADMIN':   return '/admin/dashboard'
    case 'STUDENT': return '/student/dashboard'
    case 'ALUMNI':  return '/alumni/dashboard'
    default:        return '/login'
  }
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|public).*)'],
}
