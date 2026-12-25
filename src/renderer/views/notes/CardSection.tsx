import { useLayoutEffect, useRef, useState } from 'react'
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

/** A notes section as a grid of index cards; the open one takes a full row. */
export function CardSection({ section }: { section: ListKey }): JSX.Element {
  const t = useT()
  const list = useNotesStore((s) => s.notes?.[section]) as NoteEntry[] | undefined
  const { editing, open, add, change, close, remove } = useEntryEditing(section)
  const entries = list ?? []
  // A new entry joins the list only once something is typed. Showing it as part of the same
  // array keeps its editor mounted, and the cursor in place, at that moment.
  const isDraft = editing !== null && !entries.some((x) => x.id === editing.id)
  const shown = isDraft ? [...entries, editing] : entries

  const editor = editing && (
    <EntryEditor
      key={editing.id}
      entry={editing}
      namePlaceholder={section === 'characters' ? t.notes.namePlaceholder : t.notes.titlePlaceholder}
      onChange={change}
      onClose={close}
      onDelete={remove}
    />
  )

  return (
    <>
      <NotesAddButton onClick={add} />
      {shown.length === 0 && <p className="notes-empty">{t.notes.empty}</p>}
      <div className="notes-cards">
        {shown.map((entry) =>
          entry.id === editing?.id ? editor : <NoteCard key={entry.id} entry={entry} onOpen={() => open(entry)} />
        )}
      </div>
    </>
  )
}
