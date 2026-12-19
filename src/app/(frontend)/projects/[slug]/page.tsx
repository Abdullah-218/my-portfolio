import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cache } from 'react'

import ContentSections from '@/components/ContentSections'
import PageToc from '@/components/PageToc'
import RichTextContent from '@/components/RichText'
import { formatMonth } from '@/lib/format'
import { mediaAlt, mediaHeight, mediaUrl, mediaWidth } from '@/lib/media'
import { mediaTagline } from '@/lib/media-label'
import { getClient } from '@/lib/payload'
import { filledSections, sectionIds } from '@/lib/sections'
import type { Project } from '@/payload-types'

export const revalidate = 60

export async function generateStaticParams() {
  const payload = await getClient()
  const result = await payload.find({
    collection: 'projects',
    where: { published: { equals: true } },
    limit: 100,
    depth: 0,
    select: { slug: true },
  })
  return result.docs.map((doc) => ({ slug: doc.slug })).filter((item) => Boolean(item.slug))
}

const getProject = cache(async (slug: string): Promise<Project | null> => {
  const payload = await getClient()
  const result = await payload.find({
    collection: 'projects',
    where: { slug: { equals: slug }, published: { equals: true } },
    limit: 1,
    depth: 2,
  })
  return (result.docs[0] as Project | undefined) ?? null
})

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const project = await getProject(slug)
  if (!project) return {}
  return {
    title: project.title,
    description: project.shortDescription,
    alternates: { canonical: `/projects/${project.slug}` },
  }
}

export default async function ProjectDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const project = await getProject(slug)
  if (!project) notFound()

  const cover = mediaUrl(project.coverImage, 'wide')
  const sections = filledSections(project.sections)
  const ids = sectionIds(sections.map((section) => section.heading))
  const toc = sections.map((section, index) => ({ id: ids[index], text: section.heading }))

  const start = formatMonth(project.startedAt)
  const end = project.endedAt ? formatMonth(project.endedAt) : start ? 'ongoing' : null
  const dateRange = start && end ? `${start} – ${end}` : null

  return (
    <>
      <Link className="back-link" href="/projects">
        ← cd ../projects
      </Link>

      <div className={toc.length > 0 ? 'detail-layout detail-layout--with-toc' : 'detail-layout'}>
        <div className="detail-main">
          <header className="project-head">
            <h1 className="project-head__title">{project.title}</h1>
            <p className="project-head__lede">{project.shortDescription}</p>

            <p className="project-head__meta">
              {project.role ? <span>{project.role}</span> : null}
              {project.role && dateRange ? <span className="project-head__dot">·</span> : null}
              {dateRange ? <span>{dateRange}</span> : null}
            </p>

            {project.tech && project.tech.length > 0 ? (
              <ul className="tags project-head__tags" aria-label="Technologies">
                {project.tech.map((item) => (
                  <li key={item.id ?? item.label}>{item.label}</li>
                ))}
              </ul>
            ) : null}

            {project.liveUrl || project.repoUrl ? (
              <div className="project-head__actions">
                {project.liveUrl ? (
                  <a className="button" href={project.liveUrl} target="_blank" rel="noreferrer">
                    live demo ↗
                  </a>
                ) : null}
                {project.repoUrl ? (
                  <a
                    className="button button--ghost"
                    href={project.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    source ↗
                  </a>
                ) : null}
              </div>
            ) : null}
          </header>

          {cover ? (
            <div className="detail-cover">
              <Image
                src={cover}
                alt={mediaAlt(project.coverImage, project.title)}
                width={mediaWidth(project.coverImage, 'wide') ?? 1600}
                height={mediaHeight(project.coverImage, 'wide') ?? 900}
                priority
              />
              <span className="media-tag" aria-hidden="true">
                {mediaTagline(project.coverCaption, project.coverImage)}
              </span>
            </div>
          ) : null}

          {sections.length > 0 ? (
            <ContentSections sections={sections} ids={ids} />
          ) : (
            <div className="project-body">
              <RichTextContent data={project.description} />
            </div>
          )}

          {project.gallery && project.gallery.length > 0 ? (
            <section className="section" style={{ marginTop: 48 }}>
              <div className="section__head">
                <div>
                  <p className="eyebrow">screens</p>
                  <h2 className="section__title">
                    <span className="content-section__mark" aria-hidden="true">
                      ##
                    </span>{' '}
                    Gallery
                  </h2>
                </div>
              </div>
              <div className="gallery">
                {project.gallery.map((entry) => {
                  const url = mediaUrl(entry.image)
                  if (!url) return null
                  return (
                    <div className="gallery__item" key={entry.id}>
                      <Image
                        src={url}
                        alt={mediaAlt(entry.image, project.title)}
                        width={mediaWidth(entry.image) ?? 1200}
                        height={mediaHeight(entry.image) ?? 900}
                        sizes="(max-width: 640px) 100vw, (max-width: 940px) 50vw, 33vw"
                      />
                      <span className="media-tag" aria-hidden="true">
                        {mediaTagline(entry.caption, entry.image)}
                      </span>
                    </div>
                  )
                })}
              </div>
            </section>
          ) : null}
        </div>

        <PageToc items={toc} />
      </div>
    </>
  )
}
