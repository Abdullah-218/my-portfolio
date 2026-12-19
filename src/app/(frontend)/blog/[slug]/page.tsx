import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cache } from 'react'

import ContentSections from '@/components/ContentSections'
import PageToc from '@/components/PageToc'
import RichTextContent from '@/components/RichText'
import { formatBylineDate } from '@/lib/format'
import { mediaAlt, mediaHeight, mediaUrl, mediaWidth } from '@/lib/media'
import { mediaTagline } from '@/lib/media-label'
import { getClient } from '@/lib/payload'
import { postReadingMinutes } from '@/lib/reading'
import { filledSections, sectionIds } from '@/lib/sections'
import type { Post } from '@/payload-types'

export const revalidate = 60

const FALLBACK_GITHUB = 'https://github.com/Abdullah-218'

export async function generateStaticParams() {
  const payload = await getClient()
  const result = await payload.find({
    collection: 'posts',
    where: { published: { equals: true } },
    limit: 100,
    depth: 0,
    select: { slug: true },
  })
  return result.docs.map((doc) => ({ slug: doc.slug })).filter((item) => Boolean(item.slug))
}

const getPost = cache(async (slug: string): Promise<Post | null> => {
  const payload = await getClient()
  const result = await payload.find({
    collection: 'posts',
    where: { slug: { equals: slug }, published: { equals: true } },
    limit: 1,
    depth: 1,
  })
  return (result.docs[0] as Post | undefined) ?? null
})

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) return {}
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { type: 'article', title: post.title, description: post.excerpt },
  }
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const payload = await getClient()
  const [post, settings] = await Promise.all([
    getPost(slug),
    payload.findGlobal({ slug: 'site-settings', depth: 0 }),
  ])
  if (!post) notFound()

  const cover = mediaUrl(post.coverImage, 'wide')
  const sections = filledSections(post.sections)
  const ids = sectionIds(sections.map((section) => section.heading))
  const toc = sections.map((section, index) => ({ id: ids[index], text: section.heading }))

  const handle = settings.handle || '@abdullah.dev'
  const initial = (settings.name || 'a').trim().charAt(0).toLowerCase()
  const minutes = postReadingMinutes(post)

  return (
    <>
      <Link className="back-link" href="/blog">
        ← cd ../blog
      </Link>

      <div className={toc.length > 0 ? 'detail-layout detail-layout--with-toc' : 'detail-layout'}>
        <div className="detail-main">
          <header className="post-head">
            {post.tags && post.tags.length > 0 ? (
              <ul className="post-tags" aria-label="Keywords">
                {post.tags.map((tag) => (
                  <li key={tag.id ?? tag.label}>#{tag.label}</li>
                ))}
              </ul>
            ) : null}

            <h1 className="post-head__title">{post.title}</h1>
            <p className="post-head__excerpt">{post.excerpt}</p>

            <p className="post-head__byline">
              <span className="post-head__avatar" aria-hidden="true">
                {initial}
              </span>
              <a
                className="post-head__author"
                href={settings.githubUrl || FALLBACK_GITHUB}
                target="_blank"
                rel="noreferrer"
              >
                {handle}
              </a>
              {post.publishedAt ? (
                <>
                  <span className="post-head__sep" aria-hidden="true">
                    ·
                  </span>
                  <time className="post-head__date" dateTime={post.publishedAt}>
                    {formatBylineDate(post.publishedAt)}
                  </time>
                </>
              ) : null}
              <span className="post-head__sep" aria-hidden="true">
                ·
              </span>
              <span>{minutes} min read</span>
            </p>
          </header>

          {cover ? (
            <div className="detail-cover">
              <Image
                src={cover}
                alt={mediaAlt(post.coverImage, post.title)}
                width={mediaWidth(post.coverImage, 'wide') ?? 1600}
                height={mediaHeight(post.coverImage, 'wide') ?? 900}
                priority
              />
              <span className="media-tag" aria-hidden="true">
                {mediaTagline(post.coverCaption, post.coverImage)}
              </span>
            </div>
          ) : null}

          {sections.length > 0 ? (
            <ContentSections sections={sections} ids={ids} />
          ) : (
            <div className="post-body">
              <RichTextContent data={post.content} />
            </div>
          )}
        </div>

        <PageToc items={toc} />
      </div>
    </>
  )
}
