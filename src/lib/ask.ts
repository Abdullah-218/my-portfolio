/**
 * Answers questions using only the content that lives in this site's CMS.
 * Nothing here talks to a model: matching is keyword based, and anything the
 * site does not know gets a deliberately useless (but friendly) reply.
 */

export type AskProject = {
  title: string
  slug: string
  summary: string
  role?: string | null
  tech: string[]
  year?: string | null
}

export type AskPost = { title: string; slug: string; excerpt: string; date?: string | null }

export type AskSkill = { label: string; category: string; level?: number | null }

export type AskTimelineEntry = { year: number; title: string; body: string }

export type AskQuote = { author: string; role?: string | null; quote: string }

export type AskExperience = {
  role: string
  organization: string
  period?: string | null
  location?: string | null
  summary?: string | null
}

export type AskEducation = {
  qualification: string
  institution?: string | null
  period?: string | null
  location?: string | null
  summary?: string | null
}

export type AskCertification = {
  title: string
  issuer: string
  issuedAt?: string | null
  credentialId?: string | null
  summary?: string | null
}

export type AskAchievement = { title: string; year?: string | null; summary?: string | null }

export type AskPublication = {
  title: string
  venue?: string | null
  year?: string | null
  summary?: string | null
}

export type AskContext = {
  name: string
  headline?: string | null
  tagline?: string | null
  bio?: string | null
  email: string
  location?: string | null
  timezone?: string | null
  availabilityOpen: boolean
  availabilityLabel?: string | null
  stack?: string | null
  githubUrl?: string | null
  linkedinUrl?: string | null
  resumeUrl?: string | null
  projects: AskProject[]
  skills: AskSkill[]
  posts: AskPost[]
  timeline: AskTimelineEntry[]
  quotes: AskQuote[]
  experience?: AskExperience[]
  education?: AskEducation[]
  certifications?: AskCertification[]
  achievements?: AskAchievement[]
  publications?: AskPublication[]
}

/** Used when a question is outside the site's content. Never answers the question. */
const WITTY = [
  "That's outside the repo. My whole knowledge base is one developer, and he is standing right here.",
  '404: that topic is not in the source tree. Try `ls ~/projects`.',
  "I'd guess, but guessing is what shipped bugs are made of. Ask me about the stack or the work.",
  "I'm a portfolio, not an oracle. My index covers exactly one person.",
  'Not in `site-settings`, so on the record: no comment.',
  'My training data is one resume and a pile of opinions about Postgres schemas.',
  'Wrong terminal. I only answer questions whose answers are already in this site.',
  'I could answer that, but then I would have to admit it is not in the CMS.',
  'That question has been rejected by the schema. Try projects, stack, availability, or contact.',
  'Ask me about Abdullah and I am unstoppable. Anything else and I am a blinking cursor.',
]

/** Phrases that mean the visitor is only being polite, not asking about content. */
const GREETING = /^(hi|hey|hello|yo|sup|hola|howdy|good (morning|afternoon|evening))\b/i
const THANKS = /\b(thanks|thank you|thx|cheers|appreciate it)\b/i

export function pickWitty(random = Math.random): string {
  return WITTY[Math.floor(random() * WITTY.length)] ?? WITTY[0]
}

export function wittyCount(): number {
  return WITTY.length
}

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Word-boundary match so "who are you" cannot fire on an unrelated "you" substring. */
function says(question: string, ...terms: string[]): boolean {
  return terms.some((term) => {
    const pattern = term.includes(' ')
      ? new RegExp(`(^|[^a-z0-9])${escapeRegex(term)}([^a-z0-9]|$)`, 'i')
      : new RegExp(`\\b${escapeRegex(term)}\\b`, 'i')
    return pattern.test(question)
  })
}

/** Collapses Payload rich text into one plain-text blob for quoting back. */
export function richTextToPlain(value: unknown): string {
  const parts: string[] = []
  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object') return
    const record = node as Record<string, unknown>
    if (typeof record.text === 'string') parts.push(record.text)
    if (Array.isArray(record.children)) record.children.forEach(walk)
    if (Array.isArray(record.root)) record.root.forEach(walk)
    if (record.root && !Array.isArray(record.root)) walk(record.root)
  }
  walk(value)
  return parts.join(' ').replace(/\s+/g, ' ').trim()
}

const firstSentence = (text: string, max = 240) => {
  const sentence = text.split(/(?<=[.!?])\s/)[0] ?? text
  const value = sentence.length > max ? `${sentence.slice(0, max - 1).trimEnd()}…` : sentence
  return value
}

const list = (items: string[], limit: number) => items.slice(0, limit).join(' · ')

function projectReply(project: AskProject): string {
  const bits = [
    project.role ? `${project.role}${project.year ? `, ${project.year}` : ''}` : project.year,
    project.tech.length ? project.tech.join(' / ') : null,
  ].filter(Boolean)
  return `${project.title} — ${project.summary}${bits.length ? ` (${bits.join(' · ')})` : ''} → /projects/${project.slug}`
}

function recentProject(ctx: AskContext): AskProject | undefined {
  return ctx.projects[0]
}

const DIRECTORIES = {
  projects: ['projects', 'project', 'work'],
  skills: ['skills', 'skill'],
  blog: ['blog', 'blogs', 'post', 'posts', 'writing'],
  recommendations: ['recommendations', 'recommendation', 'references', 'testimonials'],
  about: ['about', 'bio'],
  timeline: ['timeline', 'experience'],
  contact: ['contact'],
} as const

type Directory = keyof typeof DIRECTORIES

function resolveDirectory(input: string): Directory | null {
  const path = input
    .trim()
    .replace(/^[$>]\s*/, '')
    .replace(/^~?\//, '')
    .replace(/\/+$/, '')
    .toLowerCase()

  if (!path || path === '.' || path === '~') return null

  for (const [directory, aliases] of Object.entries(DIRECTORIES)) {
    if ((aliases as readonly string[]).includes(path)) return directory as Directory
  }
  return null
}

/** Where `cd` lands for each directory; several names share one page. */
const ROUTES: Record<Directory, { href: string; label: string }> = {
  projects: { href: '/projects', label: '~/projects' },
  skills: { href: '/about', label: '~/about' },
  blog: { href: '/blog', label: '~/blog' },
  recommendations: { href: '/recommendations', label: '~/recommendations' },
  about: { href: '/about', label: '~/about' },
  timeline: { href: '/about', label: '~/about' },
  contact: { href: '/contact', label: '~/contact' },
}

const HOME = { href: '/', label: '~/' }

export type CdTarget = { href: string; label: string }

function resolveCd(input: string, ctx: AskContext): { target?: CdTarget; error?: string } {
  const raw = input.trim()
  const path = raw
    .replace(/^[$>]\s*/, '')
    .replace(/^~?\//, '')
    .replace(/\/+$/, '')
    .toLowerCase()

  if (
    !path ||
    path === '.' ||
    path === '..' ||
    path === '~' ||
    path === 'home' ||
    path === 'root'
  ) {
    return { target: HOME }
  }

  const [head, ...tail] = path.split('/').filter(Boolean)
  const slug = tail.join('/')

  if (head === 'projects' && slug) {
    return ctx.projects.some((project) => project.slug === slug)
      ? { target: { href: `/projects/${slug}`, label: `~/projects/${slug}` } }
      : { error: `cd: projects/${slug}: no such project.` }
  }
  if ((head === 'blog' || head === 'posts') && slug) {
    return ctx.posts.some((post) => post.slug === slug)
      ? { target: { href: `/blog/${slug}`, label: `~/blog/${slug}` } }
      : { error: `cd: blog/${slug}: no such post.` }
  }

  const directory = resolveDirectory(head ?? '')
  if (!directory) {
    return {
      error: `cd: ${raw || path}: no such directory. Try projects, blog, about, contact, skills, timeline, recommendations.`,
    }
  }
  if (slug) return { error: `cd: ${path}: not a directory.` }
  return { target: ROUTES[directory] }
}

const CD = /^cd\b\s*(.*)$/i

/** Hardcoded route for a successful `cd` command — the terminal navigates after typing it. */
export function cdTarget(question: string, ctx: AskContext): string | null {
  const command = CD.exec(question.trim())
  if (!command) return null
  return resolveCd(command[1] ?? '', ctx).target?.href ?? null
}

function listProjects(ctx: AskContext): string {
  if (!ctx.projects.length) return 'projects/ is empty — nothing published yet.'
  const rows = ctx.projects.map(
    (project, index) =>
      `[${index + 1}] ${project.title}${project.role ? ` — ${project.role}` : ''}${project.year ? ` · ${project.year}` : ''}`,
  )
  return `projects/ (${ctx.projects.length})\n${rows.join('\n')}\n→ /projects`
}

function listSkills(ctx: AskContext): string {
  if (!ctx.skills.length) return 'skills/ is empty — add rows in the Skills collection.'
  const grouped = new Map<string, string[]>()
  for (const skill of ctx.skills) {
    const row = `${skill.label}${typeof skill.level === 'number' ? ` (${skill.level})` : ''}`
    grouped.set(skill.category, [...(grouped.get(skill.category) ?? []), row])
  }
  const rows = Array.from(grouped, ([category, items]) => `${category}: ${items.join(' · ')}`)
  return `skills/ (${ctx.skills.length}) — from the Skills collection\n${rows.join('\n')}`
}

function listPosts(ctx: AskContext): string {
  if (!ctx.posts.length) return 'blog/ is empty — nothing published yet.'
  const rows = ctx.posts.map(
    (post, index) => `[${index + 1}] ${post.title}${post.date ? ` — ${post.date}` : ''}`,
  )
  return `blog/ (${ctx.posts.length})\n${rows.join('\n')}\n→ /blog`
}

function listQuotes(ctx: AskContext): string {
  if (!ctx.quotes.length) return 'recommendations/ is empty — none approved yet.'
  const rows = ctx.quotes.map(
    (quote, index) =>
      `[${index + 1}] ${quote.author}${quote.role ? ` (${quote.role})` : ''} — “${firstSentence(quote.quote, 70)}”`,
  )
  return `recommendations/ (${ctx.quotes.length})\n${rows.join('\n')}\n→ /recommendations`
}

function listTimeline(ctx: AskContext): string {
  if (!ctx.timeline.length) return 'timeline/ is empty.'
  const rows = ctx.timeline.map((entry) => `${entry.year} ${entry.title}`)
  return `timeline/ (${ctx.timeline.length})\n${rows.join('\n')}\n→ /about`
}

function listEducation(ctx: AskContext): string {
  const rows = ctx.education ?? []
  if (!rows.length) return 'education/ is empty — no education listed yet.'
  return `education/ (${rows.length})\n${rows
    .map((entry, index) => {
      const details = [
        `  ${entry.qualification}${entry.institution ? ` — ${entry.institution}` : ''}${entry.period ? ` (${entry.period})` : ''}`,
        entry.location ? `  Location: ${entry.location}` : '',
        entry.summary ? `  ${entry.summary}` : '',
      ].filter(Boolean)
      return `[${index + 1}] ${details.join('\n')}`
    })
    .join('\n')}`
}

function listMilestones(ctx: AskContext): string {
  const achievements = ctx.achievements ?? []
  const certifications = ctx.certifications ?? []
  if (!achievements.length && !certifications.length) {
    return 'milestones/ is empty — no achievements or certifications listed yet.'
  }

  const sections = [
    achievements.length
      ? `ACHIEVEMENTS:\n${achievements
          .map(
            (entry) =>
              `- ${entry.title}${entry.year ? ` (${entry.year})` : ''}${entry.summary ? ` — ${entry.summary}` : ''}`,
          )
          .join('\n')}`
      : '',
    certifications.length
      ? `CERTIFICATIONS:\n${certifications
          .map(
            (entry) =>
              `- ${entry.title} — ${entry.issuer}${entry.issuedAt ? ` (${entry.issuedAt})` : ''}${entry.credentialId ? ` · ID ${entry.credentialId}` : ''}${entry.summary ? `. ${entry.summary}` : ''}`,
          )
          .join('\n')}`
      : '',
  ].filter(Boolean)
  return `milestones/ (${achievements.length + certifications.length})\n${sections.join('\n')}`
}

function listResearch(ctx: AskContext): string {
  if (!ctx.publications?.length) return 'research/ is empty — no research listed yet.'
  const rows = ctx.publications.map(
    (entry, index) =>
      `[${index + 1}] ${entry.title}${entry.venue ? ` — ${entry.venue}` : ''}${entry.year ? ` (${entry.year})` : ''}`,
  )
  return `research/ (${ctx.publications.length})\n${rows.join('\n')}`
}

function normaliseKnowledgePath(path: string): string {
  return path
    .trim()
    .replace(/^[$>]\s*/, '')
    .replace(/^~?\//, '')
    .replace(/\/+$/, '')
    .toLowerCase()
}

function listRoot(ctx: AskContext): string {
  const count = (n: number) => `${n} entr${n === 1 ? 'y' : 'ies'}`
  return [
    '~/',
    `projects/          ${count(ctx.projects.length)}`,
    `skills/            ${count(ctx.skills.length)}`,
    `blog/              ${count(ctx.posts.length)}`,
    `recommendations/   ${count(ctx.quotes.length)}`,
    `education/         ${count(ctx.education?.length ?? 0)}`,
    `milestones/        ${count((ctx.achievements?.length ?? 0) + (ctx.certifications?.length ?? 0))}`,
    `research/          ${count(ctx.publications?.length ?? 0)}`,
    'about.md           bio · timeline · now',
    'contact.txt        email · location · status',
    '→ ls projects/ · ls ~/research · cat ~/education · cat ~/milestones',
  ].join('\n')
}

function runList(directory: Directory | null, ctx: AskContext): string {
  switch (directory) {
    case 'projects':
      return listProjects(ctx)
    case 'skills':
      return listSkills(ctx)
    case 'blog':
      return listPosts(ctx)
    case 'recommendations':
      return listQuotes(ctx)
    case 'timeline':
      return listTimeline(ctx)
    case 'about':
      return `${ctx.bio ? firstSentence(ctx.bio, 260) : (ctx.tagline ?? 'Nothing written yet.')}\n→ /about`
    case 'contact':
      return `email     ${ctx.email}\nlocation  ${[ctx.location, ctx.timezone].filter(Boolean).join(' · ') || 'not set'}\nstatus    ${ctx.availabilityOpen ? (ctx.availabilityLabel ?? 'available') : 'not open right now'}\n→ /contact`
    default:
      return listRoot(ctx)
  }
}

function runCat(path: string, ctx: AskContext): string {
  const [head, slug] = path
    .trim()
    .replace(/^[$>]\s*/, '')
    .replace(/^~?\//, '')
    .replace(/\/+$/, '')
    .toLowerCase()
    .split('/')

  if (head === 'projects' && slug) {
    const project = ctx.projects.find((item) => item.slug === slug)
    return project ? projectReply(project) : `cat: projects/${slug}: No such project.`
  }
  if (head === 'blog' && slug) {
    const post = ctx.posts.find((item) => item.slug === slug)
    return post
      ? `${post.title}${post.date ? ` (${post.date})` : ''} — ${post.excerpt} → /blog/${post.slug}`
      : `cat: blog/${slug}: No such post.`
  }

  const directory = resolveDirectory(head ?? '')
  if (directory === 'about' || directory === 'contact') return runList(directory, ctx)
  if (head === 'education') return listEducation(ctx)
  if (head === 'milestones') return listMilestones(ctx)
  return `cat: ${path.trim()}: No such file. Try \`ls\`.`
}

const HELP = [
  'commands: ls · ls projects/ · ls skills/ · ls blog/ · ls recommendations/ · ls timeline/ · ls ~/research',
  'cat about · cat contact · cat ~/education · cat ~/milestones · cat projects/<slug> · cat blog/<slug>',
  'cd projects · cd blog · cd about · cd skills · cd timeline · cd recommendations',
  'or just ask a question in plain English.',
].join('\n')

export type Topic =
  | 'greeting'
  | 'thanks'
  | 'project'
  | 'recent'
  | 'availability'
  | 'contact'
  | 'stack'
  | 'projects'
  | 'blog'
  | 'timeline'
  | 'recommendations'
  | 'location'
  | 'about'
  | 'site'
  | 'education'
  | 'experience'
  | 'certifications'
  | 'achievements'
  | 'publications'

export type Intent = { topic: Topic; project?: AskProject }

const COMMAND = /^(ls|ll|dir|cat|help|man|cd)\b\s*(.*)$/i
const BARE_PATH = /^(~?\/[a-z-]+|[a-z-]+)\/?$/i

/** True for shell-style input, which is always answered by the scripted engine. */
export function isCommand(question: string): boolean {
  const text = question.trim()
  if (!text) return false
  if (COMMAND.test(text)) return true
  return BARE_PATH.test(text) && resolveDirectory(text) !== null
}

/**
 * Maps a question onto a topic the site can actually answer. `null` means the
 * question is outside the portfolio, which is where the witty replies come in.
 */
export function classify(question: string, ctx: AskContext): Intent | null {
  const text = question.trim()
  if (!text) return null

  if (GREETING.test(text)) return { topic: 'greeting' }
  if (THANKS.test(text)) return { topic: 'thanks' }

  const named = ctx.projects.find((project) => says(text, project.title.toLowerCase()))
  if (named) return { topic: 'project', project: named }

  if (says(text, 'recent project', 'latest project', 'last project', 'most recent work')) {
    return { topic: 'recent' }
  }
  if (
    says(
      text,
      'available',
      'availability',
      'hire',
      'hiring',
      'freelance',
      'job',
      'jobs',
      'contract',
      'open to work',
      'recruiter',
      'recruiting',
    )
  ) {
    return { topic: 'availability' }
  }
  if (
    says(
      text,
      'contact',
      'email',
      'e-mail',
      'reach',
      'get in touch',
      'talk',
      'call',
      'dm',
      'linkedin',
      'github',
      'resume',
      'cv',
    )
  ) {
    return { topic: 'contact' }
  }
  if (
    says(
      text,
      'stack',
      'tech',
      'technology',
      'technologies',
      'skills',
      'skill',
      'frameworks',
      'framework',
      'languages',
      'tools',
      'database',
      'databases',
      'db',
      'sql',
      'postgres',
      'postgresql',
      'prisma',
      'what does he use',
      'what do you use',
    )
  ) {
    return { topic: 'stack' }
  }
  if (
    says(
      text,
      'project',
      'projects',
      'work',
      'built',
      'build',
      'shipped',
      'case study',
      'portfolio',
      'apps',
      'products',
    )
  ) {
    return { topic: 'projects' }
  }
  if (
    says(
      text,
      'blog',
      'blogs',
      'weblog',
      'post',
      'posts',
      'write',
      'writing',
      'written',
      'writings',
      'article',
      'articles',
      'read',
    )
  ) {
    return { topic: 'blog' }
  }
  if (
    says(
      text,
      'experience',
      'timeline',
      'journey',
      'career',
      'background',
      'years',
      'how long',
      'started',
      'history',
    )
  ) {
    return { topic: 'timeline' }
  }
  if (
    says(
      text,
      'education',
      'educated',
      'study',
      'studied',
      'studying',
      'school',
      'college',
      'university',
      'degree',
      'bachelor',
      'bachelors',
      'master',
      'masters',
      'bsc',
      'msc',
      'graduate',
      'graduated',
      'qualification',
      'academic',
    )
  ) {
    return { topic: 'education' }
  }
  if (
    says(
      text,
      'experience',
      'work experience',
      'worked',
      'working',
      'employer',
      'employers',
      'company',
      'companies',
      'job history',
      'internship',
      'intern',
      'role at',
      'where has he worked',
      'where do you work',
      'current job',
      'freelance work',
    )
  ) {
    return { topic: 'experience' }
  }
  if (
    says(
      text,
      'certification',
      'certifications',
      'certified',
      'certificate',
      'certificates',
      'credential',
      'credentials',
      'course',
      'courses',
      'badge',
    )
  ) {
    return { topic: 'certifications' }
  }
  if (
    says(
      text,
      'achievement',
      'achievements',
      'award',
      'awards',
      'accomplishment',
      'accomplishments',
      'recognition',
      'proud of',
    )
  ) {
    return { topic: 'achievements' }
  }
  if (
    says(
      text,
      'publication',
      'publications',
      'published',
      'paper',
      'papers',
      'article',
      'articles',
      'conference',
      'talk',
      'talks',
      'wrote about',
      'writes about',
    )
  ) {
    return { topic: 'publications' }
  }
  if (
    says(
      text,
      'recommendation',
      'recommendations',
      'reference',
      'references',
      'testimonial',
      'testimonials',
      'vouch',
      'vouched',
      'people say',
      'colleagues say',
    )
  ) {
    return { topic: 'recommendations' }
  }
  if (
    says(
      text,
      'where are you',
      'where do you',
      'where is he',
      'where is abdullah',
      'located',
      'location',
      'based',
      'timezone',
      'time zone',
      'city',
      'country',
      'remote',
      'relocate',
    )
  ) {
    return { topic: 'location' }
  }
  if (
    says(
      text,
      'who are you',
      'who is he',
      'who is abdullah',
      'who is this',
      'what is your name',
      "what's your name",
      'whats your name',
      'your name',
      'his name',
      "abdullah's name",
      'full name',
      'who am i talking to',
      'what does abdullah do',
      'what do you do',
      'what does he do',
      'what do you work on',
      'what does abdullah work on',
      'what is abdullah',
      'tell me about yourself',
      'about',
      'bio',
      'yourself',
      'introduce',
      'introduction',
      'summary',
      'background of',
    )
  ) {
    return { topic: 'about' }
  }
  if (
    says(
      text,
      'this site',
      'this website',
      'website',
      'cms',
      'payload',
      'self-host',
      'self hosted',
      'self-hosted',
      'hosted',
      'deploy',
      'deployed',
      'how did you build',
    )
  ) {
    return { topic: 'site' }
  }

  // The site is about one person: a question that names him is in scope.
  if (says(text, 'abdullah')) return { topic: 'about' }

  return null
}

const EMPTY_PROMPT = 'Type a question and press enter. Or try one of the chips below.'

function renderIntent(intent: Intent, ctx: AskContext, random: () => number): string {
  const who = ctx.name
  const mail = ctx.email

  switch (intent.topic) {
    case 'greeting':
      return 'Hey. I am the fine print of this portfolio: projects, stack, availability, contact. Ask away.'
    case 'thanks':
      return `Any time. If you want the human, ${mail} is faster than me.`
    case 'project':
      return projectReply(intent.project ?? ctx.projects[0])
    case 'recent': {
      const latest = recentProject(ctx)
      return latest ? `Most recent: ${projectReply(latest)}` : pickWitty(random)
    }
    case 'availability': {
      if (!ctx.availabilityOpen) {
        return `${who} is not listed as open right now, but ${mail} still reaches him.`
      }
      const where = [ctx.location, ctx.timezone].filter(Boolean).join(' · ')
      return `Yes — ${who} is ${ctx.availabilityLabel || 'open to roles & freelance'}${where ? `, ${where}` : ''}. Fastest route in: ${mail}.`
    }
    case 'contact': {
      const links = [
        mail,
        ctx.githubUrl ? `github: ${ctx.githubUrl}` : null,
        ctx.linkedinUrl ? `linkedin: ${ctx.linkedinUrl}` : null,
        ctx.resumeUrl ? `resume: ${ctx.resumeUrl}` : null,
      ].filter(Boolean)
      return `Reach him at ${list(links as string[], 4)}. The form at ~/contact writes straight to the CMS.`
    }
    case 'stack': {
      const tech = Array.from(new Set(ctx.projects.flatMap((project) => project.tech))).slice(0, 8)
      const label = ctx.stack || tech.join(' / ')
      const proof = ctx.projects[0]
      return `Stack: ${label}.${proof ? ` Recent build: ${proof.title} (${proof.tech.join(', ') || 'details on the project page'}).` : ''} Full list at ~/projects.`
    }
    case 'projects': {
      if (!ctx.projects.length) return pickWitty(random)
      const titles = ctx.projects.map(
        (project) => `${project.title} — ${firstSentence(project.summary, 90)}`,
      )
      return `Featured: ${list(titles, 3)}. Everything else lives at ~/projects.`
    }
    case 'blog': {
      if (!ctx.posts.length) return 'No posts published yet — ~/blog will fill up first.'
      return `Latest posts: ${list(
        ctx.posts.map((post) => (post.date ? `${post.title} (${post.date})` : post.title)),
        3,
      )}. All of them at ~/blog.`
    }
    case 'timeline': {
      if (!ctx.timeline.length) return `${who} keeps that on ~/about.`
      const path = ctx.timeline.map((entry) => `${entry.year} ${entry.title}`)
      return `Path so far: ${list(path, 4)}. Detail on ~/about.`
    }
    case 'recommendations': {
      const quote = ctx.quotes[0]
      if (!quote) return 'No approved references yet — ~/recommendations is where they land.'
      return `${ctx.quotes.length} verified reference${ctx.quotes.length === 1 ? '' : 's'}. Latest, from ${quote.author}${quote.role ? ` (${quote.role})` : ''}: “${firstSentence(quote.quote, 180)}” → ~/recommendations`
    }
    case 'education': {
      const rows = ctx.education ?? []
      if (!rows.length) return 'Education is not in the CMS yet — ~/about covers the short version.'
      const first = rows[0]
      const extra =
        rows.length > 1
          ? ` Also: ${list(
              rows
                .slice(1)
                .map(
                  (row) => `${row.qualification}${row.institution ? `, ${row.institution}` : ''}`,
                ),
              2,
            )}.`
          : ''
      return `${who} studied ${first.qualification}${first.institution ? ` at ${first.institution}` : ''}${first.period ? ` (${first.period})` : ''}.${extra}`
    }
    case 'experience': {
      const rows = ctx.experience ?? []
      if (!rows.length) return `${who} keeps the work history on ~/about.`
      return `Work experience: ${list(
        rows.map(
          (row) => `${row.role} at ${row.organization}${row.period ? ` (${row.period})` : ''}`,
        ),
        4,
      )}.`
    }
    case 'certifications': {
      const rows = ctx.certifications ?? []
      if (!rows.length) return 'No certifications are published yet.'
      return `${rows.length} certification${rows.length === 1 ? '' : 's'}: ${list(
        rows.map((row) => `${row.title} (${row.issuer}${row.issuedAt ? `, ${row.issuedAt}` : ''})`),
        4,
      )}.`
    }
    case 'achievements': {
      const rows = ctx.achievements ?? []
      if (!rows.length) return 'Nothing pinned under achievements yet.'
      return `Highlights: ${list(
        rows.map((row) => row.title),
        3,
      )}.`
    }
    case 'publications': {
      const rows = ctx.publications ?? []
      if (!rows.length) return 'No publications listed yet — the blog lives at ~/blog.'
      return `Published: ${list(
        rows.map((row) => `${row.title}${row.venue ? ` (${row.venue})` : ''}`),
        3,
      )}. Write-ups at ~/blog.`
    }
    case 'location': {
      const where = [ctx.location, ctx.timezone].filter(Boolean).join(' · ')
      return where ? `Based ${where}. Remote by default.` : 'Location is not set in the CMS yet.'
    }
    case 'about': {
      const body = ctx.bio ? firstSentence(ctx.bio, 260) : ctx.tagline
      return `${who} — ${ctx.headline ?? 'developer'}. ${body ?? ''} More at ~/about.`
        .replace(/\s+/g, ' ')
        .trim()
    }
    case 'site': {
      const stack = ctx.stack ? ` Site settings say: ${ctx.stack}.` : ''
      return `This site: Next.js App Router + Payload CMS + PostgreSQL, content in the CMS, not the code.${stack} Try ~/blog for the write-ups.`
    }
    default:
      return pickWitty(random)
  }
}

function runCommand(text: string, ctx: AskContext): string | null {
  const command = COMMAND.exec(text)
  if (command) {
    const [, name, rest] = command
    const verb = name.toLowerCase()
    if (verb === 'help' || verb === 'man') return HELP
    if (verb === 'cat') return runCat(rest, ctx)
    if (verb === 'cd') {
      const { target, error } = resolveCd(rest, ctx)
      return error ?? `changing directory → ${target!.label}`
    }
    if (normaliseKnowledgePath(rest) === 'research') return listResearch(ctx)
    if (!rest.trim()) return runList(null, ctx)
    const directory = resolveDirectory(rest)
    return directory
      ? runList(directory, ctx)
      : `ls: ${rest.trim()}: No such directory. Try \`ls\` to see what exists.`
  }

  // Bare paths such as "~/skills" or "/blog" list that directory.
  if (BARE_PATH.test(text)) {
    if (normaliseKnowledgePath(text) === 'research') return listResearch(ctx)
    const directory = resolveDirectory(text)
    if (directory) return runList(directory, ctx)
  }

  return null
}

/**
 * Composes the reply. Commands are always scripted; everything else is routed
 * through `classify`, so a topic the site does not hold can only ever produce
 * a witty deflection.
 */
export function answerQuestion(question: string, ctx: AskContext, random = Math.random): string {
  const text = question.trim()
  if (!text) return EMPTY_PROMPT

  const command = runCommand(text, ctx)
  if (command) return command

  const intent = classify(text, ctx)
  return intent ? renderIntent(intent, ctx, random) : pickWitty(random)
}

/** Facts handed to a local model so its answers stay grounded in the site. */
export function buildFacts(ctx: AskContext): string {
  const lines: string[] = [
    `name: ${ctx.name}`,
    `headline: ${ctx.headline ?? ''}`,
    `tagline: ${ctx.tagline ?? ''}`,
    `stack: ${ctx.stack ?? ''}`,
    `location: ${[ctx.location, ctx.timezone].filter(Boolean).join(' · ')}`,
    `availability: ${ctx.availabilityOpen ? (ctx.availabilityLabel ?? 'open') : 'not open right now'}`,
    `email: ${ctx.email}`,
    `github: ${ctx.githubUrl ?? 'not set'}`,
    `linkedin: ${ctx.linkedinUrl ?? 'not set'}`,
    `resume: ${ctx.resumeUrl ?? 'not set'}`,
  ]

  if (ctx.bio) lines.push(`bio: ${ctx.bio}`)
  if (ctx.projects.length) {
    lines.push('projects:')
    for (const project of ctx.projects) {
      const meta = [project.role, project.year].filter(Boolean).join(', ')
      lines.push(
        `- ${project.title}${meta ? ` (${meta})` : ''}: ${project.summary} Tech: ${project.tech.join(', ') || 'unspecified'}. Link: /projects/${project.slug}`,
      )
    }
  }
  if (ctx.skills.length) {
    lines.push(
      `skills: ${ctx.skills.map((skill) => `${skill.label} (${skill.category}${typeof skill.level === 'number' ? `, ${skill.level}` : ''})`).join('; ')}`,
    )
  }
  if (ctx.posts.length) {
    lines.push('posts:')
    for (const post of ctx.posts) {
      lines.push(
        `- ${post.title}${post.date ? ` (${post.date})` : ''}: ${post.excerpt} Link: /blog/${post.slug}`,
      )
    }
  }
  if (ctx.timeline.length) {
    lines.push(
      `timeline: ${ctx.timeline.map((entry) => `${entry.year} ${entry.title} — ${entry.body}`).join(' | ')}`,
    )
  }
  if (ctx.experience?.length) {
    lines.push(
      `experience: ${ctx.experience.map((row) => `${row.role} at ${row.organization}${row.period ? ` (${row.period})` : ''}`).join(' | ')}`,
    )
  }
  if (ctx.education?.length) {
    lines.push(
      `education: ${ctx.education.map((row) => `${row.qualification}${row.institution ? `, ${row.institution}` : ''}${row.period ? ` (${row.period})` : ''}`).join(' | ')}`,
    )
  }
  if (ctx.certifications?.length) {
    lines.push(
      `certifications: ${ctx.certifications.map((row) => `${row.title} (${row.issuer}${row.issuedAt ? `, ${row.issuedAt}` : ''})${row.credentialId ? ` [credential ${row.credentialId}]` : ''}`).join(' | ')}`,
    )
  }
  if (ctx.achievements?.length) {
    lines.push(`achievements: ${ctx.achievements.map((row) => row.title).join(' | ')}`)
  }
  if (ctx.publications?.length) {
    lines.push(
      `publications: ${ctx.publications.map((row) => `${row.title}${row.venue ? ` (${row.venue})` : ''}`).join(' | ')}`,
    )
  }
  if (ctx.quotes.length) {
    lines.push(
      `recommendations: ${ctx.quotes.map((quote) => `${quote.author}${quote.role ? ` (${quote.role})` : ''}: “${quote.quote}”`).join(' | ')}`,
    )
  }

  return lines.join('\n')
}
