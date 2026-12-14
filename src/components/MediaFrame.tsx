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

/** Image with its tagline printed over the bottom-left corner. */
export default function MediaFrame({
  media,
  caption,
  alt,
  sizes = '(max-width: 900px) 100vw, 760px',
  priority = false,
  className,
}: Props) {
  const url = mediaUrl(media, 'wide')
  if (!url) return null

  return (
    <div className={className ? `media-frame ${className}` : 'media-frame'}>
      <Image
        src={url}
        alt={alt ?? mediaAlt(media, caption ?? '')}
        width={mediaWidth(media, 'wide') ?? 1280}
        height={mediaHeight(media, 'wide') ?? 720}
        sizes={sizes}
        priority={priority}
      />
      <span className="media-tag" aria-hidden="true">
        {mediaTagline(caption, media)}
      </span>
    </div>
  )
}
