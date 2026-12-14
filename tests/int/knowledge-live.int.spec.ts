import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'

import { collectKnowledge, renderKnowledge } from '@/lib/knowledge'

/**
 * Runs against the real database: proves the knowledge base is fetched live
 * from Payload and that private or unpublished rows can never appear in it.
 */

let payload: Payload
const suffix = Date.now().toString(36)
const cleanup: { collection: string; id: number | string }[] = []

async function cleanupAll() {
  for (const item of cleanup.reverse()) {
    await payload.delete({
      collection: item.collection as never,
      id: item.id,
      overrideAccess: true,
    })
  }
}

describe('knowledge base is live and allow-listed', () => {
  beforeAll(async () => {
    payload = await getPayload({ config })
  })

  afterAll(async () => {
    await cleanupAll()
  })

  it('picks up a newly published project and ignores an unpublished one', async () => {
    const published = await payload.create({
      collection: 'projects',
      data: {
        title: `Vitest Project ${suffix}`,
        slug: `vitest-project-${suffix}`,
        shortDescription: `A fresh project published during the test run ${suffix}.`,
        published: true,
      },
      overrideAccess: true,
    })
    cleanup.push({ collection: 'projects', id: published.id })

    const draft = await payload.create({
      collection: 'projects',
      data: {
        title: `Secret Draft ${suffix}`,
        slug: `vitest-draft-${suffix}`,
        shortDescription: `Unpublished draft text ${suffix}.`,
        published: false,
      },
      overrideAccess: true,
    })
    cleanup.push({ collection: 'projects', id: draft.id })

    const text = renderKnowledge(await collectKnowledge(), {
      question: `tell me about Vitest Project ${suffix}`,
    })

    expect(text).toContain(`Vitest Project ${suffix}`)
    expect(text).toContain(`A fresh project published during the test run ${suffix}`)
    expect(text).not.toContain(`Secret Draft ${suffix}`)
    expect(text).not.toContain(`Unpublished draft text ${suffix}`)
  })

  it('includes visible knowledge-collection rows and hides unchecked ones', async () => {
    const education = await payload.create({
      collection: 'education',
      data: {
        qualification: `BSc Testing ${suffix}`,
        institution: `Vitest University ${suffix}`,
        visible: true,
      },
      overrideAccess: true,
    })
    cleanup.push({ collection: 'education', id: education.id })

    const hiddenCert = await payload.create({
      collection: 'certifications',
      data: {
        title: `Hidden Cert ${suffix}`,
        issuer: 'Nowhere',
        visible: false,
      },
      overrideAccess: true,
    })
    cleanup.push({ collection: 'certifications', id: hiddenCert.id })

    const text = renderKnowledge(await collectKnowledge())

    expect(text).toContain(`BSc Testing ${suffix}`)
    expect(text).toContain(`Vitest University ${suffix}`)
    expect(text).not.toContain(`Hidden Cert ${suffix}`)
  })

  it('never exposes contact submissions, pending recommendations or user emails', async () => {
    const submission = await payload.create({
      collection: 'contact-submissions',
      data: {
        name: 'Private Person',
        email: `private-${suffix}@example.com`,
        message: `Confidential contact message ${suffix}`,
      },
      overrideAccess: true,
    })
    cleanup.push({ collection: 'contact-submissions', id: submission.id })

    const author = await payload.create({
      collection: 'recommendation-authors',
      data: {
        provider: 'github',
        providerId: `vitest-${suffix}`,
        username: `vitest-user-${suffix}`,
        displayName: `Vitest Author ${suffix}`,
        verifiedAt: new Date().toISOString(),
      },
      overrideAccess: true,
    })
    cleanup.push({ collection: 'recommendation-authors', id: author.id })

    const pending = await payload.create({
      collection: 'recommendations',
      data: {
        author: author.id,
        comment: `Pending recommendation text ${suffix}`,
        status: 'pending',
      },
      overrideAccess: true,
    })
    cleanup.push({ collection: 'recommendations', id: pending.id })

    const text = renderKnowledge(await collectKnowledge())

    expect(text).not.toContain(`Confidential contact message ${suffix}`)
    expect(text).not.toContain(`Pending recommendation text ${suffix}`)
    expect(text).not.toContain('@example.com')
    expect(text.toLowerCase()).not.toContain('password')
  })
})
