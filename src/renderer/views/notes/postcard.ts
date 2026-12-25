const hash = (id: string): number => {
  let h = 0
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return h
}

/** Look of a postcard, derived from the entry id so a card keeps its greeting and tilt. */
export const greetingIndex = (id: string, count: number): number => hash(id) % count
/** Degrees, -2 to 2 in half steps. */
export const tilt = (id: string): number => (Math.floor(hash(id) / 7) % 9) / 2 - 2
