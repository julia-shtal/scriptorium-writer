import { useEffect } from 'react'
import { IconPlus, IconTrash } from '@tabler/icons-react'
import { useStoryStore } from '@renderer/store/storyStore'
import { useNotesStore } from '@renderer/store/notesStore'
import { useT } from '@renderer/i18n/useT'
import type { NoteEntry } from '@shared/types'

// Fixed Notes categories from the data model. `key` is the persisted category
// key and the stable `t.notes[key]` dictionary key — never the display string.
type ListKey = 'characters' | 'locations' | 'world' | 'timeline'
const SECTION_KEYS: ListKey[] = ['characters', 'locations', 'world', 'timeline']

export function NotesView(): JSX.Element {
  const storyId = useStoryStore((s) => s.story?.id)
  const t = useT()
  const loadedId = useNotesStore((s) => s.storyId)
  const notes = useNotesStore((s) => s.notes)
  const loadError = useNotesStore((s) => s.loadError)
  const saveFailed = useNotesStore((s) => s.saveFailed)
  const { load, update, flush } = useNotesStore.getState()

  useEffect(() => {
    if (!storyId) return
    void load(storyId)
    // Leaving the view or switching stories must not wait for the debounce.
    return () => void flush()
  }, [storyId, load, flush])

  const setList = (key: ListKey, change: (list: NoteEntry[]) => NoteEntry[]): void =>
    update((n) => ({ ...n, [key]: change(n[key]) }))
  const setEntry = (key: ListKey, id: string, patch: Partial<NoteEntry>): void =>
    setList(key, (list) => list.map((x) => (x.id === id ? { ...x, ...patch } : x)))

  if (!storyId) return <div style={{ padding: 34 }}>{t.notes.noStory}</div>
  if (loadedId === storyId && loadError) {
    return (
      <div className="notes-error" role="alert" style={{ padding: 34 }}>
        {loadError === 'tooNew' ? t.notes.loadTooNew : t.notes.loadFailed}
        {loadError === 'failed' && (
          <button className="retry-btn" onClick={() => void load(storyId)}>
            {t.editor.retry}
          </button>
        )}
      </div>
    )
  }
  if (loadedId !== storyId || !notes) return <div style={{ padding: 34 }}>{t.notes.loading}</div>

  return (
    <div className="notes-view">
      {saveFailed && (
        <div className="notes-error" role="alert">
          {t.notes.saveFailed}
          <button className="retry-btn" onClick={() => void flush()}>
            {t.editor.retry}
          </button>
        </div>
      )}
      {SECTION_KEYS.map((key) => (
        <section key={key} className="notes-section">
          <div className="notes-section-head">
            <h3>{t.notes[key]}</h3>
            <button
              className="linkish"
              onClick={() => setList(key, (l) => [...l, { id: crypto.randomUUID(), name: '', body: '' }])}
            >
              <IconPlus size={15} /> {t.notes.add}
            </button>
          </div>
          {notes[key].map((entry) => (
            <div key={entry.id} className="notes-entry">
              <input
                placeholder={t.notes.namePlaceholder}
                value={entry.name}
                onChange={(e) => setEntry(key, entry.id, { name: e.target.value })}
              />
              <textarea
                placeholder={t.notes.bodyPlaceholder}
                rows={2}
                value={entry.body}
                onChange={(e) => setEntry(key, entry.id, { body: e.target.value })}
              />
              <button
                className="linkish"
                onClick={() => setList(key, (l) => l.filter((x) => x.id !== entry.id))}
              >
                <IconTrash size={15} />
              </button>
            </div>
          ))}
        </section>
      ))}
      <section className="notes-section">
        <h3>{t.notes.scratch}</h3>
        <textarea
          className="notes-scratch"
          rows={8}
          value={notes.scratch}
          onChange={(e) => {
            const scratch = e.target.value
            update((n) => ({ ...n, scratch }))
          }}
        />
      </section>
    </div>
  )
}
