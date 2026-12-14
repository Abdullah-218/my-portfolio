import type { CollectionConfig } from 'payload'

import { isAdmin, visibleOrAdmin } from '../access'
import { revalidateContent } from '../hooks/revalidate'

export const GalleryShots: CollectionConfig = {
  slug: 'gallery-shots',
  labels: { singular: 'Gallery shot', plural: 'Gallery' },
  admin: {
    useAsTitle: 'caption',
    defaultColumns: ['caption', 'image', 'order', 'visible'],
    description: 'Lifestyle photos on the About page. Crop and focal point are set on the image itself.',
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
    { name: 'image', type: 'upload', relationTo: 'media', required: true },
    {
      name: 'caption',
      type: 'text',
      admin: {
        description: 'Tagline printed over the photo, e.g. "~/me/coffee.webp". Defaults to ~/me/<file>.',
      },
    },
    { name: 'order', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
    { name: 'visible', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
  ],
}
