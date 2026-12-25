import { useCallback, useEffect, useRef, useState } from 'react'
import type { NoteEntry } from '@shared/types'
import { useNotesStore } from '@renderer/store/notesStore'
import { isEmptyEntry, putEntry, removeEntry, type EntryOf, type ListKey } from './entries'

export interface EntryEditing<K extends ListKey> {
  /** The entry open in the editor. A new one is not in the list until something is typed. */
  editing: EntryOf<K> | null
  /** The section's entries, plus a new one that is not stored yet. */
  shown: EntryOf<K>[]
  open: (entry: EntryOf<K>) => void
  /** Open a new entry; returns its id. */
  add: (initial?: Partial<EntryOf<K>>) => string
  change: (patch: Partial<EntryOf<K>>) => void
  close: () => void
  remove: () => void
}

/**
 * Open/add/close rules shared by every notes section: one entry is open at a time, edits
 * go to the store as they are typed, and an entry closed with nothing in it is dropped.
 */
export function useEntryEditing<K extends ListKey>(
  key: K,
  entries: EntryOf<K>[]
): EntryEditing<K> {
  // The entry as it was when opened; `entries` holds the live copy once it is stored.
  const [opened, setOpened] = useState<EntryOf<K> | null>(null)
  const stored = opened && entries.find((x) => x.id === opened.id)
  const editing = stored ?? opened

  const editingRef = useRef<EntryOf<K> | null>(null)
  editingRef.current = editing

  const discardIfEmpty = useCallback((): void => {
    const entry = editingRef.current
    if (!entry || !isEmptyEntry(entry)) return
    const list = useNotesStore.getState().notes?.[key] as NoteEntry[] | undefined
    if (list?.some((x) => x.id === entry.id)) {
      useNotesStore.getState().update((n) => removeEntry(n, key, entry.id))
    }
  }, [key])

  // Leaving the section closes the editor too.
  useEffect(() => discardIfEmpty, [discardIfEmpty])

  const open = (entry: EntryOf<K>): void => {
    discardIfEmpty()
    setOpened(entry)
  }
  return {
    editing,
    // A new entry is stored only once something is typed. Listing it with the others from
    // the start keeps its editor mounted, and the cursor in place, at that moment.
    shown: editing && !stored ? [...entries, editing] : entries,
    open,
    add: (initial) => {
      const id = crypto.randomUUID()
      open({ id, name: '', body: '', ...initial } as EntryOf<K>)
      return id
    },
    change: (patch) => {
      // The ref, not `editing`: two changes in one event must both survive.
      const entry = editingRef.current
      if (!entry) return
      const next = { ...entry, ...patch }
      editingRef.current = next
      useNotesStore.getState().update((n) => putEntry(n, key, next))
    },
    close: () => {
      discardIfEmpty()
      setOpened(null)
    },
    remove: () => {
      const id = editingRef.current?.id
      if (id) useNotesStore.getState().update((n) => removeEntry(n, key, id))
      setOpened(null)
    }
  }
}
