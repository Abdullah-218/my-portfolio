import { postgresAdapter } from '@payloadcms/db-postgres'
import { resendAdapter } from '@payloadcms/email-resend'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Documents } from './collections/Documents'
import { Projects } from './collections/Projects'
import { Posts } from './collections/Posts'
import { Skills } from './collections/Skills'
import { TimelineEntries } from './collections/TimelineEntries'
import { NowItems } from './collections/NowItems'
import { GalleryShots } from './collections/GalleryShots'
import { RecommendationAuthors } from './collections/RecommendationAuthors'
import { Recommendations } from './collections/Recommendations'
import { ContactSubmissions } from './collections/ContactSubmissions'
import {
  Achievements,
  Certifications,
  Education,
  Publications,
  WorkExperience,
} from './collections/Knowledge'
import { SiteSettings } from './globals/SiteSettings'
import { Sections } from './globals/Sections'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// Optional: with RESEND_API_KEY set, Payload sends through Resend (used by the
// contact form notification). Without it, Payload's console transport logs mail.
const resendApiKey = process.env.RESEND_API_KEY

// Optional: with BLOB_READ_WRITE_TOKEN set (Vercel injects it automatically),
// uploads go to Vercel Blob instead of the local disk. Vercel's filesystem is
// read-only, so production requires this. Local dev keeps writing to
// public/media and public/documents because the token is absent.
const blobToken = process.env.BLOB_READ_WRITE_TOKEN

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: ' · Portfolio admin',
    },
  },
  collections: [
    Users,
    Media,
    Documents,
    Projects,
    Posts,
    Skills,
    TimelineEntries,
    NowItems,
    GalleryShots,
    RecommendationAuthors,
    Recommendations,
    ContactSubmissions,
    WorkExperience,
    Education,
    Certifications,
    Achievements,
    Publications,
  ],
  globals: [SiteSettings, Sections],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
  }),
  sharp,
  ...(resendApiKey
    ? {
        email: resendAdapter({
          apiKey: resendApiKey,
          defaultFromAddress: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev',
          defaultFromName: process.env.RESEND_FROM_NAME || 'Portfolio-Contact',
        }),
      }
    : {}),
  plugins: [
    vercelBlobStorage({
      enabled: Boolean(blobToken),
      token: blobToken,
      // Keep the upload schema identical in every environment. Without this the
      // plugin only adds its `prefix` field when a token is present, which would
      // make the local and production schemas diverge.
      alwaysInsertFields: true,
      collections: {
        // Hand out the public Blob URL directly instead of the
        // /api/media/file/* proxy. The proxy has to call Blob with the token
        // on every request, so a missing token there turns every upload into a
        // 500. Direct URLs are also what next.config.ts remotePatterns expects.
        media: { disablePayloadAccessControl: true },
        documents: { disablePayloadAccessControl: true },
      },
    }),
  ],
})
