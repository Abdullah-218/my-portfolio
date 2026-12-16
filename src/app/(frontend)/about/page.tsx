import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'

import Breadcrumb from '@/components/Breadcrumb'
import PromptHeading from '@/components/PromptHeading'
import RichTextContent from '@/components/RichText'
import Tagline from '@/components/Tagline'
import {
  GithubIcon,
  LinkedinIcon,
  MailIcon,
  TerminalIcon,
  TimelineIcon,
  type TimelineIconName,
} from '@/components/icons'
import {
  mediaAlt,
  mediaHeight,
  mediaObjectPosition,
  mediaUrl,
  mediaWidth,
  portraitAspect,
} from '@/lib/media'
import { mediaTagline } from '@/lib/media-label'
import { getClient } from '@/lib/payload'
import { resumeDownloadName, resumeUrlOf } from '@/lib/resume'
import type { GalleryShot, NowItem, TimelineEntry } from '@/payload-types'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'About',
  description: 'Who I am, how I got here, and what I am focused on right now.',
}

const DEFAULT_ORDER = ['bio', 'timeline', 'now', 'gallery', 'socials']
const TIMELINE_ICON_BY_YEAR: Record<number, TimelineIconName> = {
  2022: 'sprout',
  2023: 'code',
  2024: 'database',
  2025: 'brain',
  2026: 'brain-circuit',
}

function pathOf(url?: string | null): string {
  if (!url) return ''
  try {
    return new URL(url).pathname.replace(/\/$/, '')
  } catch {
    return ''
  }
}

export default async function AboutPage() {
  const payload = await getClient()
  const settings = await payload.findGlobal({ slug: 'site-settings' })
  const sections = await payload.findGlobal({ slug: 'sections' })

  const [timeline, now, gallery] = await Promise.all([
    payload.find({
      collection: 'timeline-entries',
      where: { visible: { equals: true } },
      sort: 'order',
      limit: 100,
      depth: 0,
    }),
    payload.find({
      collection: 'now-items',
      where: { visible: { equals: true } },
      sort: 'order',
      limit: 50,
      depth: 0,
    }),
    payload.find({
      collection: 'gallery-shots',
      where: { visible: { equals: true } },
      sort: 'order',
      limit: settings.galleryCount ?? 5,
      depth: 1,
    }),
  ])

  const order = (sections.about ?? []).filter((item) => item.enabled).map((item) => item.key)
  const configured = order.length > 0 ? order : DEFAULT_ORDER

  // Sections without content are skipped so numbering stays sequential.
  const keys = configured.filter((key) => {
    if (key === 'gallery') return gallery.docs.length > 0
    if (key === 'timeline') return timeline.docs.length > 0
    if (key === 'now') return now.docs.length > 0
    return true
  })

  const timelineGroups = timeline.docs.reduce<
    { year: number; theme: string; entries: TimelineEntry[] }[]
  >((groups, entry) => {
    let group = groups.find((item) => item.year === entry.year)
    if (!group) {
      group = { year: entry.year, theme: entry.theme ?? '', entries: [] }
      groups.push(group)
    }
    group.entries.push(entry)
    return groups
  }, [])

  const numFor = (key: string) => String(keys.indexOf(key) + 1).padStart(2, '0')

  const portraitUrl = mediaUrl(settings.portrait, 'portrait')
  const portraitStyle = {
    aspectRatio: portraitAspect(settings.portrait, settings.portraitSize),
    objectPosition: mediaObjectPosition(settings.portrait),
  }
  const where = [settings.location, settings.timezone].filter(Boolean).join(' · ')
  const resumeUrl = resumeUrlOf(settings)
  const resumeName = resumeDownloadName(settings)

  const socials = [
    settings.githubUrl
      ? {
          label: 'github',
          href: settings.githubUrl,
          meta: pathOf(settings.githubUrl),
          icon: <GithubIcon />,
          external: true,
        }
      : null,
    settings.linkedinUrl
      ? {
          label: 'linkedin',
          href: settings.linkedinUrl,
          meta: pathOf(settings.linkedinUrl),
          icon: <LinkedinIcon />,
          external: true,
        }
      : null,
    {
      label: 'email',
      href: `mailto:${settings.email}`,
      meta: settings.email,
      icon: <MailIcon />,
      external: false,
    },
    {
      label: 'contact form',
      href: '/contact',
      meta: '→ reply < 24h',
      icon: <TerminalIcon />,
      external: false,
    },
  ].filter((item): item is NonNullable<typeof item> => item !== null)

  function head(key: string, label: string, title: string, aside: string) {
    return (
      <div className="section__head">
        <div>
          <p className="eyebrow">
            <span className="num">{numFor(key)}</span>
            {label}
          </p>
          <h2 className="section__title">{title}</h2>
        </div>
        <p className="section__aside">~/about/{aside}</p>
      </div>
    )
  }

  function renderSection(key: string) {
    switch (key) {
      case 'bio':
        return (
          <section className="section" key={key}>
            {head(key, 'the longer version', 'A bit about me', 'bio')}
            <RichTextContent data={settings.about} className="about-bio" dropCap />
          </section>
        )

      case 'gallery':
        if (gallery.docs.length === 0) return null
        return (
          <section className="section" key={key}>
            {head(key, 'off the clock', 'A few moments', 'gallery')}
            <div className="moments">
              {gallery.docs.map((shot: GalleryShot) => {
                const url = mediaUrl(shot.image, 'gallery')
                if (!url) return null
                return (
                  <figure className="moments__item" key={shot.id}>
                    <Image
                      src={url}
                      alt={mediaAlt(shot.image, shot.caption ?? '')}
                      width={mediaWidth(shot.image, 'gallery') ?? 1200}
                      height={mediaHeight(shot.image, 'gallery') ?? 900}
                    />
                    <span className="media-tag" aria-hidden="true">
                      {mediaTagline(shot.caption, shot.image)}
                    </span>
                  </figure>
                )
              })}
            </div>
          </section>
        )

      case 'timeline':
        if (timeline.docs.length === 0) return null
        return (
          <section className="section" key={key}>
            {head(key, 'how I got here', 'The short timeline', 'timeline')}
            <div className="timeline">
              {timelineGroups.map((group) => (
                <section className="timeline__group" key={group.year}>
                  <span className="timeline__marker" aria-hidden="true">
                    <TimelineIcon
                      name={
                        group.entries.find((entry) => entry.icon)?.icon ??
                        TIMELINE_ICON_BY_YEAR[group.year] ??
                        'code'
                      }
                    />
                  </span>
                  <div className="timeline__group-heading">
                    <span className="timeline__year">{group.year}</span>
                    {group.theme ? (
                      <>
                        <span className="timeline__separator" aria-hidden="true">
                          ·
                        </span>
                        <span className="timeline__theme">{group.theme}</span>
                      </>
                    ) : null}
                  </div>
                  <div className="timeline__items">
                    {group.entries.map((entry) => (
                      <article className="timeline__item" key={entry.id}>
                        <div className="timeline__content">
                          <h3>{entry.title}</h3>
                          <p className="muted">{entry.body}</p>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </section>
        )

      case 'now':
        if (now.docs.length === 0) return null
        return (
          <section className="section" key={key}>
            {head(key, 'right now', 'Currently', 'now')}
            <div className="now-grid">
              {now.docs.map((item: NowItem) => (
                <div className="card now-card" key={item.id}>
                  <span className="now-card__verb">▸ {item.verb}</span>
                  <p className="now-card__title">{item.what}</p>
                  <p className="now-card__detail">{item.detail}</p>
                </div>
              ))}
            </div>
          </section>
        )

      case 'socials':
        return (
          <section className="section" key={key}>
            {head(key, 'elsewhere', 'Find me', 'elsewhere')}
            <div className="socials">
              {socials.map((social) => (
                <a
                  key={social.label}
                  className="social-button"
                  href={social.href}
                  {...(social.external ? { target: '_blank', rel: 'noreferrer' } : {})}
                >
                  {social.icon}
                  <span>{social.label}</span>
                  <span className="social-button__meta">{social.meta}</span>
                </a>
              ))}
            </div>
          </section>
        )

      default:
        return null
    }
  }

  return (
    <>
      <Breadcrumb path="about" />

      <div className="about-hero">
        <div>
          <PromptHeading caret={false}>whoami</PromptHeading>

          <p className="about-id">
            <span className="about-id__name">{settings.name}</span>
            <span className="about-id__dot">·</span>
            <a
              className="about-handle"
              href={settings.githubUrl || 'https://github.com/Abdullah-218'}
              target="_blank"
              rel="noreferrer"
            >
              {settings.handle || '@abdullah.dev'}
            </a>
          </p>

          <p className="about-role">{settings.headline}</p>
          <Tagline
            className="about-intro"
            text={settings.tagline}
            highlights={settings.taglineHighlights?.map(({ phrase }) => phrase) ?? []}
          />

          <dl className="about-facts">
            <div className="about-fact">
              <dt>name</dt>
              <dd>{settings.name}</dd>
            </div>
            {where ? (
              <div className="about-fact">
                <dt>based in</dt>
                <dd>{where}</dd>
              </div>
            ) : null}
            {settings.stack ? (
              <div className="about-fact">
                <dt>stack</dt>
                <dd>{settings.stack}</dd>
              </div>
            ) : null}
            <div className="about-fact">
              <dt>status</dt>
              <dd>
                <span className="about-status">
                  <span className="dot" aria-hidden="true" />
                  {settings.availabilityLabel || 'available'}
                </span>
              </dd>
            </div>
            {resumeUrl ? (
              <div className="about-fact">
                <dt>resume</dt>
                <dd>
                  <span className="about-resume">
                    <a href={resumeUrl} target="_blank" rel="noreferrer">
                      view pdf ↗
                    </a>
                    <span className="about-resume__sep" aria-hidden="true">
                      ·
                    </span>
                    <a download={resumeName} href={resumeUrl}>
                      download ↓
                    </a>
                  </span>
                </dd>
              </div>
            ) : null}
          </dl>
        </div>

        <div className="about-portrait">
          <span className="about-portrait__badge">★ irl</span>
          <div className="about-portrait__frame">
            <Image
              src={portraitUrl ?? '/assets/portrait-sample.svg'}
              alt={mediaAlt(settings.portrait, settings.name ?? 'Portrait')}
              width={portraitUrl ? (mediaWidth(settings.portrait, 'portrait') ?? 900) : 900}
              height={portraitUrl ? (mediaHeight(settings.portrait, 'portrait') ?? 1200) : 1200}
              style={portraitStyle}
              priority
            />
          </div>
        </div>
      </div>

      <div className="stack" style={{ gap: 0, marginTop: 56 }}>
        {keys.map((key) => renderSection(key))}
      </div>

      <p className="about-cta">
        <Link href="/contact">→ start a conversation</Link>
      </p>
    </>
  )
}
