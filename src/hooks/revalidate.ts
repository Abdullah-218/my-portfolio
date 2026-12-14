import { revalidatePath } from 'next/cache'

/**
 * Next caches public pages for 60s (ISR). Payload writes should not wait that long,
 * so every content mutation invalidates the affected routes immediately.
 * Wrapped in try/catch because the same hooks also run in CLI scripts (seed),
 * where there is no request context to revalidate.
 */
function safeRevalidate(path: string) {
  try {
    revalidatePath(path)
  } catch {
    // no-op outside a request (e.g. seed scripts)
  }
}

type HookArgs = { doc?: { slug?: string | null } | null }

export function revalidateContent(paths: string[], detailBase?: string) {
  return async ({ doc }: HookArgs) => {
    for (const path of paths) safeRevalidate(path)
    if (detailBase && doc?.slug) safeRevalidate(`${detailBase}/${doc.slug}`)
  }
}

export function revalidateGlobals(paths: string[]) {
  return async () => {
    for (const path of paths) safeRevalidate(path)
  }
}
