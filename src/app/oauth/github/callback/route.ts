import { NextResponse, type NextRequest } from 'next/server'

import { getClient } from '@/lib/payload'
import { AUTHOR_COOKIE, STATE_COOKIE, authorCookieOptions, signAuthor } from '@/lib/recommendation-auth'

type GithubUser = {
  id: number
  login: string
  name: string | null
  avatar_url: string
  html_url: string
}

export async function GET(request: NextRequest) {
  const origin = new URL(request.url).origin
  const fail = (reason: string) =>
    NextResponse.redirect(new URL(`/recommendations?error=${reason}`, origin))

  const code = request.nextUrl.searchParams.get('code')
  const state = request.nextUrl.searchParams.get('state')
  const storedState = request.cookies.get(STATE_COOKIE)?.value

  if (!code || !state || !storedState || state !== storedState) return fail('oauth_state')

  const clientId = process.env.GITHUB_CLIENT_ID
  const clientSecret = process.env.GITHUB_CLIENT_SECRET
  if (!clientId || !clientSecret) return fail('oauth_not_configured')

  const redirectUri =
    process.env.GITHUB_CALLBACK_URL || `${process.env.NEXT_PUBLIC_SITE_URL || origin}/oauth/github/callback`

  const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, code, redirect_uri: redirectUri }),
  })

  const tokenBody = (await tokenResponse.json()) as { access_token?: string }
  if (!tokenBody.access_token) return fail('oauth_token')

  const userResponse = await fetch('https://api.github.com/user', {
    headers: {
      Authorization: `Bearer ${tokenBody.access_token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'abdullah-portfolio',
    },
  })

  if (!userResponse.ok) return fail('oauth_profile')
  const user = (await userResponse.json()) as GithubUser

  const payload = await getClient()
  const existing = await payload.find({
    collection: 'recommendation-authors',
    where: { provider: { equals: 'github' }, providerId: { equals: String(user.id) } },
    limit: 1,
    overrideAccess: true,
  })

  const data = {
    provider: 'github' as const,
    providerId: String(user.id),
    displayName: user.name || user.login,
    username: user.login,
    avatarUrl: user.avatar_url,
    profileUrl: user.html_url,
    verifiedAt: new Date().toISOString(),
  }

  const author = existing.docs[0]
    ? await payload.update({
        collection: 'recommendation-authors',
        id: existing.docs[0].id,
        data,
        overrideAccess: true,
      })
    : await payload.create({ collection: 'recommendation-authors', data, overrideAccess: true })

  const response = NextResponse.redirect(new URL('/recommendations?verified=1', origin))
  response.cookies.set(AUTHOR_COOKIE, signAuthor(String(author.id), data.displayName), authorCookieOptions)
  response.cookies.delete(STATE_COOKIE)
  return response
}
