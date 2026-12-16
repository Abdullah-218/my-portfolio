/**
 * Public base URL of the Vercel Blob store, e.g.
 * `https://g5ohsfo80ipezs9m.public.blob.vercel-storage.com`.
 *
 * The store id is already part of every image URL, so exposing it is safe.
 * Read lazily so tests and local dev can change it at runtime.
 */
function blobBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_BLOB_BASE_URL
  const productionDefault = process.env.VERCEL
    ? 'https://g5ohsfo80ipezs9m.public.blob.vercel-storage.com'
    : ''
  return (configured || productionDefault).replace(/\/+$/, '')
}

const UPLOAD_PROXY = /^\/api\/(?:media|documents)\/file\//

function encodeBlobPath(path: string): string {
  return path
    .split(/(%[0-9a-f]{2})/gi)
    .map((part) =>
      /^%[0-9a-f]{2}$/i.test(part)
        ? part
        : encodeURI(part).replace(/[?#]/g, (character) => (character === '?' ? '%3F' : '%23')),
    )
    .join('')
}

/**
 * Rewrite a Payload upload URL to its direct public Blob URL.
 *
 * Payload stores `/api/media/file/<name>` in the database and the Blob plugin
 * rewrites it on read. When the plugin is disabled — no `BLOB_READ_WRITE_TOKEN`
 * in the running environment — the stored value is served as-is, and that proxy
 * route 500s on Vercel because the files only exist in Blob. Rewriting here
 * keeps images working in that case.
 *
 * Without `NEXT_PUBLIC_BLOB_BASE_URL` the URL is returned untouched, so local
 * dev keeps reading uploads from `public/media` and `public/documents`.
 */
export function blobUrl(url: string | null | undefined): string | null {
  if (!url) return null
  const base = blobBaseUrl()
  if (!base || !UPLOAD_PROXY.test(url)) return url
  const key = encodeBlobPath(url.replace(UPLOAD_PROXY, ''))
  return `${base}/${key}`
}
