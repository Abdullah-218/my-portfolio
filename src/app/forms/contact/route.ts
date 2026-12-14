import { NextResponse } from 'next/server'

import { notifyNewContactMessage } from '@/lib/notify'
import { getClient } from '@/lib/payload'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!body) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })

  // Honeypot: bots fill hidden fields.
  if (typeof body.company === 'string' && body.company.trim().length > 0) {
    return NextResponse.json({ ok: true })
  }

  const name = String(body.name ?? '').trim()
  const email = String(body.email ?? '').trim()
  const message = String(body.message ?? '').trim()

  if (name.length < 2 || name.length > 120) {
    return NextResponse.json({ error: 'Please enter your name.' }, { status: 400 })
  }
  if (!EMAIL.test(email)) {
    return NextResponse.json({ error: 'Please enter a valid email.' }, { status: 400 })
  }
  if (message.length < 10 || message.length > 4000) {
    return NextResponse.json({ error: 'Message must be 10-4000 characters.' }, { status: 400 })
  }

  const payload = await getClient()
  await payload.create({
    collection: 'contact-submissions',
    data: { name, email, message },
    overrideAccess: true,
  })

  await notifyNewContactMessage(payload, { name, email, message })

  return NextResponse.json({ ok: true })
}
