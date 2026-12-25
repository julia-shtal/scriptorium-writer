import { useEffect, useRef, type KeyboardEvent } from 'react'
import { useStoryStore } from '@renderer/store/storyStore'
import { useNotesStore } from '@renderer/store/notesStore'
import { useUiStore } from '@renderer/store/uiStore'
import { useT } from '@renderer/i18n/useT'
import type { NoteSection } from '@renderer/search/searchStory'
import { CharactersSection } from './notes/CharactersSection'
import { LocationsSection } from './notes/LocationsSection'
import { TimelineSection } from './notes/TimelineSection'
import { WorldSection } from './notes/WorldSection'

// Fixed Notes categories from the data model. The key is the persisted category key and
// the stable `t.notes[key]` dictionary key — never the display string.
const SECTIONS: NoteSection[] = ['characters', 'locations', 'world', 'timeline', 'scratch']

function SectionTabs({ counts }: { counts: Record<NoteSection, number> }): JSX.Element {
  const t = useT()
  const active = useUiStore((s) => s.notesSection)
  const setActive = useUiStore((s) => s.setNotesSection)
  const row = useRef<HTMLDivElement>(null)

  const onKeyDown = (e: KeyboardEvent): void => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (step === 0) return
    const next = (SECTIONS.indexOf(active) + step + SECTIONS.length) % SECTIONS.length
    setActive(SECTIONS[next])
    row.current?.querySelectorAll('button')[next]?.focus()
  }

  return (
    <div ref={row} className="notes-tabs" role="tablist" aria-label={t.nav.notes} onKeyDown={onKeyDown}>
      {SECTIONS.map((key) => (
        <button
          key={key}
          type="button"
          role="tab"
          id={`notes-tab-${key}`}
          aria-controls="notes-panel"
          aria-selected={key === active}
          tabIndex={key === active ? 0 : -1}
          className="notes-tab"
          onClick={() => setActive(key)}
        >
          {t.notes[key]}
          {counts[key] > 0 && <span className="notes-tab-count">{counts[key]}</span>}
        </button>
      ))}
    </div>
  )
}

export function NotesView(): JSX.Element {
  const storyId = useStoryStore((s) => s.story?.id)
  const t = useT()
  const loadedId = useNotesStore((s) => s.storyId)
  const notes = useNotesStore((s) => s.notes)
  const loadError = useNotesStore((s) => s.loadError)
  const saveFailed = useNotesStore((s) => s.saveFailed)
  const section = useUiStore((s) => s.notesSection)
  const { load, update, flush } = useNotesStore.getState()

  useEffect(() => {
    if (!storyId) return
    void load(storyId)
    // Leaving the view or switching stories must not wait for the debounce.
    return () => void flush()
  }, [storyId, load, flush])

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

  const counts: Record<NoteSection, number> = {
    characters: notes.characters.length,
    locations: notes.locations.length,
    world: notes.world.length,
    timeline: notes.timeline.length,
    scratch: 0
  }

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
      <SectionTabs counts={counts} />
      <div id="notes-panel" className="notes-panel" role="tabpanel" aria-labelledby={`notes-tab-${section}`}>
        {section === 'scratch' ? (
          <textarea
            className="notes-scratch"
            aria-label={t.notes.scratch}
            value={notes.scratch}
            onChange={(e) => {
              const scratch = e.target.value
              update((n) => ({ ...n, scratch }))
            }}
          />
        ) : // Keyed: an editor left open must not carry over to another story.
        section === 'locations' ? (
          <LocationsSection key={storyId} />
        ) : section === 'world' ? (
          <WorldSection key={storyId} />
        ) : section === 'timeline' ? (
          <TimelineSection key={storyId} />
        ) : (
          <CharactersSection key={storyId} />
        )}
      </div>
    </div>
  )
}
