import { groupSkills } from '@/lib/skills'
import type { Skill } from '@/payload-types'

/** "Toolbox" block under the project list on /projects, grouped by category. */
export default function SkillsSection({ skills }: { skills: Skill[] }) {
  const groups = groupSkills(skills)
  if (groups.length === 0) return null

  return (
    <section className="section skills" id="skills" aria-labelledby="skills-title">
      <div className="section__head">
        <div>
          <p className="eyebrow">toolbox</p>
          <h2 className="section__title" id="skills-title">
            Skills &amp; tools
          </h2>
        </div>
        <p className="section__aside">
          ~/skills
          <br />
          <span className="faint">
            {groups.length} categories · {skills.length} skills
          </span>
        </p>
      </div>

      <dl className="skill-rows">
        {groups.map((group) => (
          <div className="skill-row" key={group.category}>
            <dt className="skill-row__category">
              <span className="skill-row__mark" aria-hidden="true">
                ▸
              </span>
              {group.category}
            </dt>
            <dd className="skill-row__items">
              <ul className="skill-chips" aria-label={group.category}>
                {group.items.map((skill) => (
                  <li className="skill-chip" key={skill.id}>
                    {skill.label}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
