import { NextResponse, type NextRequest } from 'next/server'

import { AUTHOR_COOKIE, STATE_COOKIE } from '@/lib/recommendation-auth'

/** Drops the verified-author session so someone can sign in with another account or provider. */
export async function GET(request: NextRequest) {
  const origin = new URL(request.url).origin
  const response = NextResponse.redirect(new URL('/recommendations', origin))
  response.cookies.set(AUTHOR_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 })
  response.cookies.set(STATE_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 })
  return response
}
