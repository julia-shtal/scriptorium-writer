import { useEffect, useRef, useState } from 'react'
import { IconArrowLeft, IconArrowRight } from '@tabler/icons-react'
import { useT } from '@renderer/i18n/useT'
import { format } from '@renderer/i18n/strings'
import { useNotesStore } from '@renderer/store/notesStore'
import { useStoryStore } from '@renderer/store/storyStore'
import { moveItem } from '@renderer/views/chapters-reorder'
import type { EventEntry, NoteEntry } from '@shared/types'
import { chapterNumbers } from './chapters'
import { EntryEditor } from './EntryEditor'
import { CharacterPicker, SingleChapterPicker, TextField } from './fields'
import { NotesAddButton } from './NotesAddButton'
import { charactersInEvents, inTellingOrder, layoutThreads, threadStyle } from './threads'
import { useEntryEditing } from './useEntryEditing'

/** Timeline as threads: events are knots, characters are the threads that run through them. */
export function TimelineSection(): JSX.Element {
  const t = useT()
  const events = useNotesStore((s) => s.notes?.timeline) ?? []
  const characters = useNotesStore((s) => s.notes?.characters) ?? []
  const chapterOrder = useStoryStore((s) => s.story?.chapterOrder) ?? []
  const { editing, shown, open, add, change, close, remove } = useEntryEditing('timeline', events)
  const [asTold, setAsTold] = useState(false)
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set())
  const scroller = useRef<HTMLDivElement>(null)

  // Looks follow the character list, so hiding one thread never recolors the others.
  const styleOf = (id: string): ReturnType<typeof threadStyle> =>
    threadStyle(characters.findIndex((c) => c.id === id))
  const threaded = charactersInEvents(characters, shown)
  const { width, height, knots, threads } = layoutThreads(
    asTold ? inTellingOrder(shown, chapterOrder) : shown,
    threaded.filter((c) => !hidden.has(c.id)),
    styleOf
  )

  // Keep the knot being edited in view: a new one is added at the far end, and "Earlier" /
  // "Later" move it. Only the diagram scrolls, never the page.
  const editingX = knots.find((k) => k.event.id === editing?.id)?.x
  useEffect(() => {
    const el = scroller.current
    if (!el || editingX === undefined) return
    if (editingX - 100 < el.scrollLeft || editingX + 100 > el.scrollLeft + el.clientWidth) {
      el.scrollTo({ left: editingX - el.clientWidth / 2 })
    }
  }, [editingX])

  const toggleThread = (id: string): void => {
    const next = new Set(hidden)
    if (!next.delete(id)) next.add(id)
    setHidden(next)
  }

  const knotMeta = (event: EventEntry): string => {
    const [chapter] = chapterNumbers(event.chapterId ? [event.chapterId] : [], chapterOrder)
    return [event.when, chapter && format(t.notes.chapterList, { list: String(chapter) })]
      .filter(Boolean)
      .join(' · ')
  }
  const knotLabel = (event: EventEntry): string => {
    const names = characters
      .filter((c: NoteEntry) => event.characterIds?.includes(c.id))
      .map((c) => c.name || t.notes.unnamed)
    return [event.name || t.notes.unnamed, knotMeta(event), names.join(', ')].filter(Boolean).join('. ')
  }

  const index = events.findIndex((x) => x.id === editing?.id)
  const move = (step: number): void =>
    useNotesStore.getState().update((n) => {
      const from = n.timeline.findIndex((x) => x.id === editing?.id)
      return { ...n, timeline: moveItem(n.timeline, from, from + step) }
    })

  return (
    <>
      <div className="notes-group-head">
        <div className="order-switch" role="group" aria-label={t.notes.orderLabel}>
          <button type="button" aria-pressed={!asTold} onClick={() => setAsTold(false)}>
            {t.notes.asItHappened}
          </button>
          <button type="button" aria-pressed={asTold} onClick={() => setAsTold(true)}>
            {t.notes.asItIsTold}
          </button>
        </div>
        <NotesAddButton label={t.notes.add} onClick={() => add()} />
      </div>

      {shown.length === 0 ? (
        <p className="notes-empty">{t.notes.timelineEmpty}</p>
      ) : (
        <div ref={scroller} className="threads">
          <div className="threads-canvas" style={{ minWidth: width, height }}>
            <svg aria-hidden="true">
              {threads.map(({ characterId, d, color, dash }) => (
                <path key={characterId} d={d} stroke={color} strokeDasharray={dash} />
              ))}
            </svg>
            {knots.map(({ event, x, y }) => (
              <button
                key={event.id}
                type="button"
                className="thread-knot"
                style={{ left: x, top: y }}
                aria-label={knotLabel(event)}
                aria-pressed={event.id === editing?.id}
                onClick={() => open(event)}
              >
                <span className="thread-knot-label">
                  <strong>{event.name || t.notes.unnamed}</strong>
                  <span>{knotMeta(event)}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {threaded.length > 0 && (
        <div className="threads-legend" role="group" aria-label={t.notes.characters}>
          {threaded.map((c) => {
            const { color, dash } = styleOf(c.id)
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={!hidden.has(c.id)}
                title={hidden.has(c.id) ? t.notes.showThread : t.notes.hideThread}
                onClick={() => toggleThread(c.id)}
              >
                <svg width="34" height="6" aria-hidden="true">
                  <path d="M2 3H34" stroke={color} strokeDasharray={dash} />
                </svg>
                {c.name || t.notes.unnamed}
              </button>
            )
          })}
        </div>
      )}

      {editing && (
        <EntryEditor
          key={editing.id}
          entry={editing}
          namePlaceholder={t.notes.titlePlaceholder}
          onChange={change}
          onClose={close}
          onDelete={remove}
        >
          <TextField label={t.notes.when} value={editing.when} onChange={(when) => change({ when })} />
          <CharacterPicker
            characters={characters}
            value={editing.characterIds}
            onChange={(characterIds) => change({ characterIds })}
          />
          <SingleChapterPicker
            value={editing.chapterId}
            onChange={(chapterId) => change({ chapterId })}
          />
          {/* The telling order comes from the chapters, so only the story order can be moved. */}
          {!asTold && index >= 0 && events.length > 1 && (
            <div className="thread-move">
              <button type="button" className="note-link" disabled={index === 0} onClick={() => move(-1)}>
                <IconArrowLeft size={15} /> {t.notes.moveEarlier}
              </button>
              <button
                type="button"
                className="note-link"
                disabled={index === events.length - 1}
                onClick={() => move(1)}
              >
                {t.notes.moveLater} <IconArrowRight size={15} />
              </button>
            </div>
          )}
        </EntryEditor>
      )}
    </>
  )
}
