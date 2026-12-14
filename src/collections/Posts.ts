import type { CollectionConfig } from 'payload'

import { isAdmin, publishedOrAdmin } from '../access'
import { revalidateContent } from '../hooks/revalidate'

export const Posts: CollectionConfig = {
  slug: 'posts',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'publishedAt', 'published', 'updatedAt'],
  },
  access: {
    read: publishedOrAdmin,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  hooks: {
    afterChange: [revalidateContent(['/', '/blog', '/rss.xml', '/sitemap.xml'], '/blog')],
    afterDelete: [revalidateContent(['/', '/blog', '/rss.xml', '/sitemap.xml'])],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Content',
          fields: [
            { name: 'title', type: 'text', required: true },
            {
              name: 'slug',
              type: 'text',
              required: true,
              unique: true,
              index: true,
              admin: { position: 'sidebar' },
            },
            { name: 'excerpt', type: 'textarea', required: true, maxLength: 280 },
            { name: 'content', type: 'richText', required: true },
            {
              name: 'tags',
              type: 'array',
              fields: [{ name: 'label', type: 'text', required: true }],
            },
          ],
        },
        {
          label: 'Media',
          fields: [
            { name: 'coverImage', type: 'upload', relationTo: 'media' },
            {
              name: 'coverCaption',
              type: 'text',
              admin: { description: 'Tagline printed over the cover image.' },
            },
          ],
        },
      ],
    },
    {
      name: 'publishedAt',
      type: 'date',
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } },
    },
    { name: 'published', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar' } },
  ],
}
