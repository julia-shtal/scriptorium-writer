import type { NoteEntry, Notes } from '@shared/types'

/** Notes sections that hold a list of entries; `scratch` is free text. */
export type ListKey = 'characters' | 'locations' | 'world' | 'timeline'
export type EntryOf<K extends ListKey> = Notes[K][number]

const isBlank = (value: unknown): boolean =>
  value === undefined ||
  (typeof value === 'string' && value.trim() === '') ||
  (Array.isArray(value) && value.length === 0)

/** True when the writer has filled in nothing: the id and the kind come from the app. */
export const isEmptyEntry = (entry: NoteEntry): boolean =>
  Object.entries(entry).every(
    ([field, value]) => field === 'id' || field === 'kind' || isBlank(value)
  )

/** Replace the entry with the same id, or append it when it is new. */
export function putEntry<K extends ListKey>(notes: Notes, key: K, entry: EntryOf<K>): Notes {
  const list = notes[key] as NoteEntry[]
  const next = list.some((x) => x.id === entry.id)
    ? list.map((x) => (x.id === entry.id ? entry : x))
    : [...list, entry]
  return { ...notes, [key]: next }
}

export function removeEntry(notes: Notes, key: ListKey, id: string): Notes {
  return { ...notes, [key]: (notes[key] as NoteEntry[]).filter((x) => x.id !== id) }
}
