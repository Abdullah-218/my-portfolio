import type { Metadata } from 'next'
import Link from 'next/link'

import AskTerminal from '@/components/AskTerminal'
import ContactSection from '@/components/ContactSection'
import ProjectCard from '@/components/ProjectCard'
import PromptHeading from '@/components/PromptHeading'
import RecommendationCard from '@/components/RecommendationCard'
import Tagline from '@/components/Tagline'
import { getClient } from '@/lib/payload'
import type { Project, Recommendation } from '@/payload-types'
import { resumeUrlOf } from '@/lib/resume'

export const revalidate = 60

// The page lives in the same route segment as the root layout, so the layout's
// `%s · name` template does not reach it — build the title here instead.
export async function generateMetadata(): Promise<Metadata> {
  const payload = await getClient()
  const settings = await payload.findGlobal({ slug: 'site-settings' })
  return { title: `Home · ${settings.name || 'Abdullah'}` }
}

const DEFAULT_ORDER = ['hero', 'featuredProjects', 'recommendations', 'contact']

const SUGGESTIONS = [
  'ls projects/',
  'ls skills/',
  'cd about',
  'cat ~/milestones',
  'ls ~/research',
  'cat ~/education',
  'tell me about your projects',
  'tell me about your work experience',
]

export default async function HomePage() {
  const payload = await getClient()
  const settings = await payload.findGlobal({ slug: 'site-settings' })
  const sections = await payload.findGlobal({ slug: 'sections' })

  const featuredCount = settings.featuredCount ?? 3
  const resumeUrl = resumeUrlOf(settings)

  const [featured, quotes] = await Promise.all([
    payload.find({
      collection: 'projects',
      where: { published: { equals: true }, featuredRank: { exists: true } },
      sort: 'featuredRank',
      limit: featuredCount,
      depth: 1,
    }),
    payload.find({
      collection: 'recommendations',
      where: { status: { equals: 'approved' } },
      sort: '-createdAt',
      limit: 3,
      depth: 2,
    }),
  ])

  const featuredDocs = featured.docs as Project[]

  const order = (sections.homepage ?? []).filter((item) => item.enabled).map((item) => item.key)
  const keys = order.length > 0 ? order : DEFAULT_ORDER

  const botName = (settings.name ?? 'bot').toLowerCase().split(' ')[0]
  const connectedTo =
    settings.handle?.replace(/^@/, '') ?? `${(settings.name ?? 'site').toLowerCase()}.dev`

  const hero = (
    <section className="hero" key="hero">
      <div>
        {settings.availabilityOpen ? (
          <span className="availability">
            <span className="dot" aria-hidden="true" />
            {settings.availabilityLabel || 'available'}
          </span>
        ) : null}

        <PromptHeading>
          hi, I&apos;m <span className="accent">{settings.name}</span>
        </PromptHeading>
        <p className="hero__headline">{settings.headline}</p>
        <Tagline
          className="hero__tagline"
          text={settings.tagline}
          highlights={settings.taglineHighlights?.map(({ phrase }) => phrase) ?? []}
        />

        <div className="hero__actions">
          <Link className="button" href="/contact">
            @ get in touch
          </Link>
          <Link className="button button--ghost" href="/projects">
            $ ls projects/
          </Link>
          {resumeUrl ? (
            <a className="button button--ghost" href={resumeUrl} target="_blank" rel="noreferrer">
              cat resume.pdf
            </a>
          ) : null}
        </div>
      </div>

      <AskTerminal botName={botName} connectedTo={connectedTo} suggestions={SUGGESTIONS} />
    </section>
  )

  function renderSection(key: string, num: string) {
    switch (key) {
      case 'featuredProjects':
        return (
          <section className="section" key={key} id="projects">
            <div className="section__head">
              <div>
                <p className="eyebrow">
                  <span className="num">{num}</span>featured work
                </p>
                <h2 className="section__title">Selected projects</h2>
              </div>
              <p className="section__aside">
                ~/projects/featured
                <br />
                <span className="faint">
                  {featuredDocs.length} of {featuredCount} shown
                </span>
              </p>
            </div>

            {featuredDocs.length > 0 ? (
              <div className="grid-3">
                {featuredDocs.map((project: Project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            ) : (
              <p className="empty">
                {'// no featured projects yet, set a featured rank in the admin.'}
              </p>
            )}

            <div className="section-bar">
              <span className="section-bar__cmd">
                <span className="faint">$ </span>ls -al /projects
                <span className="faint">{' // list all projects'}</span>
              </span>
              <Link className="button button--ghost" href="/projects">
                $ view all
              </Link>
            </div>
          </section>
        )

      case 'recommendations':
        return (
          <section className="section" key={key}>
            <div className="section__head">
              <div>
                <p className="eyebrow">
                  <span className="num">{num}</span>social proof
                </p>
                <h2 className="section__title">What people say</h2>
              </div>
              <p className="section__aside">~/recommendations</p>
            </div>

            {quotes.docs.length > 0 ? (
              <div className="grid-auto">
                {quotes.docs.map((item: Recommendation) => (
                  <RecommendationCard key={item.id} item={item} />
                ))}
              </div>
            ) : (
              <p className="empty">{'// no approved recommendations yet.'}</p>
            )}

            <div className="section-bar">
              <span className="section-bar__cmd">
                <span className="faint">$ </span>ls -al /recommendations
                <span className="faint">{' // see every reference'}</span>
              </span>
              <Link className="button button--ghost" href="/recommendations">
                $ view all
              </Link>
            </div>
          </section>
        )

      case 'contact':
        return (
          <section className="section" key={key} id="contact">
            <div className="section__head">
              <div>
                <p className="eyebrow">
                  <span className="num">{num}</span>get in touch
                </p>
                <h2 className="section__title">Let&apos;s build something.</h2>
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
          </section>
        )

      default:
        return null
    }
  }

  const contentKeys = keys.filter((key) => key !== 'hero')

  return (
    <div className="stack">
      {keys.map((key) => {
        if (key === 'hero') return hero
        const num = String(contentKeys.indexOf(key) + 1).padStart(2, '0')
        return renderSection(key, num)
      })}
    </div>
  )
}
