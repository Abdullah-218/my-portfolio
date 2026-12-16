import type { CollectionConfig } from 'payload'

import { isAdmin, visibleOrAdmin } from '../access'
import { revalidateContent } from '../hooks/revalidate'

export const TimelineEntries: CollectionConfig = {
  slug: 'timeline-entries',
  labels: { singular: 'Timeline entry', plural: 'Timeline' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['year', 'theme', 'title', 'order', 'visible'],
    description:
      'The grouped "how I got here" timeline on the About page. Create one entry per milestone and repeat the same theme for entries in the same year.',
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
    {
      name: 'theme',
      type: 'text',
      admin: {
        description:
          'Short label shown beside the year (e.g. "AI & Cloud"). Use the same label for every entry in the same year.',
      },
    },
    {
      name: 'icon',
      type: 'select',
      options: [
        { label: 'AI circuit', value: 'brain-circuit' },
        { label: 'Brain', value: 'brain' },
        { label: 'Database', value: 'database' },
        { label: 'Code', value: 'code' },
        { label: 'Growth', value: 'sprout' },
      ],
      admin: {
        description:
          'Optional icon for this year group. Set the same icon on entries in the same year; blank uses an automatic icon based on the year.',
      },
    },
    { name: 'title', type: 'text', required: true },
    { name: 'body', type: 'textarea', required: true },
    { name: 'order', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
    { name: 'visible', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
  ],
}
