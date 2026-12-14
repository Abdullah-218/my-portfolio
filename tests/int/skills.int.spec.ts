import { describe, expect, it } from 'vitest'

import { groupSkills } from '@/lib/skills'

describe('groupSkills', () => {
  it('groups by category in the order each category first appears', () => {
    const groups = groupSkills([
      { id: 1, label: 'Express.js', category: 'Backend' },
      { id: 2, label: 'Node.js', category: 'Backend' },
      { id: 3, label: 'React.js', category: 'Frontend' },
      { id: 4, label: 'PostgreSQL', category: 'Database' },
      { id: 5, label: 'Next.js', category: 'Frontend' },
    ])

    expect(groups.map((group) => group.category)).toEqual(['Backend', 'Frontend', 'Database'])
    expect(groups[0].items.map((skill) => skill.label)).toEqual(['Express.js', 'Node.js'])
    expect(groups[1].items.map((skill) => skill.label)).toEqual(['React.js', 'Next.js'])
  })

  it('skips skills without a category', () => {
    const groups = groupSkills([
      { id: 1, label: 'Linux', category: 'Additional skills' },
      { id: 2, label: 'Orphan', category: null },
      { id: 3, label: 'Blank', category: '   ' },
    ])

    expect(groups).toEqual([
      {
        category: 'Additional skills',
        items: [{ id: 1, label: 'Linux', category: 'Additional skills' }],
      },
    ])
  })

  it('returns an empty list for no skills', () => {
    expect(groupSkills([])).toEqual([])
  })
})
