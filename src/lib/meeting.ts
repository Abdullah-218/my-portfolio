type GoogleMeetInvite = {
  email: string
  name?: string | null
  durationMinutes?: number
}

/**
 * Builds a prefilled Google Calendar invite that puts the owner on the guest
 * list, so accepting it creates a Google Meet link on both sides. Used as the
 * zero-config fallback when no booking link is set in the admin.
 */
export function googleMeetInviteUrl({ email, name, durationMinutes = 30 }: GoogleMeetInvite) {
  const owner = name ? name.replace(/\.dev$/i, '') : 'me'

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${durationMinutes}-min call with ${owner}`,
    details: [
      `Pick a slot that works for you, then send the invite.`,
      `Google Calendar adds Google Meet conferencing by default for events with guests, so the video link reaches both of us.`,
    ].join(' '),
    location: 'Google Meet',
    add: email,
  })

  return `https://calendar.google.com/calendar/render?${params.toString()}`
}
