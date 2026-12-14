import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import RichTextContent from '@/components/RichText'
import { formatDate } from '@/lib/format'
import { mediaAlt, mediaHeight, mediaUrl, mediaWidth } from '@/lib/media'
import { mediaTagline } from '@/lib/media-label'
import { getClient } from '@/lib/payload'
import type { Post } from '@/payload-types'

export const revalidate = 60

async function getPost(slug: string): Promise<Post | null> {
  const payload = await getClient()
  const result = await payload.find({
    collection: 'posts',
    where: { slug: { equals: slug }, published: { equals: true } },
    limit: 1,
    depth: 1,
  })
  return (result.docs[0] as Post | undefined) ?? null
}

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
  const post = await getPost(slug)
  if (!post) notFound()

  const cover = mediaUrl(post.coverImage, 'wide')

  return (
    <>
      <Link className="back-link" href="/blog">
        ← cd ../blog
      </Link>

      <div className="page-head">
        <p className="eyebrow">{formatDate(post.publishedAt)}</p>
        <h1 className="detail-title">{post.title}</h1>
        <p className="lede">{post.excerpt}</p>
        {post.tags && post.tags.length > 0 ? (
          <ul className="tags" aria-label="Tags">
            {post.tags.map((tag) => (
              <li key={tag.id ?? tag.label}>{tag.label}</li>
            ))}
          </ul>
        ) : null}
      </div>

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

      <div className="post-body">
        <RichTextContent data={post.content} />
      </div>
    </>
  )
}
