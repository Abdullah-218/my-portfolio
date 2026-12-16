import type { Metadata } from 'next'

import Breadcrumb from '@/components/Breadcrumb'
import ProjectsExplorer from '@/components/ProjectsExplorer'
import PromptHeading from '@/components/PromptHeading'
import SkillsSection from '@/components/SkillsSection'
import { getClient } from '@/lib/payload'
import { sortPinnedFirst } from '@/lib/pinning'
import type { Project, Skill } from '@/payload-types'

export const revalidate = 60

const PAGE_DESCRIPTION =
  "A collection of things I've built — intelligent systems, full-stack applications, and technical experiments. Each project has a story, a set of engineering decisions, and probably a few late-night debugging sessions."

export const metadata: Metadata = {
  title: 'Projects',
  description: PAGE_DESCRIPTION,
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

      <div className="page-head page-head--wide">
        <PromptHeading>
          ls -al <span className="accent">~/projects</span>
        </PromptHeading>
        <p className="lede">{PAGE_DESCRIPTION}</p>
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
