import { afterEach, describe, expect, it } from 'vitest'

import { blobUrl } from '@/lib/blob-url'

const BASE = 'https://store123.public.blob.vercel-storage.com'

afterEach(() => {
  delete process.env.NEXT_PUBLIC_BLOB_BASE_URL
  delete process.env.VERCEL
})

describe('blobUrl', () => {
  it('rewrites Payload upload proxy URLs to the public Blob store', () => {
    process.env.NEXT_PUBLIC_BLOB_BASE_URL = BASE
    expect(blobUrl('/api/media/file/System Architecture.jpeg')).toBe(
      `${BASE}/System%20Architecture.jpeg`,
    )
    expect(blobUrl('/api/media/file/System%20Architecture.jpeg')).toBe(
      `${BASE}/System%20Architecture.jpeg`,
    )
    expect(blobUrl('/api/media/file/literal%2520name.png')).toBe(
      `${BASE}/literal%2520name.png`,
    )
    expect(blobUrl('/api/media/file/Me-600x600.png')).toBe(`${BASE}/Me-600x600.png`)
    expect(blobUrl('/api/documents/file/Abdullah_Resume.pdf')).toBe(
      `${BASE}/Abdullah_Resume.pdf`,
    )
  })

  it('tolerates a trailing slash on the configured base URL', () => {
    process.env.NEXT_PUBLIC_BLOB_BASE_URL = `${BASE}/`
    expect(blobUrl('/api/media/file/Me')).toBe(`${BASE}/Me`)
  })

  it('leaves URLs untouched when no base URL is configured', () => {
    expect(blobUrl('/api/media/file/Me')).toBe('/api/media/file/Me')
  })

  it('uses the production Blob store when running on Vercel without an override', () => {
    process.env.VERCEL = '1'
    expect(blobUrl('/api/media/file/Me')).toBe(
      'https://g5ohsfo80ipezs9m.public.blob.vercel-storage.com/Me',
    )
  })

  it('leaves already-absolute and unrelated URLs untouched', () => {
    process.env.NEXT_PUBLIC_BLOB_BASE_URL = BASE
    expect(blobUrl(`${BASE}/Me`)).toBe(`${BASE}/Me`)
    expect(blobUrl('https://example.com/photo.png')).toBe('https://example.com/photo.png')
    expect(blobUrl('/images/hero.png')).toBe('/images/hero.png')
  })

  it('returns null for empty input', () => {
    process.env.NEXT_PUBLIC_BLOB_BASE_URL = BASE
    expect(blobUrl(null)).toBeNull()
    expect(blobUrl(undefined)).toBeNull()
    expect(blobUrl('')).toBeNull()
  })
})
