/** Linked chapter numbers in story order. Ids of deleted chapters are skipped. */
export function chapterNumbers(ids: readonly string[] | undefined, order: readonly string[]): number[] {
  if (!ids) return []
  const linked = new Set(ids)
  return order.flatMap((id, i) => (linked.has(id) ? [i + 1] : []))
}
