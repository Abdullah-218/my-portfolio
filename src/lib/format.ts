export function formatDate(input?: string | null): string {
  if (!input) return ''
  return new Date(input).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function formatMonth(input?: string | null): string {
  if (!input) return ''
  return new Date(input).toLocaleDateString('en-US', { year: 'numeric', month: 'short' })
}

export function yearOf(input?: string | null): string {
  return input ? new Date(input).getFullYear().toString() : ''
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}
