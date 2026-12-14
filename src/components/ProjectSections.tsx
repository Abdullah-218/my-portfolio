import MediaFrame from '@/components/MediaFrame'
import RichTextContent from '@/components/RichText'
import type { Project } from '@/payload-types'

type Sections = NonNullable<Project['sections']>

export default function ProjectSections({ sections, ids }: { sections: Sections; ids: string[] }) {
  return (
    <div className="project-sections">
      {sections.map((section, index) => (
        <section className="project-section" id={ids[index]} key={section.id ?? section.heading}>
          <h2 className="project-section__heading">
            <span className="project-section__mark" aria-hidden="true">
              ##
            </span>{' '}
            {section.heading}
          </h2>

          <RichTextContent data={section.body} />

          {section.images && section.images.length > 0 ? (
            <div className="project-section__media">
              {section.images.map((entry) => (
                <MediaFrame
                  key={entry.id ?? String(entry.image)}
                  media={entry.image}
                  caption={entry.caption}
                  alt={section.heading}
                />
              ))}
            </div>
          ) : null}
        </section>
      ))}
    </div>
  )
}
