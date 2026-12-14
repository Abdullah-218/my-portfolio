export type Pinnable = { pinned?: boolean | null; pinRank?: number | null }

/**
 * Moves pinned items to the front of a list.
 *
 * Pinned items with a pinRank come first (1 before 2 …), then pinned items
 * without a rank, then everything else in the order it arrived in.
 */
export function sortPinnedFirst<T extends Pinnable>(items: readonly T[]): T[] {
  const pinned: T[] = []
  const rest: T[] = []

  for (const item of items) {
    if (item.pinned) pinned.push(item)
    else rest.push(item)
  }

  // Array.prototype.sort is stable, so equal ranks keep their original order.
  pinned.sort(
    (a, b) => (a.pinRank ?? Number.POSITIVE_INFINITY) - (b.pinRank ?? Number.POSITIVE_INFINITY),
  )

  return [...pinned, ...rest]
}
