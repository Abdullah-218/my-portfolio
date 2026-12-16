import type { Metadata } from 'next'

import Breadcrumb from '@/components/Breadcrumb'
import ContactSection from '@/components/ContactSection'
import PromptHeading from '@/components/PromptHeading'
import { getClient } from '@/lib/payload'

const PAGE_DESCRIPTION =
  "Have an interesting opportunity, a project idea, or just something worth discussing? I'm always open to meaningful conversations. No API key required."

export const metadata: Metadata = {
  title: 'Contact',
  description: PAGE_DESCRIPTION,
}

export default async function ContactPage() {
  const payload = await getClient()
  const settings = await payload.findGlobal({ slug: 'site-settings' })

  return (
    <>
      <Breadcrumb path="contact" />

      <div className="page-head page-head--with-aside">
        <div className="page-head__main">
          <PromptHeading>
            cat <span className="accent">~/contact</span>
          </PromptHeading>
          <p className="lede">{PAGE_DESCRIPTION}</p>
        </div>
        <p className="section__aside">
          ~/contact
          <br />
          <span className="ok">● replies in &lt; 24h</span>
        </p>
      </div>

      <ContactSection
        email={settings.email}
        location={settings.location}
        timezone={settings.timezone}
        availabilityLabel={settings.availabilityLabel}
        stack={settings.stack}
        githubUrl={settings.githubUrl}
        linkedinUrl={settings.linkedinUrl}
        calendlyUrl={settings.calendlyUrl}
        meetingLabel={settings.meetingLabel}
        ownerName={settings.name}
      />
    </>
  )
}
