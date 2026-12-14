export type SkillItem = { id: number | string; label: string; category?: string | null }

export type SkillGroup = { category: string; items: SkillItem[] }

/**
 * Groups skills by category, keeping the order in which each category first
 * appears (the Skills collection's `order`, so the admin drag-order rules).
 */
export function groupSkills(skills: readonly SkillItem[]): SkillGroup[] {
  const groups = new Map<string, SkillGroup>()

  for (const skill of skills) {
    const category = skill.category?.trim()
    if (!category) continue
    let group = groups.get(category)
    if (!group) {
      group = { category, items: [] }
      groups.set(category, group)
    }
    group.items.push(skill)
  }

  return Array.from(groups.values())
}
