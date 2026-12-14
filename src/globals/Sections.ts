import type { GlobalConfig } from 'payload'

import { isAdmin } from '../access'
import { revalidateGlobals } from '../hooks/revalidate'

/**
 * Controls which sections render and in what order, without touching code.
 * Array order in the admin UI (drag handles) is the render order.
 */
export const Sections: GlobalConfig = {
  slug: 'sections',
  label: 'Page sections',
  access: {
    read: () => true,
    update: isAdmin,
  },
  hooks: {
    afterChange: [revalidateGlobals(['/', '/about'])],
  },
  fields: [
    {
      name: 'homepage',
      type: 'array',
      labels: { singular: 'Homepage section', plural: 'Homepage sections' },
      defaultValue: [
        { key: 'hero', enabled: true },
        { key: 'featuredProjects', enabled: true },
        { key: 'recommendations', enabled: true },
        { key: 'contact', enabled: true },
      ],
      fields: [
        {
          name: 'key',
          type: 'select',
          required: true,
          options: [
            { label: 'Hero', value: 'hero' },
            { label: 'Featured projects', value: 'featuredProjects' },
            { label: 'Recommendations', value: 'recommendations' },
            { label: 'Contact', value: 'contact' },
          ],
        },
        { name: 'enabled', type: 'checkbox', defaultValue: true },
      ],
    },
    {
      name: 'about',
      type: 'array',
      labels: { singular: 'About section', plural: 'About sections' },
      defaultValue: [
        { key: 'bio', enabled: true },
        { key: 'timeline', enabled: true },
        { key: 'now', enabled: true },
        { key: 'gallery', enabled: true },
        { key: 'socials', enabled: true },
      ],
      fields: [
        {
          name: 'key',
          type: 'select',
          required: true,
          options: [
            { label: 'Bio', value: 'bio' },
            { label: 'Gallery', value: 'gallery' },
            { label: 'Timeline', value: 'timeline' },
            { label: 'Currently', value: 'now' },
            { label: 'Socials', value: 'socials' },
          ],
        },
        { name: 'enabled', type: 'checkbox', defaultValue: true },
      ],
    },
  ],
}
