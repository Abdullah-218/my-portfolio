export const DEFAULT_SECTIONS = [
  'Overview',
  'The Problem',
  'What I Built',
  'Tech Stack',
  'Key Features',
  'Results & Impact',
] as const

export type TocItem = { id: string; text: string }

type SectionLike = { body?: unknown; images?: readonly unknown[] | null }

/** Sections with content or images; empty template headings stay hidden. */
export function filledSections<T extends SectionLike>(
  sections: readonly T[] | null | undefined,
): T[] {
  return (sections ?? []).filter(
    (section) => Boolean(section.body) || (section.images?.length ?? 0) > 0,
  )
}

export function slugifyHeading(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  return base || 'section'
}

/** Anchor ids for section headings, de-duplicated the way markdown sluggers do it. */
export function sectionIds(headings: string[]): string[] {
  const counts = new Map<string, number>()

  return headings.map((heading) => {
    const base = slugifyHeading(heading)
    const seen = counts.get(base) ?? 0
    counts.set(base, seen + 1)
    return seen === 0 ? base : `${base}-${seen}`
  })
}
