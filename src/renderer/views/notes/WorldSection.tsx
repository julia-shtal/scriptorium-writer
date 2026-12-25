import { useRef, useState } from 'react'
import { IconPencil } from '@tabler/icons-react'
import { useT } from '@renderer/i18n/useT'
import { format } from '@renderer/i18n/strings'
import { useNotesStore } from '@renderer/store/notesStore'
import { useStoryStore } from '@renderer/store/storyStore'
import type { ObjectEntry } from '@shared/types'
import { CardGrid } from './CardSection'
import { chapterNumbers } from './chapters'
import { EntryEditor } from './EntryEditor'
import { ChapterPicker, IconPicker, TextField } from './fields'
import { iconUrl, resolveIcon } from './icons'
import { NotesAddButton } from './NotesAddButton'
import { useEntryEditing } from './useEntryEditing'

function MuseumLabel({ entry, onEdit }: { entry: ObjectEntry; onEdit: () => void }): JSX.Element {
  const t = useT()
  const order = useStoryStore((s) => s.story?.chapterOrder)
  const chapters = chapterNumbers(entry.chapterIds, order ?? [])
  return (
    <>
      <h4>{entry.name || t.notes.unnamed}</h4>
      {entry.body && <p className="cabinet-story">{entry.body}</p>}
      {entry.owners && (
        <div className="cabinet-fact">
          <span className="note-field-label">{t.notes.owners}</span>
          {entry.owners}
        </div>
      )}
      {chapters.length > 0 && (
        <div className="cabinet-fact">
          <span className="note-field-label">{t.notes.seenIn}</span>
          {format(t.notes.chapterList, { list: chapters.join(', ') })}
        </div>
      )}
      <button type="button" className="note-link" onClick={onEdit}>
        <IconPencil size={15} /> {t.notes.edit}
      </button>
    </>
  )
}

/**
 * World: objects stand in the cabinet, everything else (laws, customs) is a plain list.
 * Both are one persisted list, told apart by `kind`, so an entry can move either way.
 */
export function WorldSection(): JSX.Element {
  const t = useT()
  const entries = useNotesStore((s) => s.notes?.world) ?? []
  const { editing, shown, open, add, change, close, remove } = useEntryEditing('world', entries)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const label = useRef<HTMLElement>(null)

  const objects = shown.filter((x) => x.kind === 'object')
  const rules = shown.filter((x) => x.kind !== 'object')
  const editingObject = editing?.kind === 'object' ? editing : null
  const selected = editingObject ?? objects.find((x) => x.id === selectedId) ?? objects[0]

  const pick = (entry: ObjectEntry): void => {
    if (entry.id === editing?.id) return
    close()
    setSelectedId(entry.id)
    // In a narrow window the label is below the shelves and may be off screen.
    requestAnimationFrame(() => label.current?.scrollIntoView({ block: 'nearest' }))
  }

  const editor = editing && (
    <EntryEditor
      key={editing.id}
      entry={editing}
      namePlaceholder={t.notes.titlePlaceholder}
      onChange={change}
      onClose={close}
      onDelete={remove}
    >
      {editingObject && (
        <>
          <TextField
            label={t.notes.owners}
            value={editing.owners}
            onChange={(owners) => change({ owners })}
          />
          <IconPicker group="objects" value={editing.icon} onChange={(icon) => change({ icon })} />
          <ChapterPicker value={editing.chapterIds} onChange={(chapterIds) => change({ chapterIds })} />
        </>
      )}
      <button
        type="button"
        className="note-link"
        onClick={() => {
          setSelectedId(editing.id)
          change({ kind: editingObject ? undefined : 'object' })
        }}
      >
        {editingObject ? t.notes.moveToRules : t.notes.moveToCabinet}
      </button>
    </EntryEditor>
  )

  return (
    <>
      <section className="notes-group">
        <div className="notes-group-head">
          <h3>{t.notes.cabinet}</h3>
          <NotesAddButton label={t.notes.add} onClick={() => setSelectedId(add({ kind: 'object' }))} />
        </div>
        {selected ? (
          <div className="cabinet">
            <div className="cabinet-shelves">
              {objects.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className="cabinet-niche"
                  aria-pressed={entry.id === selected.id}
                  onClick={() => pick(entry)}
                >
                  <img src={iconUrl(resolveIcon(entry.icon, 'objects'))} alt="" draggable={false} />
                  <span className="cabinet-plate">{entry.name || t.notes.unnamed}</span>
                </button>
              ))}
            </div>
            <aside ref={label} className="cabinet-label">
              <div className="cabinet-label-inner">
                {editingObject ? editor : <MuseumLabel entry={selected} onEdit={() => open(selected)} />}
              </div>
            </aside>
          </div>
        ) : (
          <p className="notes-empty">{t.notes.cabinetEmpty}</p>
        )}
      </section>

      <section className="notes-group">
        <div className="notes-group-head">
          <h3>{t.notes.rules}</h3>
          <NotesAddButton label={t.notes.add} onClick={() => add()} />
        </div>
        {rules.length === 0 ? (
          <p className="notes-empty">{t.notes.rulesEmpty}</p>
        ) : (
          <CardGrid entries={rules} editingId={editing?.id} editor={editor} onOpen={open} />
        )}
      </section>
    </>
  )
}
