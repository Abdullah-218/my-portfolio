/**
 * One-off: copy every file referenced by the `media` and `documents` collections
 * from local disk into Vercel Blob.
 *
 * Run this once after connecting a Blob store, before the first production
 * deploy. It is idempotent — re-running overwrites the same keys — and it never
 * writes to the database, so it cannot corrupt content.
 *
 *   BLOB_READ_WRITE_TOKEN=vercel_blob_rw_... npx tsx src/scripts/upload-to-blob.ts
 *
 * Add `--dry-run` to list what would be uploaded without touching the store.
 * Add `--prune-missing` to also delete database rows whose files do not exist on
 * disk (broken records that would render as broken images).
 */
import { put } from '@vercel/blob'
import 'dotenv/config'
import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(dirname, '../..')

const token = process.env.BLOB_READ_WRITE_TOKEN
const dryRun = process.argv.includes('--dry-run')
const pruneMissing = process.argv.includes('--prune-missing')

type Target = {
  /** Collection slug, used only for reporting. */
  label: string
  /** Directory the files currently live in. */
  dir: string
  /** Filenames as stored in the database. */
  filenames: string[]
  /** Database rows whose files are absent from disk, keyed by filename. */
  brokenRows: Map<string, number>
}

/**
 * Every filename the database knows about, including the generated image sizes.
 * Blob keys are the bare filenames because both collections use an empty
 * `prefix` and a null `_objectKey`, which is what the adapter resolves to.
 */
async function collectFilenames(): Promise<Target[]> {
  const { getPayload } = await import('payload')
  const config = (await import('../payload.config')).default
  const payload = await getPayload({ config })

  const media = await payload.find({
    collection: 'media',
    depth: 0,
    limit: 0,
    overrideAccess: true,
    pagination: false,
  })

  const mediaFilenames = new Set<string>()
  const brokenMedia = new Map<string, number>()
  for (const doc of media.docs) {
    if (doc.filename) {
      mediaFilenames.add(doc.filename)
      brokenMedia.set(doc.filename, doc.id)
    }
    for (const size of Object.values(doc.sizes ?? {})) {
      if (size?.filename) mediaFilenames.add(size.filename)
    }
  }

  const documents = await payload.find({
    collection: 'documents',
    depth: 0,
    limit: 0,
    overrideAccess: true,
    pagination: false,
  })

  const documentFilenames = new Set<string>()
  const brokenDocuments = new Map<string, number>()
  for (const doc of documents.docs) {
    if (doc.filename) {
      documentFilenames.add(doc.filename)
      brokenDocuments.set(doc.filename, doc.id)
    }
  }

  await payload.destroy()

  return [
    {
      label: 'media',
      dir: path.join(repoRoot, 'public/media'),
      filenames: [...mediaFilenames].sort(),
      brokenRows: brokenMedia,
    },
    {
      label: 'documents',
      dir: path.join(repoRoot, 'public/documents'),
      filenames: [...documentFilenames].sort(),
      brokenRows: brokenDocuments,
    },
  ]
}

const MIME_TYPES: Record<string, string> = {
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.webp': 'image/webp',
}

function contentTypeFor(filename: string): string {
  return MIME_TYPES[path.extname(filename).toLowerCase()] ?? 'application/octet-stream'
}

async function main() {
  if (!token && !dryRun) {
    throw new Error('BLOB_READ_WRITE_TOKEN is required (or pass --dry-run).')
  }

  const targets = await collectFilenames()

  let uploaded = 0
  const missing: string[] = []
  const brokenRows: { collection: 'media' | 'documents'; id: number; filename: string }[] = []

  for (const target of targets) {
    console.log(`\n${target.label}: ${target.filenames.length} files`)

    for (const filename of target.filenames) {
      const filePath = path.join(target.dir, filename)

      let body: Buffer
      try {
        body = await fs.readFile(filePath)
      } catch {
        missing.push(`${target.label}/${filename}`)
        const id = target.brokenRows.get(filename)
        if (id !== undefined) {
          brokenRows.push({
            collection: target.label as 'media' | 'documents',
            id,
            filename,
          })
        }
        continue
      }

      if (dryRun) {
        console.log(`  would upload ${filename} (${body.byteLength} bytes)`)
        uploaded += 1
        continue
      }

      // `allowOverwrite` keeps this re-runnable; the key is the bare filename so
      // it matches what the adapter generates for these documents.
      await put(filename, body, {
        access: 'public',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: contentTypeFor(filename),
        token,
      })

      uploaded += 1
      console.log(`  uploaded ${filename} (${body.byteLength} bytes)`)
    }
  }

  console.log(`\n${dryRun ? 'Would upload' : 'Uploaded'}: ${uploaded}`)
  if (missing.length) {
    console.log(`\nMissing on disk (${missing.length}):`)
    for (const entry of missing) console.log(`  ${entry}`)
  }

  if (brokenRows.length) {
    console.log(`\nBroken records (${brokenRows.length}) — file absent from disk:`)
    for (const row of brokenRows) {
      console.log(`  ${row.collection} id=${row.id} filename=${JSON.stringify(row.filename)}`)
    }

    if (pruneMissing) {
      const { getPayload } = await import('payload')
      const config = (await import('../payload.config')).default
      const payload = await getPayload({ config })

      for (const row of brokenRows) {
        await payload.delete({
          collection: row.collection,
          id: row.id,
          overrideAccess: true,
        })
        console.log(`  deleted ${row.collection} id=${row.id}`)
      }

      await payload.destroy()
    } else {
      console.log('  (re-run with --prune-missing to delete these rows)')
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
