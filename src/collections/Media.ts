import type { CollectionConfig } from 'payload'
import path from 'path'
import { fileURLToPath } from 'url'

import { isAdmin } from '../access'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

/**
 * Single source of truth for every uploaded image.
 *
 * `crop` + `focalPoint` enable Payload's built-in cropper in the admin UI:
 * the editor opens the image, picks a ratio, drags the focal point and saves.
 * The ratios below show up as crop presets so cards, portraits and galleries
 * always receive an image framed for their slot.
 */
export const Media: CollectionConfig = {
  slug: 'media',
  admin: {
    useAsTitle: 'alt',
    defaultColumns: ['alt', 'filename', 'mimeType', 'filesize', 'updatedAt'],
    description: 'Upload once, then pick a crop ratio and focal point for each placement.',
  },
  access: {
    read: () => true,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  upload: {
    staticDir: path.resolve(dirname, '../../public/media'),
    focalPoint: true,
    crop: true,
    mimeTypes: ['image/*'],
    adminThumbnail: 'square',
    imageSizes: [
      { name: 'square', width: 600, height: 600, crop: 'center', position: 'centre' },
      { name: 'card', width: 960, height: 600, crop: 'center', position: 'centre' },
      { name: 'wide', width: 1600, height: 900, crop: 'center', position: 'centre' },
      { name: 'portrait', width: 900, height: 1200, crop: 'center', position: 'centre' },
      { name: 'gallery', width: 1200, height: 900, crop: 'center', position: 'centre' },
    ],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
      admin: { description: 'Describe the image for screen readers and SEO.' },
    },
    {
      name: 'caption',
      type: 'text',
    },
  ],
}
