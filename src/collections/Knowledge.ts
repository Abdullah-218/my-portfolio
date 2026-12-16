import type { CollectionConfig, Field } from 'payload'

import { isAdmin, visibleOrAdmin } from '../access'

/**
 * Portfolio records that exist for the knowledge base: the assistant answers
 * from them, and visitors can read the public rows through the API. They are
 * listed in the admin under "Knowledge" and edit like every other collection.
 */

function knowledgeCollection(
  slug: string,
  labels: { singular: string; plural: string },
  fields: Field[],
  titleField: string,
): CollectionConfig {
  return {
    slug,
    labels,
    admin: {
      useAsTitle: titleField,
      defaultColumns: [titleField, 'visible', 'order'],
      description: 'Published content the portfolio assistant can answer from.',
      group: 'Knowledge',
    },
    access: {
      read: visibleOrAdmin,
      create: isAdmin,
      update: isAdmin,
      delete: isAdmin,
    },
    defaultSort: 'order',
    fields: [
      ...fields,
      { name: 'link', type: 'text', admin: { description: 'Optional public URL.' } },
      { name: 'order', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
      {
        name: 'visible',
        type: 'checkbox',
        defaultValue: true,
        admin: { position: 'sidebar', description: 'Uncheck to hide from the assistant.' },
      },
    ],
  }
}

export const WorkExperience = knowledgeCollection(
  'work-experience',
  { singular: 'Work experience', plural: 'Work experience' },
  [
    { name: 'role', type: 'text', required: true },
    { name: 'organization', type: 'text', required: true },
    {
      name: 'period',
      type: 'text',
      admin: { description: 'Free text, e.g. "Mar 2024 – present".' },
    },
    { name: 'location', type: 'text' },
    { name: 'summary', type: 'richText', admin: { description: 'What you did and shipped.' } },
  ],
  'role',
)

export const Education = knowledgeCollection(
  'education',
  { singular: 'Education', plural: 'Education' },
  [
    { name: 'qualification', type: 'text', required: true },
    {
      name: 'institution',
      type: 'text',
      admin: { description: 'Optional; leave blank when the institution name is not available.' },
    },
    { name: 'period', type: 'text', admin: { description: 'Free text, e.g. "2019 – 2023".' } },
    { name: 'location', type: 'text' },
    { name: 'summary', type: 'richText', admin: { description: 'Focus, thesis, relevant work.' } },
  ],
  'qualification',
)

export const Certifications = knowledgeCollection(
  'certifications',
  { singular: 'Certification', plural: 'Certifications' },
  [
    { name: 'title', type: 'text', required: true },
    { name: 'issuer', type: 'text', required: true },
    { name: 'issuedAt', type: 'text', admin: { description: 'Free text, e.g. "Aug 2024".' } },
    { name: 'credentialId', type: 'text' },
    { name: 'summary', type: 'textarea', admin: { description: 'One or two lines.' } },
  ],
  'title',
)

export const Achievements = knowledgeCollection(
  'achievements',
  { singular: 'Achievement', plural: 'Achievements' },
  [
    { name: 'title', type: 'text', required: true },
    { name: 'year', type: 'text' },
    { name: 'summary', type: 'textarea', required: true },
  ],
  'title',
)

export const Publications = knowledgeCollection(
  'publications',
  { singular: 'Publication', plural: 'Publications' },
  [
    { name: 'title', type: 'text', required: true },
    { name: 'venue', type: 'text', admin: { description: 'Blog, journal, conference, podcast…' } },
    { name: 'year', type: 'text' },
    { name: 'summary', type: 'textarea' },
  ],
  'title',
)
