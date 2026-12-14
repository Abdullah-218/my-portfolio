import type { CollectionConfig } from 'payload'

import { isAdmin, visibleOrAdmin } from '../access'
import { revalidateContent } from '../hooks/revalidate'

export const NowItems: CollectionConfig = {
  slug: 'now-items',
  labels: { singular: 'Now item', plural: 'Currently' },
  admin: {
    useAsTitle: 'what',
    defaultColumns: ['verb', 'what', 'order', 'visible'],
    description: 'The "Currently" cards on the About page.',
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
    {
      name: 'verb',
      type: 'select',
      required: true,
      options: ['BUILDING', 'READING', 'LEARNING', 'LISTENING', 'EXPLORING'],
    },
    { name: 'what', type: 'text', required: true },
    { name: 'detail', type: 'text', required: true },
    { name: 'order', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
    { name: 'visible', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
  ],
}
