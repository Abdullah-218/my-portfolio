import Image from 'next/image'

import type { Recommendation, RecommendationAuthor } from '@/payload-types'
import { formatDate } from '@/lib/format'
import { GithubIcon, LinkedinIcon } from './icons'

type AuthorLike = number | RecommendationAuthor | null | undefined

function authorOf(value: AuthorLike): RecommendationAuthor | null {
  return typeof value === 'object' && value !== null ? value : null
}

export default function RecommendationCard({ item }: { item: Recommendation }) {
  const author = authorOf(item.author)
  const provider = author?.provider ?? 'github'

  return (
    <article className="card recommendation-card">
      <div className="recommendation-card__head">
        <div className="rec-author">
          {author?.avatarUrl ? (
            <Image
              className="avatar"
              src={author.avatarUrl}
              alt=""
              width={44}
              height={44}
              referrerPolicy="no-referrer"
              unoptimized
            />
          ) : null}
          <div>
            <strong>{author?.displayName ?? 'Verified author'}</strong>
            <div className="rec-author__sub">
              <span className="provider-badge" aria-hidden="true">
                {provider === 'linkedin' ? <LinkedinIcon size={12} /> : <GithubIcon size={12} />}
              </span>
              {author?.username ? <span>@{author.username}</span> : null}
              {author?.profileUrl ? (
                <a href={author.profileUrl} target="_blank" rel="noreferrer">
                  profile ↗
                </a>
              ) : null}
            </div>
          </div>
        </div>
        <span className="recommendation-card__date">{formatDate(item.createdAt)}</span>
      </div>

      <blockquote>&ldquo;{item.comment}&rdquo;</blockquote>

      <div className="recommendation-card__verified">
        <span className="accent">✓</span> verified via {provider}
      </div>
    </article>
  )
}
