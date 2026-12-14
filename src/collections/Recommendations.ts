import type { CollectionConfig } from 'payload'

import { isAdmin } from '../access'
import { revalidateContent } from '../hooks/revalidate'

export const Recommendations: CollectionConfig = {
  slug: 'recommendations',
  admin: {
    useAsTitle: 'comment',
    defaultColumns: ['author', 'status', 'createdAt'],
    description:
      'Visitors verify with GitHub before submitting. Nothing is public until you set status to approved.',
  },
  access: {
    // Public visitors only ever see approved quotes.
    read: ({ req: { user } }) => (user ? true : { status: { equals: 'approved' } }),
    // Submissions arrive through /api/recommendations with overrideAccess.
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  hooks: {
    afterChange: [revalidateContent(['/', '/recommendations'])],
    afterDelete: [revalidateContent(['/', '/recommendations'])],
  },
  defaultSort: '-createdAt',
  fields: [
    {
      name: 'author',
      type: 'relationship',
      relationTo: 'recommendation-authors',
      required: true,
      unique: true,
      admin: { description: 'One recommendation per verified author.' },
    },
    { name: 'comment', type: 'textarea', required: true, maxLength: 1200 },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      index: true,
      options: [
        { label: 'Pending review', value: 'pending' },
        { label: 'Approved', value: 'approved' },
        { label: 'Rejected', value: 'rejected' },
      ],
      admin: { position: 'sidebar' },
    },
  ],
}
