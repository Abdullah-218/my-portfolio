// @vitest-environment node
import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const payloadMock = vi.hoisted(() => ({
  find: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
}))

vi.mock('@/lib/payload', () => ({ getClient: vi.fn(async () => payloadMock) }))

import { GET } from '@/app/oauth/linkedin/callback/route'

beforeEach(() => {
  payloadMock.find.mockReset().mockResolvedValue({ docs: [] })
  payloadMock.create.mockReset().mockResolvedValue({ id: 7 })
  payloadMock.update.mockReset().mockResolvedValue({ id: 7 })
  vi.stubEnv('LINKEDIN_CLIENT_ID', 'cid')
  vi.stubEnv('LINKEDIN_CLIENT_SECRET', 'secret')
  vi.stubEnv('LINKEDIN_CALLBACK_URL', 'http://localhost:3000/oauth/linkedin/callback')
  vi.stubEnv('PAYLOAD_SECRET', 'test-secret')
  vi.unstubAllGlobals()
})

function callbackRequest() {
  return new NextRequest('http://localhost:3000/oauth/linkedin/callback?code=code123&state=state123', {
    headers: { cookie: 'gh_state=state123' },
  })
}

function idToken(claims: Record<string, unknown>) {
  const part = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')
  return `${part({ alg: 'RS256' })}.${part(claims)}.sig`
}

function mockLinkedin(token: Record<string, unknown>, userinfo: Record<string, unknown>) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('/oauth/v2/accessToken')) {
        return new Response(JSON.stringify(token), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      if (url.includes('/v2/userinfo')) {
        return new Response(JSON.stringify(userinfo), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      throw new Error(`unexpected fetch ${url}`)
    }),
  )
}

describe('GET /oauth/linkedin/callback', () => {
  it('stores the name and profile picture from userinfo on the author row', async () => {
    mockLinkedin(
      { access_token: 'token' },
      { sub: 'abc123', name: 'Ada Lovelace', picture: 'https://media.licdn.com/pic.jpg' },
    )

    const response = await GET(callbackRequest())

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('http://localhost:3000/recommendations?verified=1')
    const data = payloadMock.create.mock.calls[0][0].data
    expect(data).toMatchObject({
      provider: 'linkedin',
      providerId: 'abc123',
      displayName: 'Ada Lovelace',
      avatarUrl: 'https://media.licdn.com/pic.jpg',
    })
  })

  it('falls back to the id_token claims when userinfo omits the picture and name', async () => {
    mockLinkedin(
      {
        access_token: 'token',
        id_token: idToken({
          sub: 'abc123',
          name: 'Ada Lovelace',
          picture: 'https://media.licdn.com/from-id-token.jpg',
        }),
      },
      { sub: 'abc123' },
    )

    await GET(callbackRequest())

    const data = payloadMock.create.mock.calls[0][0].data
    expect(data.displayName).toBe('Ada Lovelace')
    expect(data.avatarUrl).toBe('https://media.licdn.com/from-id-token.jpg')
  })

  it('updates the existing row so a returning member keeps their picture', async () => {
    payloadMock.find.mockResolvedValue({ docs: [{ id: 21 }] })
    mockLinkedin(
      { access_token: 'token' },
      { sub: 'abc123', name: 'Ada Lovelace', picture: 'https://media.licdn.com/pic.jpg' },
    )

    await GET(callbackRequest())

    expect(payloadMock.create).not.toHaveBeenCalled()
    expect(payloadMock.update.mock.calls[0][0]).toMatchObject({
      id: 21,
      data: { avatarUrl: 'https://media.licdn.com/pic.jpg' },
    })
  })

  it('rejects a mismatched state without calling LinkedIn', async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)

    const response = await GET(
      new NextRequest('http://localhost:3000/oauth/linkedin/callback?code=c&state=other', {
        headers: { cookie: 'gh_state=state123' },
      }),
    )

    expect(response.headers.get('location')).toBe(
      'http://localhost:3000/recommendations?error=oauth_state',
    )
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
