import { describe, expect, it } from 'vitest'

import { formatBylineDate } from '@/lib/format'
import { filledSections, sectionIds } from '@/lib/sections'
import { postReadingMinutes } from '@/lib/reading'

const words = (count: number) => Array.from({ length: count }, () => 'word').join(' ')

describe('key-topic sections (projects + blog)', () => {
  it('keeps only topics that have a body or images', () => {
    const sections = filledSections([
      { heading: 'Empty template row' },
      { heading: 'Has body', body: { root: { children: [] } } },
      { heading: 'Has image', images: [{ image: 1 }] },
    ])

    expect(sections.map((section) => section.heading)).toEqual(['Has body', 'Has image'])
  })

  it('handles a missing sections array', () => {
    expect(filledSections(null)).toEqual([])
    expect(filledSections(undefined)).toEqual([])
  })
})

describe('postReadingMinutes', () => {
  it('adds up every key-topic body and the legacy body', () => {
    const post = {
      content: { root: { children: [{ type: 'text', text: words(200) }] } },
      sections: [
        { body: { root: { children: [{ type: 'text', text: words(200) }] } } },
        { body: { root: { children: [{ type: 'text', text: words(100) }] } } },
        {},
      ],
    }

    expect(postReadingMinutes(post)).toBe(3)
  })

  it('never reports less than one minute', () => {
    expect(postReadingMinutes({ sections: [{ body: null }] })).toBe(1)
  })
})

describe('formatBylineDate', () => {
  it('prints an uppercase, zero-padded date', () => {
    expect(formatBylineDate('2026-10-02T10:00:00.000Z')).toBe('OCT 02, 2026')
  })

  it('returns an empty string when the date is missing', () => {
    expect(formatBylineDate(null)).toBe('')
  })
})

describe('sectionIds', () => {
  it('de-duplicates repeated headings', () => {
    expect(sectionIds(['The Key', 'Other', 'The key'])).toEqual(['the-key', 'other', 'the-key-1'])
  })
})
