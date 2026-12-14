import type { ComponentProps } from 'react'

import MediaFrame from '@/components/MediaFrame'
import RichTextContent from '@/components/RichText'
import type { Media } from '@/payload-types'

/** Shape shared by Project sections (case study) and Post sections (key topics). */
export type ContentSection = {
  id?: string | null
  heading: string
  body?: ComponentProps<typeof RichTextContent>['data']
  images?: { id?: string | null; image: number | Media; caption?: string | null }[] | null
}

export default function ContentSections({
  sections,
  ids,
}: {
  sections: ContentSection[]
  ids: string[]
}) {
  return (
    <div className="content-sections">
      {sections.map((section, index) => (
        <section className="content-section" id={ids[index]} key={section.id ?? section.heading}>
          <h2 className="content-section__heading">
            <span className="content-section__mark" aria-hidden="true">
              ##
            </span>{' '}
            {section.heading}
          </h2>

          <RichTextContent data={section.body} />

          {section.images && section.images.length > 0 ? (
            <div className="content-section__media">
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
