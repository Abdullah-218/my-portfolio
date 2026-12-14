import crypto from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'

import { STATE_COOKIE } from '@/lib/recommendation-auth'

export async function GET(request: NextRequest) {
  const origin = new URL(request.url).origin
  const clientId = process.env.LINKEDIN_CLIENT_ID

  if (!clientId) {
    return NextResponse.redirect(new URL('/recommendations?error=oauth_not_configured', origin))
  }

  const state = crypto.randomBytes(16).toString('hex')
  const redirectUri =
    process.env.LINKEDIN_CALLBACK_URL ||
    `${process.env.NEXT_PUBLIC_SITE_URL || origin}/oauth/linkedin/callback`

  const url = new URL('https://www.linkedin.com/oauth/v2/authorization')
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('client_id', clientId)
  url.searchParams.set('redirect_uri', redirectUri)
  url.searchParams.set('scope', 'openid profile email')
  url.searchParams.set('state', state)

  const response = NextResponse.redirect(url)
  response.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 600,
    secure: process.env.NODE_ENV === 'production',
  })
  return response
}
