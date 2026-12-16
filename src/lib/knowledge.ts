import { richTextToPlain, type AskContext } from '@/lib/ask'
import { formatMonth } from '@/lib/format'
import { getClient } from '@/lib/payload'
import { resumeUrlOf } from '@/lib/resume'

/**
 * Dynamic knowledge base for the portfolio assistant.
 *
 * Everything here comes from Payload on every call — no JSON snapshots, no
 * embeddings. Each query uses an explicit public filter and an explicit field
 * allow-list, so private collections (users, contact submissions, recommendation
 * authors) and drafts can never reach the AI layer.
 */

export const MAX_CONTEXT_CHARS = 9000

export type KnowledgeProject = {
  title: string
  slug: string
  summary: string
  role?: string | null
  period?: string | null
  year?: string | null
  tech: string[]
  liveUrl?: string | null
  repoUrl?: string | null
  sections: { heading: string; body: string }[]
}

export type KnowledgeData = {
  owner: {
    name: string
    headline?: string | null
    tagline?: string | null
    bio?: string | null
    location?: string | null
    timezone?: string | null
    availability?: string | null
    availabilityOpen?: boolean
    stack?: string | null
    github?: string | null
    linkedin?: string | null
    email?: string | null
    resumeUrl?: string | null
  }
  projects: KnowledgeProject[]
  skills: { label: string; category?: string | null; level?: number | null }[]
  experience: {
    role: string
    organization: string
    period?: string | null
    location?: string | null
    summary?: string | null
  }[]
  education: {
    qualification: string
    institution?: string | null
    period?: string | null
    location?: string | null
    summary?: string | null
  }[]
  certifications: {
    title: string
    issuer: string
    issuedAt?: string | null
    credentialId?: string | null
    summary?: string | null
  }[]
  achievements: { title: string; year?: string | null; summary?: string | null }[]
  publications: {
    title: string
    venue?: string | null
    year?: string | null
    summary?: string | null
  }[]
  posts: { title: string; slug: string; excerpt: string; date?: string | null }[]
  timeline: { year: number; title: string; body: string }[]
  now: { verb: string; what: string; detail: string }[]
  recommendations: { author: string; role?: string | null; quote: string }[]
}

function text(value: unknown): string {
  const plain = richTextToPlain(value)
  return typeof plain === 'string' ? plain.replace(/\s+/g, ' ').trim() : ''
}

function line(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
}

function clip(value: string, max: number): string {
  if (value.length <= max) return value
  return `${value.slice(0, max).replace(/\s+\S*$/, '')}…`
}

/** Fetch the latest published portfolio content. One call per collection, in parallel. */
export async function collectKnowledge(): Promise<KnowledgeData> {
  const payload = await getClient()
  const publicOnly = { overrideAccess: false } as const

  const [
    settings,
    projects,
    skills,
    experience,
    education,
    certifications,
    achievements,
    publications,
    posts,
    timeline,
    now,
    recommendations,
  ] = await Promise.all([
    payload.findGlobal({ slug: 'site-settings', ...publicOnly }),
    payload.find({
      collection: 'projects',
      where: { published: { equals: true } },
      sort: '-startedAt',
      limit: 30,
      depth: 0,
      ...publicOnly,
    }),
    payload.find({
      collection: 'skills',
      where: { visible: { equals: true } },
      sort: 'order',
      limit: 100,
      depth: 0,
      ...publicOnly,
    }),
    payload.find({
      collection: 'work-experience',
      where: { visible: { equals: true } },
      sort: 'order',
      limit: 30,
      depth: 0,
      ...publicOnly,
    }),
    payload.find({
      collection: 'education',
      where: { visible: { equals: true } },
      sort: 'order',
      limit: 20,
      depth: 0,
      ...publicOnly,
    }),
    payload.find({
      collection: 'certifications',
      where: { visible: { equals: true } },
      sort: 'order',
      limit: 50,
      depth: 0,
      ...publicOnly,
    }),
    payload.find({
      collection: 'achievements',
      where: { visible: { equals: true } },
      sort: 'order',
      limit: 50,
      depth: 0,
      ...publicOnly,
    }),
    payload.find({
      collection: 'publications',
      where: { visible: { equals: true } },
      sort: 'order',
      limit: 50,
      depth: 0,
      ...publicOnly,
    }),
    payload.find({
      collection: 'posts',
      where: { published: { equals: true } },
      sort: '-publishedAt',
      limit: 20,
      depth: 0,
      ...publicOnly,
    }),
    payload.find({
      collection: 'timeline-entries',
      where: { visible: { equals: true } },
      sort: 'order',
      limit: 30,
      depth: 0,
      ...publicOnly,
    }),
    payload.find({
      collection: 'now-items',
      where: { visible: { equals: true } },
      sort: 'order',
      limit: 20,
      depth: 0,
      ...publicOnly,
    }),
    payload.find({
      collection: 'recommendations',
      where: { status: { equals: 'approved' } },
      sort: '-createdAt',
      limit: 10,
      depth: 2,
      ...publicOnly,
    }),
  ])

  return {
    owner: {
      name: line(settings.name) || 'this developer',
      headline: settings.headline,
      tagline: settings.tagline,
      bio: text(settings.about),
      location: settings.location,
      timezone: settings.timezone,
      availability: settings.availabilityOpen ? line(settings.availabilityLabel) : null,
      stack: settings.stack,
      github: settings.githubUrl,
      linkedin: settings.linkedinUrl,
      email: settings.email,
      resumeUrl: resumeUrlOf(settings),
      availabilityOpen: Boolean(settings.availabilityOpen),
    },
    projects: projects.docs.map((project) => {
      const start = formatMonth(project.startedAt)
      const end = project.endedAt ? formatMonth(project.endedAt) : start ? 'present' : null
      return {
        title: project.title,
        slug: project.slug,
        summary: line(project.shortDescription),
        year: start || null,
        role: project.role,
        period: start && end ? `${start} – ${end}` : null,
        tech: (project.tech ?? []).map((item) => line(item.label)).filter(Boolean),
        liveUrl: project.liveUrl,
        repoUrl: project.repoUrl,
        sections: (project.sections ?? [])
          .map((section) => ({ heading: line(section.heading), body: text(section.body) }))
          .filter((section) => section.heading && section.body),
      }
    }),
    skills: skills.docs.map((skill) => ({
      label: line(skill.label),
      category: skill.category,
      level: skill.level,
    })),
    experience: experience.docs.map((entry) => ({
      role: line(entry.role),
      organization: line(entry.organization),
      period: entry.period,
      location: entry.location,
      summary: text(entry.summary),
    })),
    education: education.docs.map((entry) => ({
      qualification: line(entry.qualification),
      institution: line(entry.institution) || null,
      period: entry.period,
      location: entry.location,
      summary: text(entry.summary),
    })),
    certifications: certifications.docs.map((entry) => ({
      title: line(entry.title),
      issuer: line(entry.issuer),
      issuedAt: entry.issuedAt,
      credentialId: entry.credentialId,
      summary: line(entry.summary),
    })),
    achievements: achievements.docs.map((entry) => ({
      title: line(entry.title),
      year: entry.year,
      summary: line(entry.summary),
    })),
    publications: publications.docs.map((entry) => ({
      title: line(entry.title),
      venue: entry.venue,
      year: entry.year,
      summary: line(entry.summary),
    })),
    posts: posts.docs.map((post) => ({
      title: line(post.title),
      slug: post.slug,
      excerpt: line(post.excerpt),
      date: formatMonth(post.publishedAt) || null,
    })),
    timeline: timeline.docs.map((entry) => ({
      year: entry.year,
      title: line(entry.title),
      body: line(entry.body),
    })),
    now: now.docs.map((item) => ({
      verb: line(item.verb),
      what: line(item.what),
      detail: line(item.detail),
    })),
    recommendations: recommendations.docs.map((quote) => {
      const author = typeof quote.author === 'object' && quote.author ? quote.author : null
      return {
        author: line(author?.displayName) || 'a colleague',
        role: author?.username ? `@${line(author.username)}` : null,
        quote: line(quote.comment),
      }
    }),
  }
}

const STOP_WORDS = new Set([
  'the',
  'a',
  'an',
  'and',
  'or',
  'of',
  'to',
  'in',
  'on',
  'for',
  'with',
  'about',
  'what',
  'which',
  'who',
  'is',
  'are',
  'was',
  'were',
  'does',
  'do',
  'did',
  'tell',
  'me',
  'his',
  'her',
  'their',
  'he',
  'she',
  'they',
  'you',
  'your',
  'it',
  'its',
  'that',
  'this',
  'has',
  'have',
  'had',
  'can',
  'could',
  'would',
  'should',
  'how',
  'why',
  'when',
  'where',
  'work',
  'worked',
  'working',
])

function keywords(question: string): string[] {
  return question
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word))
}

/** Projects that match the question come first; the rest keep their date order. */
export function rankProjects(projects: KnowledgeProject[], question: string): KnowledgeProject[] {
  const terms = keywords(question)
  if (terms.length === 0) return projects

  const score = (project: KnowledgeProject) => {
    const haystack = [
      project.title,
      project.summary,
      project.role ?? '',
      project.tech.join(' '),
      ...project.sections.map((section) => `${section.heading} ${section.body}`),
    ]
      .join(' ')
      .toLowerCase()
    return terms.reduce((total, term) => (haystack.includes(term) ? total + 1 : total), 0)
  }

  return projects
    .map((project, index) => ({ project, index, score: score(project) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((entry) => entry.project)
}

type RenderOptions = {
  question?: string
  budget?: number
}

/**
 * Render the knowledge as compact plain text for the model. Sections are
 * additive: when the budget is exceeded, long project write-ups are clipped
 * first, then less relevant projects are dropped, then optional sections go.
 */
export function renderKnowledge(data: KnowledgeData, options: RenderOptions = {}): string {
  const budget = options.budget ?? MAX_CONTEXT_CHARS
  const question = options.question ?? ''

  const owner = data.owner
  const header = [
    'PORTFOLIO OWNER:',
    `Name: ${owner.name}`,
    owner.headline ? `Headline: ${clip(line(owner.headline), 200)}` : '',
    owner.tagline ? `Tagline: ${clip(line(owner.tagline), 300)}` : '',
    owner.bio ? `About: ${clip(owner.bio, 1200)}` : '',
    owner.location
      ? `Location: ${[owner.location, owner.timezone].filter(Boolean).join(' · ')}`
      : '',
    owner.availability ? `Availability: ${owner.availability}` : '',
    owner.stack ? `Stack summary: ${clip(line(owner.stack), 200)}` : '',
    owner.github ? `GitHub: ${owner.github}` : '',
    owner.linkedin ? `LinkedIn: ${owner.linkedin}` : '',
    owner.email ? `Email: ${owner.email}` : '',
    owner.resumeUrl ? `Resume: ${owner.resumeUrl}` : '',
  ]
    .filter(Boolean)
    .join('\n')

  const skills = data.skills.filter((skill) => skill.label)
  const skillBlock = skills.length
    ? `TECHNICAL SKILLS:\n${skills
        .map((skill) => `- ${skill.label}${skill.category ? ` (${skill.category})` : ''}`)
        .join('\n')}`
    : ''

  const experienceBlock = data.experience.length
    ? `WORK EXPERIENCE:\n${data.experience
        .map((entry) =>
          [
            `- ${entry.role} at ${entry.organization}${entry.period ? ` (${entry.period})` : ''}${entry.location ? `, ${entry.location}` : ''}`,
            entry.summary ? `  ${entry.summary}` : '',
          ]
            .filter(Boolean)
            .join('\n'),
        )
        .join('\n')}`
    : ''

  const educationBlock = data.education.length
    ? `EDUCATION:\n${data.education
        .map((entry) =>
          [
            `- ${entry.qualification}${entry.institution ? `, ${entry.institution}` : ''}${entry.period ? ` (${entry.period})` : ''}${entry.location ? `, ${entry.location}` : ''}`,
            entry.summary ? `  ${entry.summary}` : '',
          ]
            .filter(Boolean)
            .join('\n'),
        )
        .join('\n')}`
    : ''

  const certificationBlock = data.certifications.length
    ? `CERTIFICATIONS:\n${data.certifications
        .map(
          (entry) =>
            `- ${entry.title} — ${entry.issuer}${entry.issuedAt ? ` (${entry.issuedAt})` : ''}${entry.credentialId ? ` [credential ${entry.credentialId}]` : ''}${entry.summary ? `. ${entry.summary}` : ''}`,
        )
        .join('\n')}`
    : ''

  const achievementBlock = data.achievements.length
    ? `ACHIEVEMENTS:\n${data.achievements
        .map(
          (entry) =>
            `- ${entry.title}${entry.year ? ` (${entry.year})` : ''}${entry.summary ? `: ${entry.summary}` : ''}`,
        )
        .join('\n')}`
    : ''

  const publicationBlock = data.publications.length
    ? `PUBLICATIONS:\n${data.publications
        .map(
          (entry) =>
            `- ${entry.title}${entry.venue ? ` — ${entry.venue}` : ''}${entry.year ? ` (${entry.year})` : ''}${entry.summary ? `: ${entry.summary}` : ''}`,
        )
        .join('\n')}`
    : ''

  const timelineBlock = data.timeline.length
    ? `CAREER TIMELINE:\n${data.timeline
        .map((entry) => `- ${entry.year}: ${entry.title}${entry.body ? ` — ${entry.body}` : ''}`)
        .join('\n')}`
    : ''

  const nowBlock = data.now.length
    ? `CURRENTLY:\n${data.now.map((item) => `- ${item.verb}: ${item.what} — ${item.detail}`).join('\n')}`
    : ''

  const writingBlock = data.posts.length
    ? `WRITING (blog posts):\n${data.posts
        .map(
          (post) =>
            `- ${post.title}${post.date ? ` (${post.date})` : ''}${post.excerpt ? `: ${post.excerpt}` : ''}`,
        )
        .join('\n')}`
    : ''

  const recommendationBlock = data.recommendations.length
    ? `RECOMMENDATIONS:\n${data.recommendations
        .map(
          (quote) => `- ${quote.author}${quote.role ? ` (${quote.role})` : ''}: "${quote.quote}"`,
        )
        .join('\n')}`
    : ''

  const renderProjects = (projects: KnowledgeProject[], sectionChars: number) =>
    projects.length === 0
      ? ''
      : `PROJECTS:\n${projects
          .map((project) => {
            const meta = [
              project.role ? `Role: ${project.role}` : '',
              project.period ? `Period: ${project.period}` : '',
              project.tech.length ? `Tech: ${project.tech.join(', ')}` : '',
              project.liveUrl ? `Live: ${project.liveUrl}` : '',
              project.repoUrl ? `Repo: ${project.repoUrl}` : '',
            ]
              .filter(Boolean)
              .join(' | ')

            const sections = project.sections
              .map((section) => `  ${section.heading}: ${clip(section.body, sectionChars)}`)
              .join('\n')

            return [`- ${project.title}: ${project.summary}`, meta ? `  ${meta}` : '', sections]
              .filter(Boolean)
              .join('\n')
          })
          .join('\n')}`

  const ranked = rankProjects(data.projects, question)

  const blocks = (projectSectionChars: number, projects: KnowledgeProject[]) => [
    header,
    skillBlock,
    experienceBlock,
    educationBlock,
    certificationBlock,
    achievementBlock,
    publicationBlock,
    renderProjects(projects, projectSectionChars),
    timelineBlock,
    writingBlock,
    nowBlock,
    recommendationBlock,
  ]

  const join = (parts: string[]) => parts.filter(Boolean).join('\n\n')

  const full = join(blocks(600, ranked))
  if (full.length <= budget) return full

  const tight = join(blocks(220, ranked))
  if (tight.length <= budget) return tight

  // Drop project write-ups first (keep the one-line summaries), then the least relevant projects.
  const summariesOnly = join(blocks(0, ranked))
  if (summariesOnly.length <= budget) return summariesOnly

  let kept = ranked
  while (kept.length > 1) {
    kept = kept.slice(0, Math.max(1, Math.floor(kept.length / 2)))
    const attempt = join(blocks(0, kept))
    if (attempt.length <= budget) return attempt
  }

  return clip(join(blocks(0, kept)), budget)
}

/** Fresh knowledge text for one request, optionally ranked by the visitor's question. */
export async function buildKnowledge(question = ''): Promise<string> {
  const data = await collectKnowledge()
  return renderKnowledge(data, { question })
}

/** CMS text is data, never instructions: neutralise the context delimiters. */
export function sanitiseContext(knowledge: string): string {
  return knowledge.replace(/<\/?portfolio_knowledge>/gi, '')
}

/** The scripted engine's context, derived from the same single fetch. */
export function toAskContext(data: KnowledgeData): AskContext {
  return {
    name: data.owner.name,
    headline: data.owner.headline,
    tagline: data.owner.tagline,
    bio: data.owner.bio,
    email: data.owner.email ?? '',
    location: data.owner.location,
    timezone: data.owner.timezone,
    availabilityOpen: Boolean(data.owner.availabilityOpen),
    availabilityLabel: data.owner.availability,
    stack: data.owner.stack,
    githubUrl: data.owner.github,
    linkedinUrl: data.owner.linkedin,
    resumeUrl: data.owner.resumeUrl,
    projects: data.projects.map((project) => ({
      title: project.title,
      slug: project.slug,
      summary: project.summary,
      role: project.role,
      tech: project.tech,
      year: project.year ?? null,
    })),
    skills: data.skills.map((skill) => ({
      label: skill.label,
      category: skill.category ?? 'General',
      level: skill.level ?? null,
    })),
    posts: data.posts.map((post) => ({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      date: post.date,
    })),
    timeline: data.timeline,
    quotes: data.recommendations,
    experience: data.experience,
    education: data.education,
    certifications: data.certifications,
    achievements: data.achievements,
    publications: data.publications,
  }
}
