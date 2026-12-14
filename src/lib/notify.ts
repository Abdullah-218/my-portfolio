import type { Payload } from 'payload'

type NewMessage = { name: string; email: string; message: string }

/**
 * Emails a copy of a contact-form submission to the site owner through the
 * Resend adapter. Only runs when RESEND_API_KEY is set. The CMS row is saved
 * first and any mail failure is swallowed here, so a Resend hiccup can never
 * break the visitor's submit.
 */
export async function notifyNewContactMessage(
  payload: Payload,
  form: NewMessage,
): Promise<boolean> {
  if (!process.env.RESEND_API_KEY) return false

  try {
    // Without a verified domain Resend only delivers to the address the account
    // was created with — CONTACT_NOTIFY_EMAIL must be that Gmail.
    let recipient = process.env.CONTACT_NOTIFY_EMAIL?.trim() || ''
    if (!recipient) {
      const settings = await payload.findGlobal({ slug: 'site-settings' })
      recipient = settings.email?.trim() || ''
    }
    if (!recipient) return false

    const result = await payload.sendEmail({
      to: recipient,
      replyTo: form.email,
      subject: `New portfolio message from ${form.name}`,
      text: [
        'New message from the portfolio contact form',
        '',
        `Name:  ${form.name}`,
        `Email: ${form.email}`,
        '',
        form.message,
      ].join('\n'),
    })

    return Boolean(result)
  } catch (error) {
    console.error('[contact] Resend notification failed:', error)
    return false
  }
}
