import type { CollectionConfig } from 'payload'

import { isAdmin } from '../access'

/**
 * A verified outsider (GitHub today, LinkedIn later) who left a recommendation.
 * Rows are created by the OAuth callback using overrideAccess, never from the browser.
 */
export const RecommendationAuthors: CollectionConfig = {
  slug: 'recommendation-authors',
  labels: { singular: 'Recommendation author', plural: 'Recommendation authors' },
  admin: {
    useAsTitle: 'displayName',
    defaultColumns: ['displayName', 'provider', 'username', 'verifiedAt'],
  },
  access: {
    read: () => true,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    {
      name: 'provider',
      type: 'select',
      required: true,
      options: [
        { label: 'GitHub', value: 'github' },
        { label: 'LinkedIn', value: 'linkedin' },
      ],
    },
    { name: 'providerId', type: 'text', required: true, unique: true, index: true },
    { name: 'displayName', type: 'text', required: true },
    { name: 'username', type: 'text' },
    { name: 'avatarUrl', type: 'text' },
    { name: 'profileUrl', type: 'text' },
    {
      name: 'verifiedAt',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
  ],
}
