import crypto from 'node:crypto'

export const AUTHOR_COOKIE = 'rec_author'
export const STATE_COOKIE = 'gh_state'

const ONE_DAY_SECONDS = 60 * 60 * 24

type AuthorPayload = {
  authorId: string
  displayName: string
  exp: number
}

function secret(): string {
  const value = process.env.PAYLOAD_SECRET
  if (!value) throw new Error('PAYLOAD_SECRET is required to sign author cookies')
  return value
}

export function signAuthor(authorId: string, displayName: string): string {
  const payload: AuthorPayload = {
    authorId,
    displayName,
    exp: Date.now() + ONE_DAY_SECONDS * 1000,
  }
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const signature = crypto.createHmac('sha256', secret()).update(encoded).digest('base64url')
  return `${encoded}.${signature}`
}

export function verifyAuthor(token: string | null | undefined): {
  authorId: string
  displayName: string
} | null {
  if (!token) return null
  const [encoded, signature] = token.split('.')
  if (!encoded || !signature) return null

  const expected = crypto.createHmac('sha256', secret()).update(encoded).digest('base64url')
  const a = Buffer.from(signature)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString()) as AuthorPayload
    if (!payload.authorId || payload.exp < Date.now()) return null
    return { authorId: payload.authorId, displayName: payload.displayName }
  } catch {
    return null
  }
}

export const authorCookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  path: '/',
  maxAge: ONE_DAY_SECONDS,
  secure: process.env.NODE_ENV === 'production',
}
