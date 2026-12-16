import type { Metadata } from 'next'

import BlogShell from '@/components/BlogShell'
import Breadcrumb from '@/components/Breadcrumb'
import PromptHeading from '@/components/PromptHeading'
import { getClient } from '@/lib/payload'
import { sortPinnedFirst } from '@/lib/pinning'
import { postReadingMinutes } from '@/lib/reading'

export const revalidate = 60

const PAGE_DESCRIPTION =
  'Notes on backend engineering, Agentic AI, system design, and everything interesting I discover along the way. A collection of technical insights, hands-on experiments, personal milestones, achievements, and things worth sharing — from lessons learned to ideas worth exploring.'

export const metadata: Metadata = {
  title: 'Blog',
  description: PAGE_DESCRIPTION,
}

export default async function BlogPage() {
  const payload = await getClient()
  const posts = await payload.find({
    collection: 'posts',
    where: { published: { equals: true } },
    sort: '-publishedAt',
    limit: 200,
    depth: 1,
  })

  // Only send the fields the list needs, not the full rich-text body.
  const items = sortPinnedFirst(posts.docs).map((post) => ({
    id: post.id,
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    publishedAt: post.publishedAt,
    tags: post.tags,
    pinned: post.pinned ?? false,
    readingMinutes: postReadingMinutes(post),
  }))

  return (
    <>
      <Breadcrumb path="blog" meta={`${posts.totalDocs} entries`} />

      <div className="page-head page-head--wide">
        <PromptHeading>
          cat <span className="accent">~/notes</span>
        </PromptHeading>
        <p className="lede">{PAGE_DESCRIPTION}</p>
      </div>

      <BlogShell posts={items} />
    </>
  )
}
