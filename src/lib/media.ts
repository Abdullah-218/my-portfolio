import type { Media } from '@/payload-types'

import { blobUrl } from './blob-url'

type SizeName = 'square' | 'card' | 'wide' | 'portrait' | 'gallery'
type MediaLike = number | Media | null | undefined

function asMedia(value: MediaLike): Media | null {
  return typeof value === 'object' && value !== null ? value : null
}

export function mediaUrl(value: MediaLike, size?: SizeName): string | null {
  const media = asMedia(value)
  if (!media) return null
  if (size) {
    const sized = media.sizes?.[size]
    if (sized?.url) return blobUrl(sized.url)
  }
  return blobUrl(media.url)
}

export function mediaAlt(value: MediaLike, fallback = ''): string {
  return asMedia(value)?.alt ?? fallback
}

export function mediaWidth(value: MediaLike, size?: SizeName): number | undefined {
  const media = asMedia(value)
  if (!media) return undefined
  if (size) {
    const sized = media.sizes?.[size]
    if (sized?.width) return sized.width
  }
  return media.width ?? undefined
}

export function mediaHeight(value: MediaLike, size?: SizeName): number | undefined {
  const media = asMedia(value)
  if (!media) return undefined
  if (size) {
    const sized = media.sizes?.[size]
    if (sized?.height) return sized.height
  }
  return media.height ?? undefined
}

/**
 * Focal point from Payload is 0-100 on both axes; CSS wants a percentage pair.
 */
export function mediaObjectPosition(value: MediaLike): string | undefined {
  const media = asMedia(value)
  if (!media?.focalX || !media?.focalY) return undefined
  return `${media.focalX}% ${media.focalY}%`
}

/**
 * Portrait frame shape for CSS aspect-ratio: a fixed ratio from settings, or the
 * image's own dimensions when the editor asks for the original framing.
 */
export function portraitAspect(value: MediaLike, ratio?: string | null): string {
  if (ratio === 'original') {
    const width = mediaWidth(value, 'portrait')
    const height = mediaHeight(value, 'portrait')
    if (width && height) return `${width} / ${height}`
  }
  return (ratio && ratio.includes(':') ? ratio : '3:4').replace(':', ' / ')
}
