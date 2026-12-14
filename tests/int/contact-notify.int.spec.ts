// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const payloadMock = vi.hoisted(() => ({
  create: vi.fn(),
  findGlobal: vi.fn(),
  sendEmail: vi.fn(),
}))

vi.mock('@/lib/payload', () => ({ getClient: vi.fn(async () => payloadMock) }))

import { POST } from '@/app/forms/contact/route'

function post(body: Record<string, unknown>) {
  return POST(
    new Request('http://localhost:3000/forms/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
}

const valid = {
  name: 'Recruiter',
  email: 'recruiter@example.com',
  message: 'Loved the portfolio, are you open to roles?',
}

beforeEach(() => {
  payloadMock.create.mockReset().mockResolvedValue({ id: 1 })
  payloadMock.findGlobal.mockReset().mockResolvedValue({ email: 'owner@example.com' })
  payloadMock.sendEmail.mockReset().mockResolvedValue({ id: 'email-1' })
  vi.stubEnv('RESEND_API_KEY', 're_test_key')
  vi.stubEnv('CONTACT_NOTIFY_EMAIL', 'owner@example.com')
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('POST /forms/contact', () => {
  it('stores the message and emails the owner through Resend', async () => {
    const response = await post(valid)

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true })
    expect(payloadMock.create).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'contact-submissions',
        data: { name: valid.name, email: valid.email, message: valid.message },
      }),
    )
    expect(payloadMock.sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'owner@example.com',
        replyTo: 'recruiter@example.com',
        subject: 'New portfolio message from Recruiter',
      }),
    )
    expect(payloadMock.sendEmail.mock.calls[0][0].text).toContain(valid.message)
  })

  it('skips Resend when no API key is configured', async () => {
    vi.stubEnv('RESEND_API_KEY', '')

    const response = await post(valid)

    expect(response.status).toBe(200)
    expect(payloadMock.create).toHaveBeenCalled()
    expect(payloadMock.sendEmail).not.toHaveBeenCalled()
  })

  it('still returns ok when the email notification fails', async () => {
    payloadMock.sendEmail.mockRejectedValue(new Error('Resend 403'))
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const response = await post(valid)

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true })
    expect(spy).toHaveBeenCalled()
    spy.mockRestore()
  })

  it('drops honeypot submissions without storing or emailing', async () => {
    const response = await post({ ...valid, company: 'Spam Co' })

    expect(response.status).toBe(200)
    expect(payloadMock.create).not.toHaveBeenCalled()
    expect(payloadMock.sendEmail).not.toHaveBeenCalled()
  })

  it('falls back to the site-settings email when CONTACT_NOTIFY_EMAIL is empty', async () => {
    vi.stubEnv('CONTACT_NOTIFY_EMAIL', '')

    await post(valid)

    expect(payloadMock.findGlobal).toHaveBeenCalledWith({ slug: 'site-settings' })
    expect(payloadMock.sendEmail.mock.calls[0][0].to).toBe('owner@example.com')
  })

  it('rejects invalid input before touching the database', async () => {
    const response = await post({ name: 'A', email: 'not-an-email', message: 'short' })

    expect(response.status).toBe(400)
    expect(payloadMock.create).not.toHaveBeenCalled()
  })
})
