'use client'

import { useMemo, useState } from 'react'

import FeaturedPost, { type PostItem } from './FeaturedPost'
import SearchToolbar from './SearchToolbar'

function tagCounts(posts: PostItem[]): [string, number][] {
  const counts = new Map<string, number>()
  for (const post of posts) {
    for (const tag of post.tags ?? []) {
      counts.set(tag.label, (counts.get(tag.label) ?? 0) + 1)
    }
  }
  return [
    ['all', posts.length],
    ...Array.from(counts.entries()).sort((a, b) => b[1] - a[1]),
  ]
}

export default function BlogShell({ posts }: { posts: PostItem[] }) {
  const [activeTag, setActiveTag] = useState('all')
  const [query, setQuery] = useState('')

  const tags = useMemo(() => tagCounts(posts), [posts])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return posts.filter((post) => {
      if (activeTag !== 'all' && !(post.tags ?? []).some((tag) => tag.label === activeTag)) {
        return false
      }
      if (!q) return true
      const haystack = [post.title, post.excerpt, ...(post.tags ?? []).map((tag) => tag.label)]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [posts, activeTag, query])


  return (
    <>
      <SearchToolbar
        query={query}
        onQueryChange={setQuery}
        tags={tags}
        activeTag={activeTag}
        onTagChange={setActiveTag}
        placeholder="grep posts…"
      />

      {filtered.length === 0 ? <p className="empty">{'// no posts match that search.'}</p> : null}

      <div className={activeTag === 'all' ? 'post-cards post-cards--vertical' : 'post-cards'}>
        {filtered.map((post, index) => (
          <FeaturedPost
            key={post.id}
            post={post}
            index={index}
            layout={activeTag === 'all' ? 'vertical' : 'horizontal'}
          />
        ))}
      </div>
    </>
  )
}
