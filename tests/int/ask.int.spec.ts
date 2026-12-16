import { describe, expect, it } from 'vitest'

import {
  answerQuestion,
  buildFacts,
  cdTarget,
  classify,
  isCommand,
  pickWitty,
  type AskContext,
} from '@/lib/ask'
import { coerceReply } from '@/lib/ask-llm'

const ctx: AskContext = {
  name: 'Ada',
  headline: 'Backend developer',
  tagline: 'I build APIs.',
  bio: 'I have shipped ledgers for a decade.',
  email: 'ada@example.com',
  location: 'Lisbon',
  timezone: 'GMT+1',
  availabilityOpen: true,
  availabilityLabel: 'open to contract work',
  stack: 'TypeScript / Postgres',
  githubUrl: 'https://github.com/ada',
  linkedinUrl: 'https://linkedin.com/in/ada',
  projects: [
    {
      title: 'Ledger API',
      slug: 'ledger-api',
      summary: 'Double-entry ledger.',
      role: 'Backend engineer',
      tech: ['TypeScript', 'Postgres'],
      year: 'Jun 2023',
    },
  ],
  skills: [
    { label: 'TypeScript', category: 'Backend', level: 92 },
    { label: 'Postgres', category: 'Database', level: 85 },
  ],
  posts: [
    { title: 'Designing ledgers', slug: 'ledgers', excerpt: 'Why debits lie.', date: 'Mar 2024' },
  ],
  timeline: [{ year: 2020, title: 'First production code', body: 'Shipped it.' }],
  quotes: [{ author: 'Grace', role: '@grace', quote: 'Ada ships.' }],
}

const ask = (question: string) => answerQuestion(question, ctx, () => 0)

describe('answerQuestion', () => {
  it('answers only from the supplied site content', () => {
    expect(ask('what is your stack?')).toContain('TypeScript / Postgres')
    expect(ask('are you available for hire?')).toContain('open to contract work')
    expect(ask('where are you based?')).toContain('Lisbon')
    expect(ask('tell me about the ledger api')).toContain('/projects/ledger-api')
    expect(ask('what do people say about you?')).toContain('Grace')
  })

  it('deflects unrelated questions instead of answering them', () => {
    const reply = ask('what is google')
    expect(reply).toBe(pickWitty(() => 0))
    expect(reply).not.toMatch(/google/i)
  })

  it('keeps "who are you" from matching unrelated pronouns', () => {
    expect(ask('you are not the boss of me')).not.toContain('Ada -')
  })

  it('treats shell commands as directory listings', () => {
    expect(ask('ls')).toContain('skills/')
    expect(ask('ls projects/')).toContain('[1] Ledger API')
    expect(ask('ls projects/')).toContain('→ /projects')
    expect(ask('ls skills/')).toContain('Backend: TypeScript (92)')
    expect(ask('~/blog')).toContain('Designing ledgers')
    expect(ask('cat projects/ledger-api')).toContain('Double-entry ledger.')
  })

  it('supports knowledge commands for milestones, research, and education', () => {
    const knowledge: AskContext = {
      ...ctx,
      education: [
        {
          qualification: 'Higher Secondary Education — Biology Stream',
          period: 'Completed in 2023',
          location: 'Tamil Nadu, India',
          summary: 'Studied biological sciences before transitioning into computer science.',
        },
      ],
      achievements: [
        {
          title: 'National Top 50 — Unisys Innovation Program',
          year: '2025',
          summary: 'Selected among 1,000+ entries.',
        },
      ],
      certifications: [
        {
          title: 'Data Structures and Algorithms Using Java',
          issuer: 'NPTEL',
          issuedAt: '2025',
          summary: 'Elite · Top 2% nationwide · 73%.',
        },
      ],
      publications: [
        {
          title: 'CareerPilot AI',
          venue: 'Research Manuscript — Publication in Progress',
          year: '2026',
        },
      ],
    }

    expect(answerQuestion('cat ~/milestones', knowledge)).toContain(
      'National Top 50 — Unisys Innovation Program',
    )
    expect(answerQuestion('cat ~/milestones', knowledge)).toContain(
      'Data Structures and Algorithms Using Java',
    )
    expect(answerQuestion('ls ~/research', knowledge)).toContain(
      'CareerPilot AI — Research Manuscript — Publication in Progress (2026)',
    )
    expect(answerQuestion('cat ~/education', knowledge)).toContain(
      'Higher Secondary Education — Biology Stream (Completed in 2023)',
    )
    expect(answerQuestion('ls', knowledge)).toContain('research/')
  })

  it('rejects unknown paths like a shell would', () => {
    expect(ask('ls google/')).toContain('No such directory')
    expect(ask('cat projects/nope')).toContain('No such project')
  })

  it('maps cd onto a hardcoded route with a scripted reply', () => {
    expect(ask('cd blog')).toBe('changing directory → ~/blog')
    expect(cdTarget('cd blog', ctx)).toBe('/blog')
    expect(cdTarget('cd blogs/', ctx)).toBe('/blog')
    expect(cdTarget('cd about', ctx)).toBe('/about')
    expect(cdTarget('cd projects', ctx)).toBe('/projects')
    expect(cdTarget('cd contact', ctx)).toBe('/contact')
    expect(cdTarget('cd recommendations', ctx)).toBe('/recommendations')
    expect(cdTarget('cd timeline', ctx)).toBe('/about')
    expect(cdTarget('cd ~', ctx)).toBe('/')
    expect(cdTarget('cd', ctx)).toBe('/')
    expect(cdTarget('cd projects/ledger-api', ctx)).toBe('/projects/ledger-api')
    expect(cdTarget('cd blog/ledgers', ctx)).toBe('/blog/ledgers')
  })

  it('does not navigate for unknown cd targets', () => {
    expect(cdTarget('cd nowhere', ctx)).toBeNull()
    expect(ask('cd nowhere')).toMatch(/no such directory/i)
    expect(cdTarget('cd projects/nope', ctx)).toBeNull()
    expect(ask('cd projects/nope')).toMatch(/no such project/i)
    expect(cdTarget('ls blog', ctx)).toBeNull()
  })

  it('only classifies questions the site can ground', () => {
    expect(classify('what is your stack?', ctx)?.topic).toBe('stack')
    expect(classify('ledger api', ctx)?.topic).toBe('project')
    expect(classify('what is google', ctx)).toBeNull()
    expect(classify('who won the world cup', ctx)).toBeNull()
  })

  it('flags shell input so it never reaches a model', () => {
    expect(isCommand('ls skills/')).toBe(true)
    expect(isCommand('cat about')).toBe(true)
    expect(isCommand('cd blog')).toBe(true)
    expect(isCommand('~/blog')).toBe(true)
    expect(isCommand('what is your stack?')).toBe(false)
  })

  it('builds facts from the site content', () => {
    const facts = buildFacts(ctx)
    expect(facts).toContain('Ledger API')
    expect(facts).toContain('/projects/ledger-api')
    expect(facts).toContain('TypeScript (Backend, 92)')
    expect(facts).toContain('ada@example.com')
  })

  it('asks for input when the question is empty', () => {
    expect(ask('   ')).toContain('Type a question')
  })
})

describe('knowledge topics', () => {
  const rich = {
    ...ctx,
    experience: [
      { role: 'Senior Engineer', organization: 'Acme', period: '2023 – present' },
      { role: 'Backend Engineer', organization: 'Globex', period: '2021 – 2023' },
    ],
    education: [
      {
        qualification: 'BSc Computer Science',
        institution: 'Lisbon University',
        period: '2015 – 2019',
      },
    ],
    certifications: [{ title: 'AWS SAA', issuer: 'Amazon', issuedAt: 'Aug 2024' }],
    achievements: [{ title: 'Hackathon winner', year: '2022' }],
    publications: [{ title: 'Ledgers in practice', venue: 'Engineering blog' }],
  }
  const richAsk = (question: string) => answerQuestion(question, rich, () => 0)

  it('grounds education, experience, certification, achievement and publication questions', () => {
    expect(classify('where did you study?', rich)?.topic).toBe('education')
    expect(classify('where has he worked?', rich)?.topic).toBe('experience')
    expect(classify('what certifications do you hold?', rich)?.topic).toBe('certifications')
    expect(classify('what awards has he won?', rich)?.topic).toBe('achievements')
    expect(classify('has he published anything?', rich)?.topic).toBe('publications')

    expect(richAsk('where did you study?')).toContain('BSc Computer Science at Lisbon University')
    expect(richAsk('where has he worked?')).toContain('Senior Engineer at Acme')
    expect(richAsk('what certifications do you hold?')).toContain('AWS SAA (Amazon, Aug 2024)')
    expect(richAsk('what awards has he won?')).toContain('Hackathon winner')
    expect(richAsk('has he published anything?')).toContain('Ledgers in practice')
  })

  it('says so when a knowledge section is empty instead of inventing', () => {
    expect(ask('where did you study?')).toContain('not in the CMS')
    expect(ask('where has he worked?')).toContain('~/about')
    expect(ask('what certifications do you hold?')).toContain('No certifications')
  })

  it('keeps generic general-knowledge questions out of the knowledge topics', () => {
    expect(classify('who won the world cup', rich)).toBeNull()
    expect(classify('what is the capital of France?', rich)).toBeNull()
  })

  it('includes the new sections in the facts for the local model', () => {
    const facts = buildFacts(rich)
    expect(facts).toContain('education: BSc Computer Science, Lisbon University')
    expect(facts).toContain('experience: Senior Engineer at Acme')
    expect(facts).toContain('certifications: AWS SAA')
    expect(facts).toContain('achievements: Hackathon winner')
    expect(facts).toContain('publications: Ledgers in practice')
  })

  it('does not require a school name to describe education', () => {
    const withoutInstitution = {
      ...rich,
      education: [{ qualification: 'Higher Secondary Education — Biology Stream' }],
    }

    expect(answerQuestion('where did you study?', withoutInstitution)).toContain(
      'studied Higher Secondary Education — Biology Stream',
    )
    expect(buildFacts(withoutInstitution)).toContain(
      'education: Higher Secondary Education — Biology Stream',
    )
    expect(buildFacts(withoutInstitution)).not.toContain('undefined')
  })
})

describe('coerceReply', () => {
  it('keeps a grounded answer on one line', () => {
    expect(coerceReply('  He ships\n ledgers.  ')).toBe('He ships ledgers.')
  })

  it('rejects off-topic signals and empty output', () => {
    expect(coerceReply('OFF_TOPIC')).toBeNull()
    expect(coerceReply('   ')).toBeNull()
    expect(coerceReply(undefined)).toBeNull()
  })
})
