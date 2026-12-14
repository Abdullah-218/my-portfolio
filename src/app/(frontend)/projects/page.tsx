import type { Metadata } from 'next'

import Breadcrumb from '@/components/Breadcrumb'
import ProjectCard from '@/components/ProjectCard'
import PromptHeading from '@/components/PromptHeading'
import { getClient } from '@/lib/payload'
import type { Project } from '@/payload-types'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Projects',
  description: 'A full index of things I have built: products, tools, and experiments.',
}

export default async function ProjectsPage() {
  const payload = await getClient()
  const projects = await payload.find({
    collection: 'projects',
    where: { published: { equals: true } },
    sort: 'displayOrder',
    limit: 200,
    depth: 1,
  })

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

      {projects.docs.length > 0 ? (
        <div className="grid-3">
          {projects.docs.map((project: Project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      ) : (
        <p className="empty">No projects published yet.</p>
      )}
    </>
  )
}
