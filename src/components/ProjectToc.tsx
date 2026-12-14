'use client'

import { useEffect, useState } from 'react'

import type { TocItem } from '@/lib/project-sections'

export default function ProjectToc({ items }: { items: TocItem[] }) {
  const initial = items[0]?.id ?? ''
  const [active, setActive] = useState(initial)

  useEffect(() => {
    const ids = items.map((item) => item.id)
    const observers: IntersectionObserver[] = []

    ids.forEach((id) => {
      const element = document.getElementById(id)
      if (!element) return

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) setActive(id)
        },
        { rootMargin: '-40% 0px -55% 0px', threshold: 0 },
      )
      observer.observe(element)
      observers.push(observer)
    })

    // The last heading never reaches the active band, so force it at page end.
    const onScroll = () => {
      const last = ids[ids.length - 1]
      if (!last) return
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      if (atBottom) setActive(last)
    }

    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      observers.forEach((observer) => observer.disconnect())
      window.removeEventListener('scroll', onScroll)
    }
  }, [items])

  if (items.length === 0) return null

  return (
    <aside className="toc" aria-label="On this page">
      <p className="toc__title">
        <span className="toc__mark" aria-hidden="true">
          ##
        </span>{' '}
        ON THIS PAGE
      </p>
      <ol className="toc__list">
        {items.map((item) => (
          <li key={item.id}>
            <a
              className="toc__link"
              href={`#${item.id}`}
              aria-current={active === item.id ? 'true' : undefined}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ol>
    </aside>
  )
}
