import type { EventEntry, NoteEntry } from '@shared/types'

/** Horizontal distance between events, and the room before the first and after the last. */
const STEP = 190
const SIDE = 110
/** Vertical distance between threads; leaves room for a two-line label above a knot. */
const LANE = 80
const TOP = 84
const BOTTOM = 44
/** Threads end far past the last event, and the drawing clips them at its right edge. */
const FAR = 20000

const COLORS = [
  '#8a3b2e', '#2f5d73', '#6b573c', '#5d6b2f', '#6d4569', '#96640f', '#3f6b5c', '#b04f1c'
]
const DASHES = ['none', '14 9', '2 9', '16 8 2 8']

export interface ThreadStyle {
  color: string
  dash: string
}
export interface Thread extends ThreadStyle {
  characterId: string
  d: string
}
export interface Knot {
  event: EventEntry
  x: number
  y: number
}
export interface ThreadLayout {
  width: number
  height: number
  knots: Knot[]
  threads: Thread[]
}

/** 32 distinct looks: neighbours differ in both color and dash, so color is never alone. */
export const threadStyle = (index: number): ThreadStyle => ({
  color: COLORS[index % COLORS.length],
  dash: DASHES[(index + Math.floor(index / COLORS.length)) % DASHES.length]
})

/** Characters that take part in at least one event, in list order. Unknown ids are ignored. */
export function charactersInEvents(characters: NoteEntry[], events: EventEntry[]): NoteEntry[] {
  const linked = new Set(events.flatMap((e) => e.characterIds ?? []))
  return characters.filter((c) => linked.has(c.id))
}

/**
 * Events in the order the book tells them. Events of one chapter keep their story order;
 * those with no chapter, or a deleted one, go last.
 */
export function inTellingOrder(events: EventEntry[], chapterOrder: readonly string[]): EventEntry[] {
  const at = (e: EventEntry): number => {
    const i = e.chapterId ? chapterOrder.indexOf(e.chapterId) : -1
    return i < 0 ? Infinity : i
  }
  // Compared, not subtracted: Infinity - Infinity is NaN. Array.sort is stable.
  return [...events].sort((a, b) => (at(a) === at(b) ? 0 : at(a) < at(b) ? -1 : 1))
}

/**
 * Place events left to right and run one thread per character through their events.
 *
 * Each thread has a lane of its own. A knot sits on the lane of one of its participants and
 * the others bend to it. No other thread can be on that lane, so a thread that touches a
 * knot always belongs to a participant. Events with no visible participant get a row above.
 */
export function layoutThreads(
  events: EventEntry[],
  characters: NoteEntry[],
  styleOf: (characterId: string) => ThreadStyle
): ThreadLayout {
  const participants = events.map((e) => characters.filter((c) => e.characterIds?.includes(c.id)))
  const spareRow = participants.some((p) => p.length === 0) ? 1 : 0
  const laneY = new Map(characters.map((c, i) => [c.id, TOP + (i + spareRow) * LANE]))
  const lane = (c: NoteEntry): number => laneY.get(c.id) as number

  const knots = events.map((event, i): Knot => {
    const p = participants[i]
    // The middle participant's lane keeps the bends short.
    const y = p.length > 0 ? lane(p[Math.floor((p.length - 1) / 2)]) : TOP
    return { event, x: SIDE + i * STEP, y }
  })

  const threads = characters.map((c): Thread => {
    let px = 0
    let py = lane(c)
    let d = `M0 ${py}`
    knots.forEach((knot, i) => {
      const p = participants[i]
      const place = p.indexOf(c)
      // Threads lie side by side inside the knot instead of hiding each other.
      const gap = p.length > 1 ? Math.min(7, 22 / (p.length - 1)) : 0
      const y = place < 0 ? lane(c) : knot.y + (place - (p.length - 1) / 2) * gap
      const mx = (px + knot.x) / 2
      d += ` C${mx} ${py} ${mx} ${y} ${knot.x} ${y}`
      px = knot.x
      py = y
    })
    return { characterId: c.id, d: `${d} L${FAR} ${py}`, ...styleOf(c.id) }
  })

  const rows = Math.max(1, characters.length + spareRow)
  return {
    width: SIDE * 2 + Math.max(0, events.length - 1) * STEP,
    height: TOP + (rows - 1) * LANE + BOTTOM,
    knots,
    threads
  }
}
