import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

import { AUTHOR_COOKIE, verifyAuthor } from '@/lib/recommendation-auth'

export const dynamic = 'force-dynamic'

export async function GET() {
  const token = (await cookies()).get(AUTHOR_COOKIE)?.value
  const author = verifyAuthor(token)

  return NextResponse.json(
    { displayName: author?.displayName ?? null },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
