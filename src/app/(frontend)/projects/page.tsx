import type { Metadata } from 'next'

import Breadcrumb from '@/components/Breadcrumb'
import ProjectsExplorer from '@/components/ProjectsExplorer'
import PromptHeading from '@/components/PromptHeading'
import SkillsSection from '@/components/SkillsSection'
import { getClient } from '@/lib/payload'
import { sortPinnedFirst } from '@/lib/pinning'
import type { Project, Skill } from '@/payload-types'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Projects',
  description: 'A full index of things I have built: products, tools, and experiments.',
}

export default async function ProjectsPage() {
  const payload = await getClient()
  const [projects, skills] = await Promise.all([
    payload.find({
      collection: 'projects',
      where: { published: { equals: true } },
      sort: 'displayOrder',
      limit: 200,
      depth: 1,
    }),
    payload.find({
      collection: 'skills',
      sort: 'order',
      limit: 200,
      depth: 0,
    }),
  ])

  const rows = sortPinnedFirst(projects.docs as Project[]).map((project) => ({
    id: project.id,
    slug: project.slug,
    title: project.title,
    shortDescription: project.shortDescription,
    role: project.role ?? null,
    startedAt: project.startedAt ?? null,
    endedAt: project.endedAt ?? null,
    pinned: project.pinned ?? false,
    tech: (project.tech ?? []).map((item) => item.label),
  }))

  return (
    <>
      <Breadcrumb path="projects" meta={`${projects.totalDocs} entries`} />

      <div className="page-head">
        <PromptHeading>
          ls -al <span className="accent">~/projects</span>
        </PromptHeading>
        <p className="lede">
          A full index of things I have built: products, tools, and experiments. Each one links to a
          case study with the decisions and trade-offs behind it.
        </p>
      </div>

      {rows.length > 0 ? (
        <ProjectsExplorer projects={rows} />
      ) : (
        <p className="empty">No projects published yet.</p>
      )}

      <SkillsSection skills={skills.docs as Skill[]} />
    </>
  )
}
