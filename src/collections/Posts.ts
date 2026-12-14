import type { CollectionConfig } from 'payload'

import { isAdmin, publishedOrAdmin } from '../access'
import { revalidateContent } from '../hooks/revalidate'

export const Posts: CollectionConfig = {
  slug: 'posts',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'pinned', 'publishedAt', 'published', 'updatedAt'],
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
            {
              name: 'sections',
              type: 'array',
              label: 'Key topics',
              labels: { singular: 'Key topic', plural: 'Key topics' },
              admin: {
                description:
                  'The body of the post, one block per key topic. Each heading becomes sticky "On this page" navigation — add as many topics as you need, give each its content, and attach images to any topic.',
              },
              fields: [
                {
                  name: 'heading',
                  type: 'text',
                  required: true,
                  admin: { description: 'Rendered with a leading "##" and used as the anchor.' },
                },
                { name: 'body', type: 'richText' },
                {
                  name: 'images',
                  type: 'array',
                  labels: { singular: 'Image', plural: 'Images' },
                  admin: { description: 'Images shown under the topic copy.' },
                  fields: [
                    { name: 'image', type: 'upload', relationTo: 'media', required: true },
                    { name: 'caption', type: 'text' },
                  ],
                },
              ],
            },
            {
              name: 'content',
              type: 'richText',
              admin: {
                description: 'Legacy free-form body. Only shown when "Key topics" is empty.',
              },
              validate: (
                value: unknown,
                { siblingData }: { siblingData?: { sections?: unknown[] | null } },
              ) => {
                if (value) return true
                const sections = siblingData?.sections
                if (Array.isArray(sections) && sections.length > 0) return true
                return 'Add at least one key topic, or write a body here.'
              },
            },
            {
              name: 'tags',
              type: 'array',
              admin: {
                description:
                  'Keywords printed as #chips above the post title. The first keyword is highlighted.',
              },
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
      name: 'pinned',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        description: 'Pin to the top of /blog. Pinned cards get a pin badge.',
      },
    },
    {
      name: 'pinRank',
      type: 'number',
      min: 1,
      admin: {
        position: 'sidebar',
        description:
          'Priority among pinned posts: 1 comes first. Leave empty to order it by publish date.',
        condition: (data) => Boolean(data?.pinned),
      },
    },
    {
      name: 'publishedAt',
      type: 'date',
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } },
    },
    { name: 'published', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar' } },
  ],
}
