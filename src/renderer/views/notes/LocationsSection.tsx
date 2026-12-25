import { useEffect, useRef, useState } from 'react'
import { IconPencil, IconRotate } from '@tabler/icons-react'
import { useT } from '@renderer/i18n/useT'
import { format } from '@renderer/i18n/strings'
import { useNotesStore } from '@renderer/store/notesStore'
import { useStoryStore } from '@renderer/store/storyStore'
import type { LocationEntry } from '@shared/types'
import { chapterNumbers } from './chapters'
import { EntryEditor } from './EntryEditor'
import { ChapterPicker, IconPicker, TextField } from './fields'
import { iconUrl, resolveIcon } from './icons'
import { NotesAddButton } from './NotesAddButton'
import { greetingIndex, tilt } from './postcard'
import { useEntryEditing } from './useEntryEditing'

function Postcard({ entry, onEdit }: { entry: LocationEntry; onEdit: () => void }): JSX.Element {
  const t = useT()
  const order = useStoryStore((s) => s.story?.chapterOrder)
  const [flipped, setFlipped] = useState(false)
  const turned = useRef(false)
  const root = useRef<HTMLElement>(null)

  // Only the visible side is in the page, so the focused button goes away with its side.
  useEffect(() => {
    if (turned.current) root.current?.querySelector('button')?.focus({ preventScroll: true })
  }, [flipped])
  const flip = (): void => {
    turned.current = true
    setFlipped(!flipped)
  }

  const icon = resolveIcon(entry.icon, 'places')
  const name = entry.name || t.notes.unnamed
  const greetings = [t.notes.greeting1, t.notes.greeting2, t.notes.greeting3, t.notes.greeting4]
  const chapters = chapterNumbers(entry.chapterIds, order ?? [])

  return (
    <article
      ref={root}
      className={`postcard${turned.current ? ' postcard--turned' : ''}`}
      key={flipped ? 'back' : 'front'}
      style={{ rotate: `${tilt(entry.id)}deg` }}
    >
      {flipped ? (
        <div
          className="postcard-back"
          onClick={() => {
            // A drag that selected some text is not a tap.
            if (!window.getSelection()?.toString()) flip()
          }}
        >
          <div className="postcard-head">
            <strong className="postcard-title">{name}</strong>
            {chapters.length > 0 && (
              <span className="postcard-stamp">
                {format(t.notes.chapterList, { list: chapters.join(', ') })}
              </span>
            )}
          </div>
          <p className="postcard-text">{entry.body}</p>
          {entry.senses && <p className="postcard-senses">{entry.senses}</p>}
          <div className="postcard-actions" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="note-link" onClick={flip}>
              <IconRotate size={15} /> {t.notes.turnOver}
            </button>
            <button type="button" className="note-link" onClick={onEdit}>
              <IconPencil size={15} /> {t.notes.edit}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="postcard-front" title={t.notes.turnOver} onClick={flip}>
          <span className="postcard-picture">
            <img src={iconUrl(icon)} alt={t.noteIcons[icon]} draggable={false} />
          </span>
          <span className="postcard-greeting">{greetings[greetingIndex(entry.id, greetings.length)]}</span>
          <strong className="postcard-name">{name}</strong>
        </button>
      )}
    </article>
  )
}

/** Locations as postcards: a picture in front, the note on the back. */
export function LocationsSection(): JSX.Element {
  const t = useT()
  const entries = useNotesStore((s) => s.notes?.locations) ?? []
  const { editing, shown, open, add, change, close, remove } = useEntryEditing('locations', entries)

  return (
    <>
      <NotesAddButton label={t.notes.add} onClick={() => add()} />
      {shown.length === 0 && <p className="notes-empty">{t.notes.empty}</p>}
      <div className="postcards">
        {shown.map((entry) =>
          entry.id === editing?.id ? (
            <EntryEditor
              key={entry.id}
              entry={editing}
              namePlaceholder={t.notes.titlePlaceholder}
              onChange={change}
              onClose={close}
              onDelete={remove}
            >
              <TextField
                label={t.notes.senses}
                value={editing.senses}
                onChange={(senses) => change({ senses })}
              />
              <IconPicker group="places" value={editing.icon} onChange={(icon) => change({ icon })} />
              <ChapterPicker value={editing.chapterIds} onChange={(chapterIds) => change({ chapterIds })} />
            </EntryEditor>
          ) : (
            <Postcard key={entry.id} entry={entry} onEdit={() => open(entry)} />
          )
        )}
      </div>
    </>
  )
}
