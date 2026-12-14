'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'

import PinBadge from './PinBadge'
import SearchToolbar from './SearchToolbar'
import { formatMonth, yearOf } from '@/lib/format'

export type ProjectRow = {
  id: number
  slug: string
  title: string
  shortDescription: string
  role?: string | null
  startedAt?: string | null
  endedAt?: string | null
  pinned?: boolean
  tech: string[]
}

export default function ProjectsExplorer({ projects }: { projects: ProjectRow[] }) {
  const [query, setQuery] = useState('')

  const tags: [string, number][] = [['all', projects.length]]

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return projects
    return projects.filter((project) =>
      [project.title, project.shortDescription, project.role ?? '', project.slug, ...project.tech]
        .join(' ')
        .toLowerCase()
        .includes(q),
    )
  }, [projects, query])

  return (
    <>
      <SearchToolbar
        query={query}
        onQueryChange={setQuery}
        tags={tags}
        activeTag="all"
        onTagChange={() => {}}
        placeholder="grep projects…"
      />

      {filtered.length === 0 ? (
        <p className="empty">{'// no projects match that search.'}</p>
      ) : null}

      <div className="project-list">
        {filtered.map((project) => {
          const stamp = formatMonth(project.endedAt ?? project.startedAt)
          return (
            <Link key={project.id} href={`/projects/${project.slug}`} className="project-row">
              <span className="project-row__arrow" aria-hidden="true">
                →
              </span>
              <span className="project-row__year">{yearOf(project.startedAt)}</span>
              <div className="project-row__main">
                <h3 className="project-row__title">
                  {project.pinned ? <PinBadge className="project-row__pin" /> : null}
                  {project.title}
                </h3>
                <p className="project-row__desc">{project.shortDescription}</p>
              </div>
              <div className="project-row__meta">
                {project.role ? <span className="project-row__role">{project.role}</span> : null}
                {stamp ? <span>{stamp}</span> : null}
              </div>
            </Link>
          )
        })}
      </div>
    </>
  )
}
