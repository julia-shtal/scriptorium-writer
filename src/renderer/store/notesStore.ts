import { create } from 'zustand'
import type { Notes } from '@shared/types'
import { isAppError } from '@shared/errors'
import { api } from '@renderer/platform'

export type NotesLoadError = 'failed' | 'tooNew'

const DEBOUNCE_MS = 500
/** A failed save is retried on its own: the writer may have left the Notes view already. */
const RETRY_MS = 5000

interface NotesState {
  storyId: string | null
  /** Notes of `storyId`; null while loading and after a failed load. */
  notes: Notes | null
  loadError: NotesLoadError | null
  /** The last write failed. The edits stay in `unsaved` and are retried. */
  saveFailed: boolean
  /** Edits not on disk yet, by story id. An entry leaves only once its write succeeded. */
  unsaved: Record<string, Notes>
  load: (storyId: string) => Promise<void>
  update: (change: (notes: Notes) => Notes) => void
  /** Write everything unsaved. Never rejects: check `unsaved` afterwards. */
  flush: () => Promise<void>
  /** Drop pending edits of a story that no longer exists. */
  forget: (storyId: string) => void
}

let timer: ReturnType<typeof setTimeout> | null = null
let writes: Promise<void> = Promise.resolve()
let loadSeq = 0

function schedule(ms: number): void {
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    timer = null
    void useNotesStore.getState().flush()
  }, ms)
}

const without = (unsaved: Record<string, Notes>, storyId: string): Record<string, Notes> =>
  Object.fromEntries(Object.entries(unsaved).filter(([id]) => id !== storyId))

/**
 * The single writer of notes. It lives outside the view so that quitting the app, hiding
 * the page or leaving the view can all flush the same pending edits.
 */
export const useNotesStore = create<NotesState>((set, get) => ({
  storyId: null,
  notes: null,
  loadError: null,
  saveFailed: false,
  unsaved: {},

  load: async (storyId) => {
    const seq = ++loadSeq
    // Edits that have not reached disk are newer than the file.
    const pending = get().unsaved[storyId] ?? null
    set({ storyId, notes: pending, loadError: null })
    if (pending) return
    try {
      const notes = await api().readNotes(storyId)
      if (seq === loadSeq) set({ notes })
    } catch (err) {
      const tooNew = isAppError(err) && err.code === 'NOTES_SCHEMA_TOO_NEW'
      if (seq === loadSeq) set({ loadError: tooNew ? 'tooNew' : 'failed' })
    }
  },

  update: (change) => {
    const { storyId, notes, unsaved } = get()
    // No notes means nothing was read: writing now would replace a file we never saw.
    if (!storyId || !notes) return
    const next = change(notes)
    set({ notes: next, unsaved: { ...unsaved, [storyId]: next } })
    schedule(DEBOUNCE_MS)
  },

  flush: () => {
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
    // Chained, so two writes of one file never overlap.
    writes = writes.then(async () => {
      let failed = false
      for (const [storyId, notes] of Object.entries(get().unsaved)) {
        try {
          await api().saveNotes(storyId, notes)
          // Edits made while this write was running keep their entry and their own timer.
          if (get().unsaved[storyId] === notes) set({ unsaved: without(get().unsaved, storyId) })
        } catch {
          failed = failed || storyId in get().unsaved
        }
      }
      set({ saveFailed: failed })
      if (failed && !timer) schedule(RETRY_MS)
    })
    return writes
  },

  forget: (storyId) => set({ unsaved: without(get().unsaved, storyId) })
}))
