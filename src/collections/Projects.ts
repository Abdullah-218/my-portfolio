import type { CollectionConfig } from 'payload'

import { isAdmin, publishedOrAdmin } from '../access'
import { revalidateContent } from '../hooks/revalidate'
import { DEFAULT_SECTIONS } from '../lib/sections'

export const Projects: CollectionConfig = {
  slug: 'projects',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'pinned', 'featuredRank', 'published', 'updatedAt'],
    description:
      'The homepage shows the lowest featured ranks first. Raise "Featured count" in Site settings to show more.',
  },
  access: {
    read: publishedOrAdmin,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  hooks: {
    afterChange: [revalidateContent(['/', '/projects'], '/projects')],
    afterDelete: [revalidateContent(['/', '/projects'])],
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
              admin: { position: 'sidebar', description: 'URL segment, e.g. "trading-dashboard".' },
            },
            { name: 'shortDescription', type: 'textarea', required: true, maxLength: 220 },
            {
              name: 'sections',
              type: 'array',
              labels: { singular: 'Section', plural: 'Sections' },
              admin: {
                description:
                  'One block per case-study section. New projects start with the standard template — fill in the ones you need, delete the rest. Each heading becomes sticky "on this page" navigation.',
              },
              defaultValue: DEFAULT_SECTIONS.map((heading) => ({ heading })),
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
                  admin: { description: 'Screenshots shown under the section copy.' },
                  fields: [
                    { name: 'image', type: 'upload', relationTo: 'media', required: true },
                    { name: 'caption', type: 'text' },
                  ],
                },
              ],
            },
            {
              name: 'description',
              type: 'richText',
              admin: {
                description: 'Legacy free-form body. Only rendered when "Sections" is empty.',
              },
            },
            { name: 'role', type: 'text', admin: { description: 'e.g. "Sole developer".' } },
            { name: 'startedAt', type: 'date', admin: { position: 'sidebar' } },
            {
              name: 'endedAt',
              type: 'date',
              admin: {
                position: 'sidebar',
                description: 'Leave empty for an ongoing project.',
              },
            },
            {
              name: 'tech',
              type: 'array',
              labels: { singular: 'Technology', plural: 'Technologies' },
              fields: [{ name: 'label', type: 'text', required: true }],
            },
            { name: 'liveUrl', type: 'text' },
            { name: 'repoUrl', type: 'text' },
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
            {
              name: 'gallery',
              type: 'array',
              fields: [
                { name: 'image', type: 'upload', relationTo: 'media', required: true },
                {
                  name: 'caption',
                  type: 'text',
                  admin: { description: 'Tagline printed over the image.' },
                },
              ],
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
        description:
          'Pin to the top of /projects list. Pinned rows get a pin badge. The homepage selection ignores pins and follows Featured Rank.',
      },
    },
    {
      name: 'pinRank',
      type: 'number',
      min: 1,
      admin: {
        position: 'sidebar',
        description:
          'Priority among pinned projects: 1 comes first. Leave empty to order it by the normal list order.',
        condition: (data) => Boolean(data?.pinned),
      },
    },
    {
      name: 'featuredRank',
      type: 'number',
      min: 1,
      admin: {
        position: 'sidebar',
        description: '1 = first featured project. Leave empty to hide from the featured list.',
      },
    },
    { name: 'published', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar' } },
    {
      name: 'displayOrder',
      type: 'number',
      defaultValue: 0,
      admin: { position: 'sidebar', description: 'Order on /projects.' },
    },
  ],
}
