/**
 * Approximate reading time from a Payload/Lexical document.
 * Walks the JSON, collects text nodes, and divides by 200 words per minute.
 */
function collectText(node: unknown, out: string[]): void {
  if (!node || typeof node !== 'object') return

  if (Array.isArray(node)) {
    for (const child of node) collectText(child, out)
    return
  }

  const record = node as Record<string, unknown>
  if (typeof record.text === 'string') out.push(record.text)

  for (const value of Object.values(record)) {
    if (value && typeof value === 'object') collectText(value, out)
  }
}

export function readingMinutes(content: unknown): number {
  const parts: string[] = []
  collectText(content, parts)
  const words = parts.join(' ').trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 200))
}
