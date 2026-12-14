import Image from 'next/image'
import Link from 'next/link'

import PinBadge from '@/components/PinBadge'
import type { Project } from '@/payload-types'
import { formatMonth } from '@/lib/format'
import { mediaAlt, mediaHeight, mediaObjectPosition, mediaUrl, mediaWidth } from '@/lib/media'

export default function ProjectCard({ project }: { project: Project }) {
  const cover = mediaUrl(project.coverImage, 'card')
  const coverAlt = mediaAlt(project.coverImage, project.title)

  return (
    <article className="card project-card">
      <Link href={`/projects/${project.slug}`} className="project-card__link">
        {cover ? (
          <div className="project-card__media">
            <Image
              src={cover}
              alt={coverAlt}
              width={mediaWidth(project.coverImage, 'card') ?? 960}
              height={mediaHeight(project.coverImage, 'card') ?? 600}
              style={{ objectPosition: mediaObjectPosition(project.coverImage) }}
              sizes="(max-width: 800px) 100vw, 33vw"
            />
          </div>
        ) : null}

        <div className="project-card__body">
          <div className="meta">
            {project.featuredRank ? <span className="rank">[{project.featuredRank}]</span> : null}
            <span>{formatMonth(project.startedAt)}</span>
            {project.role ? <span>· {project.role}</span> : null}
            {project.pinned ? <PinBadge className="project-card__pin" /> : null}
          </div>

          <h3>{project.title}</h3>
          <p className="project-card__desc">{project.shortDescription}</p>

          {project.tech && project.tech.length > 0 ? (
            <ul className="tags" aria-label="Technologies">
              {project.tech.map((item) => (
                <li key={item.id ?? item.label}>{item.label}</li>
              ))}
            </ul>
          ) : null}
        </div>
      </Link>

      <div className="project-card__links">
        {project.liveUrl ? (
          <a href={project.liveUrl} target="_blank" rel="noreferrer">
            live ↗
          </a>
        ) : null}
        {project.repoUrl ? (
          <a href={project.repoUrl} target="_blank" rel="noreferrer">
            repo ↗
          </a>
        ) : null}
        <Link className="project-card__more" href={`/projects/${project.slug}`}>
          more →
        </Link>
      </div>
    </article>
  )
}
