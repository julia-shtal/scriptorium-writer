import { useT } from '@renderer/i18n/useT'
import { useNotesStore } from '@renderer/store/notesStore'
import { CardGrid } from './CardGrid'
import { EntryEditor } from './EntryEditor'
import { NotesAddButton } from './NotesAddButton'
import { useEntryEditing } from './useEntryEditing'

/** Characters as a grid of index cards. */
export function CharactersSection(): JSX.Element {
  const t = useT()
  const entries = useNotesStore((s) => s.notes?.characters) ?? []
  const { editing, shown, open, add, change, close, remove } = useEntryEditing('characters', entries)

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
              namePlaceholder={t.notes.namePlaceholder}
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
