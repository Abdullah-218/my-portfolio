import Link from 'next/link'

import PinBadge from '@/components/PinBadge'
import { formatDate } from '@/lib/format'

export type PostItem = {
  id: number
  slug: string
  title: string
  excerpt: string
  publishedAt?: string | null
  tags?: { id?: string | null; label: string }[] | null
  pinned?: boolean | null
  readingMinutes: number
}

function terminalSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

type Props = {
  post: PostItem
  index?: number
}

export default function FeaturedPost({ post, index = 0 }: Props) {
  const tags = post.tags?.map((tag) => tag.label) ?? []
  const label =
    index === 0 ? '▸ FEATURED · LATEST' : `▸ POST · #${String(index + 1).padStart(2, '0')}`

  return (
    <Link href={`/blog/${post.slug}`} className="featured-post">
      <div className="featured-post__visual">
        <pre className="featured-post__terminal">
          <span>{'$ cat post.md\n─────────────────\n'}</span>
          <span className="faint featured-post__slug">{`# ${terminalSlug(post.title)}`}</span>
          {'\n'}
          <span className="dim">tags:</span>
          {' ['}
          <span className="accent">{tags.join(', ')}</span>
          {']\n'}
          <span className="dim">read:</span>
          {` ~${post.readingMinutes}min`}
        </pre>
      </div>

      <div className="featured-post__body">
        <div className="featured-post__labels">
          <span className="featured-post__label">{label}</span>
          {post.pinned ? <PinBadge /> : null}
        </div>
        <h2>{post.title}</h2>
        <p>{post.excerpt}</p>

        <div className="meta">
          <span>{formatDate(post.publishedAt)}</span>
          <span className="faint">·</span>
          <span>{post.readingMinutes} min read</span>
          {tags.length > 0 ? (
            <>
              <span className="faint">·</span>
              <span>{tags.map((tag) => `#${tag}`).join('  ')}</span>
            </>
          ) : null}
        </div>

        <span className="featured-post__cta">read post →</span>
      </div>
    </Link>
  )
}
