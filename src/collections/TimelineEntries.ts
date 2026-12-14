import type { CollectionConfig } from 'payload'

import { isAdmin, visibleOrAdmin } from '../access'
import { revalidateContent } from '../hooks/revalidate'

export const TimelineEntries: CollectionConfig = {
  slug: 'timeline-entries',
  labels: { singular: 'Timeline entry', plural: 'Timeline' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['year', 'title', 'order', 'visible'],
    description: 'The "how I got here" timeline on the About page.',
  },
  access: {
    read: visibleOrAdmin,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  hooks: {
    afterChange: [revalidateContent(['/about'])],
    afterDelete: [revalidateContent(['/about'])],
  },
  defaultSort: 'order',
  fields: [
    { name: 'year', type: 'number', required: true },
    { name: 'title', type: 'text', required: true },
    { name: 'body', type: 'textarea', required: true },
    { name: 'order', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
    { name: 'visible', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
  ],
}
