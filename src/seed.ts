/* eslint-disable @typescript-eslint/no-explicit-any */
import 'dotenv/config'
import { getPayload } from 'payload'

import config from './payload.config'

type Payload = Awaited<ReturnType<typeof getPayload>>

function richText(paragraphs: string[]) {
  return {
    root: {
      type: 'root',
      format: '',
      indent: 0,
      version: 1,
      direction: null,
      children: paragraphs.map((text) => ({
        type: 'paragraph',
        format: '',
        indent: 0,
        version: 1,
        direction: null,
        textFormat: 0,
        textStyle: '',
        children: [
          { type: 'text', detail: 0, format: 0, mode: 'normal', style: '', text, version: 1 },
        ],
      })),
    },
  } as any
}

type Run = { text: string; format?: number }

const BOLD = 1
const CODE = 16

/** Rich text where each paragraph is a list of formatted runs (bold lead + inline code). */
function richTextRuns(paragraphs: Run[][]) {
  return {
    root: {
      type: 'root',
      format: '',
      indent: 0,
      version: 1,
      direction: null,
      children: paragraphs.map((runs) => ({
        type: 'paragraph',
        format: '',
        indent: 0,
        version: 1,
        direction: null,
        textFormat: 0,
        textStyle: '',
        children: runs.map((run) => ({
          type: 'text',
          detail: 0,
          format: run.format ?? 0,
          mode: 'normal',
          style: '',
          text: run.text,
          version: 1,
        })),
      })),
    },
  } as any
}

/** The standard case-study structure every project is created with. */
function projectSections(project: {
  shortDescription: string
  tech: { label: string }[]
  body: string[]
  features: Run[][]
}) {
  const sections = [
    { heading: 'Overview', body: richText([project.shortDescription]) },
    { heading: 'The Problem', body: richText([project.body[0]]) },
    { heading: 'What I Built', body: richText(project.body.slice(1, 2)) },
    { heading: 'Tech Stack', body: richText([project.tech.map((t) => t.label).join(' · ')]) },
    { heading: 'Key Features', body: richTextRuns(project.features) },
    { heading: 'Results & Impact', body: richText(project.body.slice(2)) },
  ]

  return sections.filter((section) => section.body.root.children.length > 0)
}

async function createIfEmpty(payload: Payload, collection: any, data: any) {
  const existing = await payload.find({ collection, limit: 1, overrideAccess: true })
  if (existing.totalDocs > 0) return existing.docs[0]
  return payload.create({ collection, data, overrideAccess: true } as any)
}

const seed = async () => {
  const payload = await getPayload({ config })

  // 1. First admin user
  const users = await payload.find({ collection: 'users', limit: 1, overrideAccess: true })
  if (users.totalDocs === 0) {
    await payload.create({
      collection: 'users',
      data: { email: 'admin@example.com', password: 'ChangeMe123!', name: 'Abdullah' },
      overrideAccess: true,
    })
    payload.logger.info('Created admin user admin@example.com / ChangeMe123!')
  }

  // 2. Profile
  await payload.updateGlobal({
    slug: 'site-settings',
    data: {
      name: 'Abdullah',
      handle: '@abdullah.dev',
      headline: 'Full-stack developer | Backend, frontend, infra',
      tagline:
        'I build production systems end to end: Postgres schemas, Express APIs, and React interfaces that hold up under real traffic. I write about the decisions behind them.',
      availabilityOpen: true,
      availabilityLabel: 'open to roles & freelance',
      location: 'Remote',
      timezone: 'GMT+5',
      email: 'abdullahoffl2005@gmail.com',
      githubUrl: 'https://github.com/Abdullah-218',
      linkedinUrl: 'https://www.linkedin.com/in/abdullahxdev',
      calendlyUrl: '',
      stack: 'TS / Next / Postgres / LLMs',
      about: richText([
        'I am a full-stack developer who likes the unglamorous parts: data models that will not need a rewrite in six months, API boundaries that survive feature growth, and interfaces that stay fast when the data gets large.',
        'Most of my work lives in TypeScript. On the backend I reach for Express and Postgres with Prisma. On the frontend I build with React and Next.js. I care about tests, observability, and deployment pipelines because they are what let a small team move quickly without breaking things.',
        'Outside of work I am usually reading about distributed systems, restoring old hardware, or shipping small experiments to learn a new tool properly.',
      ]),
      featuredCount: 3,
    } as any,
    overrideAccess: true,
  })

  await payload.updateGlobal({
    slug: 'sections',
    data: {
      homepage: [
        { key: 'hero', enabled: true },
        { key: 'featuredProjects', enabled: true },
        { key: 'recommendations', enabled: true },
        { key: 'contact', enabled: true },
      ],
      about: [
        { key: 'bio', enabled: true },
        { key: 'timeline', enabled: true },
        { key: 'now', enabled: true },
        { key: 'gallery', enabled: true },
        { key: 'socials', enabled: true },
      ],
    } as any,
    overrideAccess: true,
  })

  // 3. Skills
  const skills = [
    { label: 'Express.js', category: 'Backend' },
    { label: 'Node.js', category: 'Backend' },
    { label: 'React.js', category: 'Frontend' },
    { label: 'Next.js', category: 'Frontend' },
    { label: 'MySQL', category: 'Database' },
    { label: 'MongoDB', category: 'Database' },
    { label: 'PostgreSQL', category: 'Database' },
    { label: 'AWS', category: 'Cloud' },
    { label: 'Docker', category: 'Cloud' },
    { label: 'ML', category: 'AI' },
    { label: 'LLM', category: 'AI' },
    { label: 'Agentic Workflows', category: 'AI' },
    { label: 'LangGraph (Agentic AI)', category: 'Framework' },
    { label: 'MERN Stack', category: 'Framework' },
    { label: 'Java', category: 'Programming language' },
    { label: 'Python', category: 'Programming language' },
    { label: 'Linux', category: 'Additional skills' },
    { label: 'CI/CD Pipelines', category: 'Additional skills' },
    { label: 'Postman', category: 'Additional skills' },
    { label: 'Git & GitHub', category: 'Additional skills' },
  ]

  const skillCount = await payload.find({ collection: 'skills', limit: 1, overrideAccess: true })
  if (skillCount.totalDocs === 0) {
    for (const [index, skill] of skills.entries()) {
      await payload.create({
        collection: 'skills',
        data: { ...skill, order: index, visible: true } as any,
        overrideAccess: true,
      })
    }
  }

  // 4. Timeline
  const timeline = [
    {
      year: 2024,
      title: 'Full-stack, end to end',
      body: 'Moved back across the whole stack, owning schema, API, UI, and deploys for product teams.',
    },
    {
      year: 2022,
      title: 'Backend depth',
      body: 'Built APIs and data pipelines in Node and Postgres, learned to design for failure and observability.',
    },
    {
      year: 2020,
      title: 'Frontend at scale',
      body: 'Shipped React interfaces used daily by operations teams, with a focus on accessibility and performance.',
    },
    {
      year: 2018,
      title: 'First production code',
      body: 'Started building internal tools and never stopped. Learned that shipping beats perfect.',
    },
  ]

  const timelineCount = await payload.find({
    collection: 'timeline-entries',
    limit: 1,
    overrideAccess: true,
  })
  if (timelineCount.totalDocs === 0) {
    for (const [index, entry] of timeline.entries()) {
      await payload.create({
        collection: 'timeline-entries',
        data: { ...entry, order: index, visible: true } as any,
        overrideAccess: true,
      })
    }
  }

  // 5. Currently
  const now = [
    {
      verb: 'BUILDING',
      what: 'This portfolio, in public',
      detail: 'Payload CMS, Next.js, Postgres, and a strict content model.',
    },
    {
      verb: 'READING',
      what: 'Designing Data-Intensive Applications',
      detail: 'Second pass, this time with production scars to map onto the chapters.',
    },
    {
      verb: 'LEARNING',
      what: 'Query planning in Postgres',
      detail: 'EXPLAIN ANALYZE until the index choices make sense.',
    },
  ]

  const nowCount = await payload.find({ collection: 'now-items', limit: 1, overrideAccess: true })
  if (nowCount.totalDocs === 0) {
    for (const [index, item] of now.entries()) {
      await payload.create({
        collection: 'now-items',
        data: { ...item, order: index, visible: true } as any,
        overrideAccess: true,
      })
    }
  }

  // 6. Projects — every project is seeded with the standard case-study template
  const projects = [
    {
      title: 'Ops Console',
      slug: 'ops-console',
      shortDescription:
        'Internal operations dashboard that replaced spreadsheets for a 40k-order workflow.',
      role: 'Sole developer',
      startedAt: '2024-03-01',
      featuredRank: 1,
      displayOrder: 0,
      tech: ['Next.js', 'Express', 'Postgres', 'Prisma'].map((label) => ({ label })),
      liveUrl: 'https://example.com',
      repoUrl: 'https://github.com/abdullah/ops-console',
      body: [
        'The operations team tracked 40,000 orders a year in spreadsheets. Every reconciliation was manual, and mistakes were only caught when a customer complained.',
        'I built an internal console with an idempotent import pipeline, row-level locking on writes, and an audit trail. The interesting part was not the UI: it was making retries safe and keeping p95 under 200ms while importing batches.',
        'Result: roughly six hours a week returned to the team and a single source of truth for order state.',
      ],
      features: [
        [
          { text: 'Idempotent imports. ', format: BOLD },
          { text: 'Every row carries a ' },
          { text: 'dedupeKey', format: CODE },
          { text: ', so replaying a failed batch never double-writes an order.' },
        ],
        [
          { text: 'Row-level locking. ', format: BOLD },
          { text: 'Writes take ' },
          { text: 'SELECT … FOR UPDATE SKIP LOCKED', format: CODE },
          { text: ', so concurrent imports queue instead of colliding.' },
        ],
        [
          { text: 'Audit trail. ', format: BOLD },
          {
            text: 'Each state change is appended with actor and before/after values, which is what finally retired the spreadsheet.',
          },
        ],
      ],
    },
    {
      title: 'Ledger API',
      slug: 'ledger-api',
      shortDescription:
        'Double-entry ledger service with idempotent transfers and replayable event history.',
      role: 'Backend engineer',
      startedAt: '2023-06-01',
      featuredRank: 2,
      displayOrder: 1,
      tech: ['TypeScript', 'Express', 'Postgres', 'Docker'].map((label) => ({ label })),
      repoUrl: 'https://github.com/abdullah/ledger-api',
      body: [
        'Money movement needs invariants you can prove. I designed a double-entry model where every transfer is a pair of rows, validated inside a serializable transaction.',
        'Idempotency keys make client retries safe. An append-only event log lets any account balance be rebuilt from history, which also makes reconciliation trivial.',
        'The service runs behind a queue worker and has been replayed from scratch in tests thousands of times without drift.',
      ],
      features: [
        [
          { text: 'Balanced transfers. ', format: BOLD },
          { text: 'A transfer is only committed when the debit and credit pair balance inside a ' },
          { text: 'SERIALIZABLE', format: CODE },
          { text: ' transaction.' },
        ],
        [
          { text: 'Idempotent retries. ', format: BOLD },
          { text: 'Requests carry an ' },
          { text: 'Idempotency-Key', format: CODE },
          { text: '; replays return the original result instead of moving money twice.' },
        ],
        [
          { text: 'Replayable history. ', format: BOLD },
          { text: 'An append-only ' },
          { text: 'ledger_events', format: CODE },
          { text: ' log rebuilds any balance from scratch, which made reconciliation a query.' },
        ],
      ],
    },
    {
      title: 'Field Notes',
      slug: 'field-notes',
      shortDescription:
        'A reading and note-taking app built around backlinks and full-text search.',
      role: 'Full-stack developer',
      startedAt: '2022-09-01',
      featuredRank: 3,
      displayOrder: 2,
      tech: ['React', 'Postgres', 'Full-text search'].map((label) => ({ label })),
      liveUrl: 'https://example.com',
      body: [
        'Most note apps punish you for writing before organizing. Field Notes flips that: write first, then link notes together.',
        'Postgres full-text search with a weighted vector handles ranking. Backlinks are computed with a recursive CTE, which keeps the data model simple.',
        'It is the project where I finally understood why query plans matter more than ORMs.',
      ],
      features: [
        [
          { text: 'Backlinks. ', format: BOLD },
          { text: 'Inbound links are computed from ' },
          { text: '[[wiki-links]]', format: CODE },
          { text: ' inside note bodies, so old notes resurface on their own.' },
        ],
        [
          { text: 'Fast search. ', format: BOLD },
          { text: 'A weighted ' },
          { text: 'tsvector', format: CODE },
          { text: ' keeps ranked search under 40ms across 12k notes.' },
        ],
      ],
    },
    {
      title: 'Deploy Tool',
      slug: 'deploy-tool',
      shortDescription:
        'A small CLI that turns Docker Compose deploys into repeatable, observable runs.',
      role: 'Developer',
      startedAt: '2021-04-01',
      displayOrder: 3,
      tech: ['Go', 'Docker', 'CI/CD'].map((label) => ({ label })),
      repoUrl: 'https://github.com/abdullah/deploy-tool',
      body: [
        'Deploys were a checklist in a wiki, and every run depended on who was on call.',
        'I turned that checklist into a CLI with preflight checks, health gates, and one-command rollback.',
        'Result: deploys went from a twenty-minute ritual to a repeatable two-minute run.',
      ],
      features: [
        [
          { text: 'Preflight checks. ', format: BOLD },
          { text: 'The CLI validates env, image tags, and migrations before touching ' },
          { text: 'docker compose up', format: CODE },
          { text: '.' },
        ],
      ],
    },
  ]

  const toSeedable = (project: (typeof projects)[number]) => {
    const { body, features, ...rest } = project as typeof project & { features?: Run[][] }
    return { ...rest, sections: projectSections({ ...project, body, features: features ?? [] }) }
  }

  for (const project of projects) {
    const found = await payload.find({
      collection: 'projects',
      where: { slug: { equals: project.slug } },
      limit: 1,
      overrideAccess: true,
    })
    if (found.docs[0]) {
      await payload.update({
        collection: 'projects',
        id: found.docs[0].id,
        data: { ...toSeedable(project), published: true } as any,
        overrideAccess: true,
      })
    } else {
      await payload.create({
        collection: 'projects',
        data: { ...toSeedable(project), published: true } as any,
        overrideAccess: true,
      })
    }
  }

  // 6b. Knowledge base content (education, experience, certifications, achievements, publications)
  const knowledge: {
    collection: 'work-experience' | 'education' | 'certifications' | 'achievements' | 'publications'
    rows: Record<string, unknown>[]
  }[] = [
    {
      collection: 'work-experience',
      rows: [
        {
          role: 'Freelance full-stack developer',
          organization: 'Self-employed',
          period: '2024 – present',
          location: 'Remote',
          summary: richText([
            'Build and maintain production web applications end to end: Postgres schemas, Express and Next.js APIs, React interfaces, and CI/CD.',
            'Recent work: an internal operations console handling 40k orders a year, and a double-entry ledger service with idempotent transfers.',
          ]),
        },
        {
          role: 'Backend engineer',
          organization: 'Product team (contract)',
          period: '2022 – 2024',
          location: 'Remote',
          summary: richText([
            'Owned API and data-layer work in TypeScript and Postgres, including migration planning and observability.',
          ]),
        },
      ],
    },
    {
      collection: 'education',
      rows: [
        {
          qualification: 'BSc Computer Science',
          institution: 'University of Engineering & Technology',
          period: '2021 – 2025',
          summary: richText([
            'Coursework in databases, distributed systems, and software engineering. Final project: a full-text search engine over lecture notes.',
          ]),
        },
      ],
    },
    {
      collection: 'certifications',
      rows: [
        {
          title: 'Meta Back-End Developer Professional Certificate',
          issuer: 'Meta (Coursera)',
          issuedAt: '2024',
          summary: 'Django, REST APIs, databases, and version control.',
        },
        {
          title: 'PostgreSQL for Developers',
          issuer: 'Coursera',
          issuedAt: '2023',
          summary: 'Query planning, indexing, and transaction isolation.',
        },
      ],
    },
    {
      collection: 'achievements',
      rows: [
        {
          title: 'Shipped an operations console that replaced spreadsheets for 40k orders a year',
          year: '2024',
          summary:
            'Returned roughly six hours a week to the operations team and became the single source of truth for order state.',
        },
        {
          title: 'Open-source contributions to Payload and Prisma ecosystems',
          year: '2025',
          summary: 'Small fixes and documentation improvements picked up upstream.',
        },
      ],
    },
    {
      collection: 'publications',
      rows: [
        {
          title: 'Idempotency is a product feature',
          venue: 'Personal engineering blog',
          year: '2026',
          summary:
            'Why designing for retries changes your API, your schema, and your on-call life.',
        },
      ],
    },
  ]

  for (const group of knowledge) {
    const existing = await payload.find({
      collection: group.collection as never,
      limit: 1,
      overrideAccess: true,
    })

    if (existing.totalDocs > 0) continue

    for (const [index, row] of group.rows.entries()) {
      await payload.create({
        collection: group.collection as never,
        data: { ...row, order: index, visible: true } as never,
        overrideAccess: true,
      })
    }
    payload.logger.info(`seeded ${group.collection} (${group.rows.length})`)
  }

  // 7. Posts
  const posts = [
    {
      title: 'Designing a content model that survives contact with reality',
      slug: 'content-model',
      excerpt:
        'Why a singleton settings row plus small, ordered content tables beats one giant page document.',
      publishedAt: '2026-11-20T10:00:00.000Z',
      tags: ['Architecture', 'Postgres'].map((label) => ({ label })),
      sections: [
        {
          heading: 'The hardcoded start',
          body: richText([
            'The first version of a portfolio is usually hardcoded. The second version usually overcorrects into a generic page builder.',
          ]),
        },
        {
          heading: 'The middle ground',
          body: richText([
            'The middle ground is a singleton for "about me" content and small tables for anything repeatable: skills, timeline entries, now items, gallery shots. Each row is validated, orderable, and independently hideable.',
          ]),
        },
        {
          heading: 'Keeping the admin honest',
          body: richText([
            'This keeps the admin honest. You cannot accidentally delete a schema, and you can still reorder the homepage without a deploy.',
          ]),
        },
      ],
    },
    {
      title: 'Idempotency is a product feature',
      slug: 'idempotency-is-a-product-feature',
      excerpt:
        'Retries are inevitable. Designing for them changes your API, your schema, and your on-call life.',
      publishedAt: '2026-10-02T10:00:00.000Z',
      tags: ['Backend', 'Postgres'].map((label) => ({ label })),
      sections: [
        {
          heading: 'Where retries come from',
          body: richText([
            'Users double-click. Networks drop responses. Queue workers retry. If your write endpoint is not idempotent, all three become bugs.',
          ]),
        },
        {
          heading: 'The key and the constraint',
          body: richText([
            'An idempotency key plus a unique constraint turns retries into no-ops. The cost is one extra table and a decision about replay windows.',
          ]),
        },
        {
          heading: 'The payoff',
          body: richText([
            'The payoff is that you stop debugging duplicates and start trusting your pipeline.',
          ]),
        },
      ],
    },
  ]

  for (const post of posts) {
    const found = await payload.find({
      collection: 'posts',
      where: { slug: { equals: post.slug } },
      limit: 1,
      overrideAccess: true,
    })
    if (found.docs[0]) {
      await payload.update({
        collection: 'posts',
        id: found.docs[0].id,
        data: { ...post, published: true } as any,
        overrideAccess: true,
      })
    } else {
      await payload.create({
        collection: 'posts',
        data: { ...post, published: true } as any,
        overrideAccess: true,
      })
    }
  }

  // 8. One approved recommendation for social proof
  const recommendationCount = await payload.find({
    collection: 'recommendations',
    limit: 1,
    overrideAccess: true,
  })
  if (recommendationCount.totalDocs === 0) {
    const author = await createIfEmpty(payload, 'recommendation-authors', {
      provider: 'github',
      providerId: 'seed-1',
      displayName: 'Sam Rivera',
      username: 'samrivera',
      avatarUrl: 'https://avatars.githubusercontent.com/u/1?v=4',
      profileUrl: 'https://github.com/samrivera',
      verifiedAt: new Date().toISOString(),
    })

    await payload.create({
      collection: 'recommendations',
      data: {
        author: author.id,
        comment:
          'Abdullah is the engineer you want on the hard parts. He turned a fragile reconciliation process into something the team trusts, and he documented every decision along the way.',
        status: 'approved',
      } as any,
      overrideAccess: true,
    })
  }

  payload.logger.info('Seed complete.')
  process.exit(0)
}

seed().catch((error) => {
  console.error(error)
  process.exit(1)
})
