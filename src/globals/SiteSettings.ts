import type { GlobalConfig } from 'payload'

import { isAdmin } from '../access'
import { revalidateGlobals } from '../hooks/revalidate'

/**
 * Everything "about you" that used to be hardcoded lives here.
 * One row, editable from /admin/globals/site-settings.
 */
export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site settings',
  access: {
    read: () => true,
    update: isAdmin,
  },
  hooks: {
    afterChange: [revalidateGlobals(['/', '/about', '/contact'])],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Profile',
          fields: [
            { name: 'name', type: 'text', required: true, defaultValue: 'Abdullah' },
            {
              name: 'headline',
              type: 'text',
              required: true,
              defaultValue: 'Full-stack developer',
              admin: { description: 'Your role line. Shown under the name in the hero.' },
            },
            {
              name: 'tagline',
              type: 'textarea',
              required: true,
              defaultValue:
                'I build backend systems, full-stack applications, and AI-powered solutions that turn complex ideas into practical products. From designing APIs to orchestrating AI agents, I enjoy figuring out how all the pieces fit together. Occasionally, the bugs have other plans.\n\nAlways building, always learning, and occasionally asking why it worked before I touched it.\nStill debugging life, but my code is getting better.',
              admin: {
                description:
                  'Your introduction shown on the homepage and About page. Separate paragraphs with a blank line.',
              },
            },
            {
              name: 'taglineHighlights',
              type: 'array',
              labels: { singular: 'Green phrase', plural: 'Green phrases' },
              defaultValue: [
                { phrase: 'why it worked before I touched it.' },
                { phrase: 'Still debugging life, but my code is getting better.' },
              ],
              admin: {
                description:
                  'Add exact phrases from your tagline to display in green on the homepage and About page.',
              },
              fields: [{ name: 'phrase', type: 'text', required: true }],
            },
            {
              name: 'handle',
              type: 'text',
              defaultValue: '@abdullah.dev',
              admin: {
                description:
                  'Your GitHub handle. Shown next to your name on the About page and as the linked author in every blog post byline.',
              },
            },
            {
              name: 'logo',
              type: 'upload',
              relationTo: 'media',
              admin: {
                description:
                  'Source mark for the browser-tab icon. The files actually served (public/favicon.ico, favicon-32x32.png, favicon-16x16.png, apple-touch-icon.png) are static exports of this logo — regenerate them if you replace it.',
              },
            },
            { name: 'portrait', type: 'upload', relationTo: 'media' },
            {
              name: 'portraitSize',
              type: 'select',
              defaultValue: '3:4',
              options: [
                { label: 'Portrait — 3 : 4', value: '3:4' },
                { label: 'Portrait — 4 : 5', value: '4:5' },
                { label: 'Square — 1 : 1', value: '1:1' },
                { label: 'Landscape — 4 : 3', value: '4:3' },
                { label: 'Landscape — 16 : 9', value: '16:9' },
                { label: 'Original — no crop', value: 'original' },
              ],
              admin: {
                description:
                  'Shape of the portrait frame on the home hero and the About page. Use "Original" to keep the photo exactly as uploaded.',
              },
            },
            {
              name: 'socials',
              type: 'array',
              admin: { description: 'Extra links shown in the footer.' },
              fields: [
                { name: 'label', type: 'text', required: true },
                { name: 'url', type: 'text', required: true },
              ],
            },
          ],
        },
        {
          label: 'Contact',
          fields: [
            { name: 'email', type: 'email', required: true, defaultValue: 'hello@example.com' },
            {
              name: 'location',
              type: 'text',
              defaultValue: 'Remote',
              admin: { description: 'Shown in the contact block, e.g. "Remote".' },
            },
            {
              name: 'timezone',
              type: 'text',
              admin: { description: 'Appended to the location, e.g. "GMT+5".' },
            },
            { name: 'availabilityOpen', type: 'checkbox', defaultValue: true },
            {
              name: 'availabilityLabel',
              type: 'text',
              defaultValue: 'open to roles & freelance',
              admin: { description: 'The status value in the contact block.' },
            },
            {
              name: 'stack',
              type: 'text',
              defaultValue: 'TS / Next / Postgres / LLMs',
              admin: { description: 'The stack value in the contact block.' },
            },
            { name: 'githubUrl', type: 'text' },
            { name: 'linkedinUrl', type: 'text' },
            {
              name: 'calendlyUrl',
              type: 'text',
              admin: {
                description:
                  'Scheduling link that creates a Google Meet automatically (Cal.com, Calendly or a Google Calendar appointment schedule with Google Meet connected). Leave empty to fall back to a prefilled Google Calendar invite.',
              },
            },
            {
              name: 'meetingLabel',
              type: 'text',
              admin: { description: 'Button label. Defaults to "schedule a meeting".' },
            },
            {
              name: 'resumeFile',
              type: 'upload',
              relationTo: 'documents',
              admin: {
                description:
                  'Upload the PDF in Documents, then select it here. Used by the About page resume row, the hero button and the terminal.',
              },
            },
            {
              name: 'resumeUrl',
              type: 'text',
              admin: {
                description: 'Fallback external link, used only when no PDF is uploaded above.',
              },
            },
          ],
        },
        {
          label: 'About',
          fields: [
            {
              name: 'about',
              type: 'richText',
              admin: { description: 'The long-form bio on /about.' },
            },
            {
              name: 'galleryCount',
              type: 'number',
              defaultValue: 5,
              min: 1,
              max: 24,
              admin: {
                description:
                  'How many Gallery shots the "A few moments" strip shows, in Gallery order.',
              },
            },
          ],
        },
        {
          label: 'Homepage',
          fields: [
            {
              name: 'featuredCount',
              type: 'number',
              required: true,
              defaultValue: 3,
              min: 1,
              max: 12,
              admin: {
                description:
                  'How many featured projects the homepage shows, chosen by featured rank.',
              },
            },
          ],
        },
        {
          label: 'SEO',
          fields: [
            { name: 'metaTitle', type: 'text' },
            { name: 'metaDescription', type: 'textarea' },
            { name: 'ogImage', type: 'upload', relationTo: 'media' },
          ],
        },
      ],
    },
  ],
}
