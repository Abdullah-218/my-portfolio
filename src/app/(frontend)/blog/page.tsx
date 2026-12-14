import type { Metadata } from 'next'

import BlogShell from '@/components/BlogShell'
import Breadcrumb from '@/components/Breadcrumb'
import PromptHeading from '@/components/PromptHeading'
import { getClient } from '@/lib/payload'
import { readingMinutes } from '@/lib/reading'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Blog',
  description: 'Field notes from building software end to end.',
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
  const items = posts.docs.map((post) => ({
    id: post.id,
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    publishedAt: post.publishedAt,
    tags: post.tags,
    readingMinutes: readingMinutes(post.content),
  }))

  return (
    <>
      <Breadcrumb path="blog" meta={`${posts.totalDocs} entries`} />

      <div className="page-head">
        <PromptHeading>
          cat <span className="accent">~/notes</span>
        </PromptHeading>
        <p className="lede">
          Notes on architecture, backend craft, and shipping products. Written while building.
        </p>
      </div>

      <BlogShell posts={items} />
    </>
  )
}
