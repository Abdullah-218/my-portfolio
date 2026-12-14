import { describe, expect, it } from 'vitest'

import { sortPinnedFirst } from '@/lib/pinning'

const project = (slug: string, pinned?: boolean | null, pinRank?: number | null) => ({
  slug,
  pinned,
  pinRank,
})

describe('sortPinnedFirst', () => {
  it('keeps the original order when nothing is pinned', () => {
    const items = [project('a'), project('b', false), project('c', undefined)]

    expect(sortPinnedFirst(items).map((p) => p.slug)).toEqual(['a', 'b', 'c'])
  })

  it('moves pinned items to the top and leaves the rest untouched', () => {
    const items = [project('a'), project('b'), project('c', true), project('d')]

    expect(sortPinnedFirst(items).map((p) => p.slug)).toEqual(['c', 'a', 'b', 'd'])
  })

  it('orders pinned items by pinRank, with unranked pinned items after ranked ones', () => {
    const items = [
      project('a'),
      project('b', true, 2),
      project('c', true),
      project('d', true, 1),
      project('e'),
    ]

    expect(sortPinnedFirst(items).map((p) => p.slug)).toEqual(['d', 'b', 'c', 'a', 'e'])
  })

  it('is stable for pinned items that share a rank', () => {
    const items = [project('a', true, 1), project('b', true, 1), project('c', true, 1)]

    expect(sortPinnedFirst(items).map((p) => p.slug)).toEqual(['a', 'b', 'c'])
  })

  it('does not mutate the input array', () => {
    const items = [project('a'), project('b', true, 1)]

    sortPinnedFirst(items)

    expect(items.map((p) => p.slug)).toEqual(['a', 'b'])
  })
})
