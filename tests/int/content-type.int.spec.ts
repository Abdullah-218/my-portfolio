import { describe, expect, it } from 'vitest'

import { contentTypeFor, sniffContentType } from '@/lib/content-type'

const bytes = (...values: number[]) => new Uint8Array(values)

describe('contentTypeFor', () => {
  it('detects a JPEG stored under a dot-only filename like ".jpg"', () => {
    expect(contentTypeFor('.jpg', bytes(0xff, 0xd8, 0xff, 0xe0))).toBe('image/jpeg')
  })

  it('sniffs the real format regardless of the extension', () => {
    expect(contentTypeFor('photo.jpg', bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe(
      'image/png',
    )
    expect(contentTypeFor('resume.bin', bytes(0x25, 0x50, 0x44, 0x46, 0x2d))).toBe(
      'application/pdf',
    )
    expect(
      contentTypeFor(
        'anim.webp',
        bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50),
      ),
    ).toBe('image/webp')
  })

  it('falls back to the extension when bytes are absent or unrecognised', () => {
    expect(contentTypeFor('logo.PNG')).toBe('image/png')
    expect(contentTypeFor('Me', bytes(1, 2, 3))).toBe('application/octet-stream')
    expect(contentTypeFor('file.unknown')).toBe('application/octet-stream')
  })

  it('returns null from sniffContentType for empty input', () => {
    expect(sniffContentType(bytes())).toBeNull()
  })
})
