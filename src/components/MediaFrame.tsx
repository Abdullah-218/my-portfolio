import Image from 'next/image'

import { mediaAlt, mediaHeight, mediaUrl, mediaWidth } from '@/lib/media'
import { mediaTagline } from '@/lib/media-label'

type Props = {
  media: Parameters<typeof mediaUrl>[0]
  caption?: string | null
  alt?: string
  sizes?: string
  priority?: boolean
  className?: string
}

/**
 * Image with its tagline printed over the bottom-left corner.
 *
 * Uses the original upload rather than a pre-cropped derivative and keeps the
 * image's own aspect ratio, so diagrams and screenshots are never cut off.
 */
export default function MediaFrame({
  media,
  caption,
  alt,
  sizes = '(max-width: 900px) 100vw, 880px',
  priority = false,
  className,
}: Props) {
  const url = mediaUrl(media)
  if (!url) return null

  return (
    <div className={className ? `media-frame ${className}` : 'media-frame'}>
      <Image
        src={url}
        alt={alt ?? mediaAlt(media, caption ?? '')}
        width={mediaWidth(media) ?? 1280}
        height={mediaHeight(media) ?? 720}
        sizes={sizes}
        priority={priority}
      />
      <span className="media-tag" aria-hidden="true">
        {mediaTagline(caption, media)}
      </span>
    </div>
  )
}
