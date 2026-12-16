import path from 'path'

const MIME_TYPES: Record<string, string> = {
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.webp': 'image/webp',
}

/**
 * Detect the type from the file's magic bytes. Needed because some uploads
 * have no usable extension: `path.extname('.jpg')` is `''`, so the extension
 * fallback would label a real JPEG as application/octet-stream.
 */
export function sniffContentType(bytes: Uint8Array): string | null {
  const startsWith = (signature: number[]) =>
    bytes.length >= signature.length && signature.every((byte, i) => bytes[i] === byte)

  if (startsWith([0xff, 0xd8, 0xff])) return 'image/jpeg'
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png'
  if (startsWith([0x25, 0x50, 0x44, 0x46])) return 'application/pdf'
  if (
    startsWith([0x52, 0x49, 0x46, 0x46]) &&
    bytes.length >= 12 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp'
  }
  return null
}

/** Content type for a file copied to Vercel Blob: magic bytes first, then extension. */
export function contentTypeFor(filename: string, bytes?: Uint8Array): string {
  if (bytes) {
    const sniffed = sniffContentType(bytes)
    if (sniffed) return sniffed
  }
  return MIME_TYPES[path.extname(filename).toLowerCase()] ?? 'application/octet-stream'
}
