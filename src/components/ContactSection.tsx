import { googleMeetInviteUrl } from '@/lib/meeting'

import ContactForm from './ContactForm'

type Props = {
  email: string
  location?: string | null
  timezone?: string | null
  availabilityLabel?: string | null
  stack?: string | null
  githubUrl?: string | null
  linkedinUrl?: string | null
  calendlyUrl?: string | null
  meetingLabel?: string | null
  ownerName?: string | null
}

function pathOf(url?: string | null): string {
  if (!url) return ''
  try {
    return new URL(url).pathname.replace(/^\/|\/$/g, '')
  } catch {
    return ''
  }
}

export default function ContactSection({
  email,
  location,
  timezone,
  availabilityLabel,
  stack,
  githubUrl,
  linkedinUrl,
  calendlyUrl,
  meetingLabel,
  ownerName,
}: Props) {
  const bookingUrl =
    calendlyUrl ||
    process.env.NEXT_PUBLIC_CALENDLY_URL ||
    googleMeetInviteUrl({ email, name: ownerName })
  const meetingText = meetingLabel || 'schedule a meeting'
  const where = [location, timezone].filter(Boolean).join(' · ')
  const github = pathOf(githubUrl)
  const linkedin = pathOf(linkedinUrl)

  const facts: {
    key: string
    value: string
    href?: string
  }[] = []

  if (where) facts.push({ key: 'location', value: where })
  if (availabilityLabel) facts.push({ key: 'status', value: availabilityLabel })
  if (stack) facts.push({ key: 'stack', value: stack })
  if (github) facts.push({ key: 'github', value: `@${github}`, href: githubUrl ?? undefined })
  if (linkedin) facts.push({ key: 'linkedin', value: linkedin, href: linkedinUrl ?? undefined })

  return (
    <div className="contact-grid">
      <div className="contact-side">
        <a className="contact-email" href={`mailto:${email}`}>
          {email} <span aria-hidden="true">→</span>
        </a>

        <dl className="contact-facts">
          {facts.map((fact) => (
            <div key={fact.key}>
              <dt className="key">{fact.key}</dt>
              <dd className="val">
                {fact.href ? (
                  <a href={fact.href} target="_blank" rel="noreferrer">
                    {fact.value}
                  </a>
                ) : (
                  fact.value
                )}
              </dd>
            </div>
          ))}
        </dl>

        {bookingUrl ? (
          <div className="contact-call">
            <span className="contact-call__label">prefer a call?</span>
            <a className="button button--ghost" href={bookingUrl} target="_blank" rel="noreferrer">
              $ {meetingText}
            </a>
          </div>
        ) : null}
      </div>

      <ContactForm />
    </div>
  )
}
