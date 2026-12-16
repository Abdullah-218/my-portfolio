import type { SiteSetting } from '@/payload-types'

import { blobUrl } from './blob-url'

/** The uploaded PDF wins; the external link is only a fallback. */
export function resumeUrlOf(
  settings: Pick<SiteSetting, 'resumeFile' | 'resumeUrl'>,
): string | null {
  const file = settings.resumeFile
  if (file && typeof file === 'object' && file.url) return blobUrl(file.url)
  return settings.resumeUrl || null
}

/** Filename suggested when the visitor downloads the résumé. */
export function resumeDownloadName(settings: Pick<SiteSetting, 'resumeFile'>): string {
  const file = settings.resumeFile
  if (file && typeof file === 'object' && file.filename) return file.filename
  return 'resume.pdf'
}
