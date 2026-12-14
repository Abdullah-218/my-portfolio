type MediaLike = { filename?: string | null; alt?: string | null } | number | null | undefined

const JUNK =
  /^(img|image|photo|screenshot|untitled|dsc|jpg|jpeg|png|webp|gif|avif|heic)[\d-]*$|^\d+$/

function asMedia(value: MediaLike) {
  return typeof value === 'object' && value !== null ? value : null
}

function cleanSlug(value?: string | null) {
  if (!value) return ''
  const slug = value
    .replace(/\.[a-z0-9]+$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  return slug && !JUNK.test(slug) ? slug : ''
}

/**
 * Tagline printed over an image. Uses the admin caption when set, otherwise a
 * short `~/me/<name>` path derived from the upload, falling back to `~/me`.
 */
export function mediaTagline(caption: string | null | undefined, media: MediaLike): string {
  if (caption && caption.trim()) return caption.trim()

  const record = asMedia(media)
  const slug = cleanSlug(record?.filename) || cleanSlug(record?.alt)

  return slug ? `~/me/${slug}` : '~/me'
}
