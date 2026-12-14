import { NextResponse, type NextRequest } from 'next/server'

import { getClient } from '@/lib/payload'
import { AUTHOR_COOKIE, STATE_COOKIE, authorCookieOptions, signAuthor } from '@/lib/recommendation-auth'

type LinkedinClaims = {
  sub?: string
  name?: string
  given_name?: string
  picture?: string
  email?: string
}

type LinkedinUser = LinkedinClaims & { sub: string }

type LinkedinToken = { access_token?: string; id_token?: string }

/** Reads the JWT payload of the OIDC id_token. It comes straight from LinkedIn's token endpoint over TLS, so the signature does not need re-checking here. */
function idTokenClaims(idToken?: string): LinkedinClaims {
  const payload = idToken?.split('.')[1]
  if (!payload) return {}
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as LinkedinClaims
  } catch {
    return {}
  }
}

export async function GET(request: NextRequest) {
  const origin = new URL(request.url).origin
  const fail = (reason: string) =>
    NextResponse.redirect(new URL(`/recommendations?error=${reason}`, origin))

  const code = request.nextUrl.searchParams.get('code')
  const state = request.nextUrl.searchParams.get('state')
  const storedState = request.cookies.get(STATE_COOKIE)?.value

  if (!code || !state || !storedState || state !== storedState) return fail('oauth_state')

  const clientId = process.env.LINKEDIN_CLIENT_ID
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET
  if (!clientId || !clientSecret) return fail('oauth_not_configured')

  const redirectUri =
    process.env.LINKEDIN_CALLBACK_URL ||
    `${process.env.NEXT_PUBLIC_SITE_URL || origin}/oauth/linkedin/callback`

  const tokenResponse = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
    }),
  })

  const tokenBody = (await tokenResponse.json()) as LinkedinToken
  if (!tokenBody.access_token) return fail('oauth_token')

  const userResponse = await fetch('https://api.linkedin.com/v2/userinfo', {
    headers: {
      Authorization: `Bearer ${tokenBody.access_token}`,
      Accept: 'application/json',
    },
  })

  if (!userResponse.ok) return fail('oauth_profile')
  const user = (await userResponse.json()) as LinkedinUser

  // The userinfo and id_token carry the same claims; use whichever has the picture/name.
  const tokenClaims = idTokenClaims(tokenBody.id_token)
  const picture = user.picture || tokenClaims.picture || undefined
  const name = user.name || user.given_name || tokenClaims.name || tokenClaims.given_name
  if (process.env.NODE_ENV !== 'production') {
    console.log(
      '[oauth/linkedin] claims keys:',
      Object.keys(user).join(','),
      '| id_token keys:',
      Object.keys(tokenClaims).join(','),
    )
  }

  const payload = await getClient()
  const existing = await payload.find({
    collection: 'recommendation-authors',
    where: { provider: { equals: 'linkedin' }, providerId: { equals: user.sub } },
    limit: 1,
    overrideAccess: true,
  })

  const displayName = name || 'LinkedIn member'
  const data = {
    provider: 'linkedin' as const,
    providerId: user.sub,
    displayName,
    avatarUrl: picture,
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
  response.cookies.set(AUTHOR_COOKIE, signAuthor(String(author.id), displayName), authorCookieOptions)
  response.cookies.delete(STATE_COOKIE)
  return response
}
