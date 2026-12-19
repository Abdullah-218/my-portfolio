import type { Metadata } from 'next'

import Breadcrumb from '@/components/Breadcrumb'
import PromptHeading from '@/components/PromptHeading'
import RecommendationCard from '@/components/RecommendationCard'
import RecommendationForm from '@/components/RecommendationForm'
import { getClient } from '@/lib/payload'
import type { Recommendation } from '@/payload-types'

export const revalidate = 60

const PAGE_DESCRIPTION =
  "Real people, real experiences, and perspectives from those I've worked, learned, and built alongside. Because there's more to a developer than what shows up in a GitHub contribution graph."

export const metadata: Metadata = {
  title: 'Recommendations',
  description: PAGE_DESCRIPTION,
}

export default async function RecommendationsPage() {
  const payload = await getClient()

  const result = await payload.find({
    collection: 'recommendations',
    where: { status: { equals: 'approved' } },
    sort: '-createdAt',
    limit: 100,
    depth: 2,
  })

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

          <RecommendationForm />
        </div>
      </section>
    </>
  )
}
