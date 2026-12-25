import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useT } from '@renderer/i18n/useT'
import { useNotesStore } from '@renderer/store/notesStore'
import type { NoteEntry } from '@shared/types'
import { EntryEditor } from './EntryEditor'
import { NotesAddButton } from './NotesAddButton'
import { useEntryEditing } from './useEntryEditing'
import type { ListKey } from './entries'

function NoteCard({ entry, onOpen }: { entry: NoteEntry; onOpen: () => void }): JSX.Element {
  const t = useT()
  const body = useRef<HTMLSpanElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [clipped, setClipped] = useState(false)

  // Whether four lines are enough depends on the card's width, so watch the size. While
  // expanded nothing is clipped, and the last answer is kept for the "Show less" button.
  useLayoutEffect(() => {
    const el = body.current
    if (!el || expanded) return
    const measure = (): void => setClipped(el.scrollHeight > el.clientHeight + 1)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [expanded, entry.body])

  return (
    <article className="note-card">
      <button type="button" className="note-card-open" onClick={onOpen}>
        <span className={`note-card-name${entry.name ? '' : ' note-card-name--unnamed'}`}>
          {entry.name || t.notes.unnamed}
        </span>
        <span ref={body} className={`note-card-body${expanded ? '' : ' note-card-body--clamped'}`}>
          {entry.body}
        </span>
      </button>
      {clipped && (
        <button
          type="button"
          className="note-card-more"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? t.notes.showLess : t.notes.showMore}
        </button>
      )}
    </article>
  )
}

/** Index cards; `editor` stands in, on a full row, for the entry being edited. */
export function CardGrid<T extends NoteEntry>({
  entries,
  editingId,
  editor,
  onOpen
}: {
  entries: T[]
  editingId: string | undefined
  editor: ReactNode
  onOpen: (entry: T) => void
}): JSX.Element {
  return (
    <div className="notes-cards">
      {entries.map((entry) =>
        entry.id === editingId ? (
          <Fragment key={entry.id}>{editor}</Fragment>
        ) : (
          <NoteCard key={entry.id} entry={entry} onOpen={() => onOpen(entry)} />
        )
      )}
    </div>
  )
}

/** A notes section that is nothing but a grid of index cards. */
export function CardSection({ section }: { section: ListKey }): JSX.Element {
  const t = useT()
  const entries = useNotesStore((s) => s.notes?.[section]) ?? []
  const { editing, shown, open, add, change, close, remove } = useEntryEditing(section, entries)

  return (
    <>
      <NotesAddButton label={t.notes.add} onClick={() => add()} />
      {shown.length === 0 && <p className="notes-empty">{t.notes.empty}</p>}
      <CardGrid
        entries={shown}
        editingId={editing?.id}
        onOpen={open}
        editor={
          editing && (
            <EntryEditor
              key={editing.id}
              entry={editing}
              namePlaceholder={
                section === 'characters' ? t.notes.namePlaceholder : t.notes.titlePlaceholder
              }
              onChange={change}
              onClose={close}
              onDelete={remove}
            />
          )
        }
      />
    </>
  )
}
