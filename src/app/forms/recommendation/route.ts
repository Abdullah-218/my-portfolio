import { NextResponse, type NextRequest } from 'next/server'

import { getClient } from '@/lib/payload'
import { AUTHOR_COOKIE, verifyAuthor } from '@/lib/recommendation-auth'

export async function POST(request: NextRequest) {
  const author = verifyAuthor(request.cookies.get(AUTHOR_COOKIE)?.value)

  if (!author) {
    return NextResponse.json({ error: 'Verify with GitHub or LinkedIn first.' }, { status: 401 })
  }

  const authorId = Number(author.authorId)
  if (!Number.isFinite(authorId)) {
    return NextResponse.json({ error: 'Invalid verification. Please verify again.' }, { status: 401 })
  }

  const body = (await request.json().catch(() => null)) as { comment?: unknown } | null
  const comment = String(body?.comment ?? '').trim()

  if (comment.length < 20 || comment.length > 1200) {
    return NextResponse.json(
      { error: 'Recommendation must be 20-1200 characters.' },
      { status: 400 },
    )
  }

  const payload = await getClient()

  const existing = await payload.find({
    collection: 'recommendations',
    where: { author: { equals: authorId } },
    limit: 1,
    overrideAccess: true,
  })

  if (existing.totalDocs > 0) {
    return NextResponse.json({ error: 'You already left a recommendation.' }, { status: 409 })
  }

  await payload.create({
    collection: 'recommendations',
    data: { author: authorId, comment, status: 'pending' },
    overrideAccess: true,
  })

  return NextResponse.json({ ok: true })
}
