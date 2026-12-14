import type { CollectionConfig } from 'payload'

import { isAdmin, visibleOrAdmin } from '../access'
import { revalidateContent } from '../hooks/revalidate'

export const Skills: CollectionConfig = {
  slug: 'skills',
  admin: {
    useAsTitle: 'label',
    defaultColumns: ['label', 'category', 'level', 'visible'],
    description: 'Drag rows to reorder. Uncheck "visible" to hide a skill without deleting it.',
  },
  access: {
    read: visibleOrAdmin,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  hooks: {
    afterChange: [revalidateContent(['/'])],
    afterDelete: [revalidateContent(['/'])],
  },
  defaultSort: 'order',
  fields: [
    { name: 'label', type: 'text', required: true },
    {
      name: 'category',
      type: 'select',
      required: true,
      options: [
        'Backend',
        'Frontend',
        'Database',
        'Cloud',
        'AI',
        'Framework',
        'Programming language',
        'Additional skills',
      ],
    },
    { name: 'level', type: 'number', min: 0, max: 100, admin: { description: 'Optional 0-100.' } },
    { name: 'order', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
    { name: 'visible', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
  ],
}
