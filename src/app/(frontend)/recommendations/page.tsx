import type { Metadata } from 'next'
import { cookies } from 'next/headers'

import Breadcrumb from '@/components/Breadcrumb'
import PromptHeading from '@/components/PromptHeading'
import RecommendationCard from '@/components/RecommendationCard'
import RecommendationForm from '@/components/RecommendationForm'
import { getClient } from '@/lib/payload'
import { AUTHOR_COOKIE, verifyAuthor } from '@/lib/recommendation-auth'
import type { Recommendation } from '@/payload-types'

export const dynamic = 'force-dynamic'

const PAGE_DESCRIPTION =
  "Real people, real experiences, and perspectives from those I've worked, learned, and built alongside. Because there's more to a developer than what shows up in a GitHub contribution graph."

export const metadata: Metadata = {
  title: 'Recommendations',
  description: PAGE_DESCRIPTION,
}

const OAUTH_ERRORS: Record<string, string> = {
  oauth_not_configured:
    'That sign-in provider is not configured yet. Add its client ID and secret to .env.',
  oauth_state: 'The sign-in session expired. Please try again.',
  oauth_token: 'The provider rejected the sign-in. Please try again.',
  oauth_profile: 'Could not read your profile from the provider. Please try again.',
}

export default async function RecommendationsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const { error } = await searchParams
  const payload = await getClient()

  const result = await payload.find({
    collection: 'recommendations',
    where: { status: { equals: 'approved' } },
    sort: '-createdAt',
    limit: 100,
    depth: 2,
  })

  const token = (await cookies()).get(AUTHOR_COOKIE)?.value
  const author = verifyAuthor(token)

  return (
    <>
      <Breadcrumb path="recommendations" meta={`${result.totalDocs} entries`} />

      <div className="page-head">
        <PromptHeading>
          cat <span className="accent">~/references</span>
        </PromptHeading>
        <p className="lede">{PAGE_DESCRIPTION}</p>
      </div>

      <section className="section">
        <div className="section__head">
          <div>
            <p className="eyebrow">
              <span className="num">01</span>recommendations
            </p>
            <h2 className="section__title">What others say.</h2>
          </div>
          <p className="section__aside">
            ~/recommendations
            <br />
            <span className="ok">● {result.totalDocs} verified</span>
          </p>
        </div>

        {result.docs.length > 0 ? (
          <div className="grid-2">
            {result.docs.map((item: Recommendation) => (
              <RecommendationCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <p className="empty">{'// no recommendations yet. be the first.'}</p>
        )}
      </section>

      <section className="section">
        <div className="section__head">
          <div>
            <p className="eyebrow">
              <span className="num">02</span>leave a recommendation
            </p>
            <h2 className="section__title">Vouch for me.</h2>
          </div>
          <p className="section__aside">
            ~/recommendations/new
            <br />
            <span className="ok">● reviewed before publishing</span>
          </p>
        </div>

        <div className="vouch-grid">
          <div className="vouch-copy">
            <p>
              Worked with me? I&apos;d love a reference. Sign in with GitHub or LinkedIn to verify
              your identity, then leave a short recommendation.
            </p>
            <ul className="vouch-list">
              <li>One recommendation per account</li>
              <li>Reviewed before publishing</li>
              <li>Verified identity badge on every reference</li>
            </ul>
          </div>

          <RecommendationForm
            verifiedAs={author?.displayName ?? null}
            oauthError={error ? (OAUTH_ERRORS[error] ?? 'Sign-in failed. Please try again.') : null}
          />
        </div>
      </section>
    </>
  )
}
