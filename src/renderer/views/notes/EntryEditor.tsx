import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useT } from '@renderer/i18n/useT'
import type { NoteEntry } from '@shared/types'

/** Grows with its text; CSS caps the height at about half the screen. */
function GrowingTextarea({
  value,
  label,
  onChange
}: {
  value: string
  label: string
  onChange: (value: string) => void
}): JSX.Element {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const { scrollTop } = el
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`
    el.scrollTop = scrollTop
  }, [value])
  return (
    <textarea
      ref={ref}
      rows={3}
      placeholder={label}
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}

/** Deletes on the second tap; moving focus away takes the first one back. */
function DeleteButton({ onDelete }: { onDelete: () => void }): JSX.Element {
  const t = useT()
  const [armed, setArmed] = useState(false)
  return (
    <button
      type="button"
      className={`note-delete${armed ? ' note-delete--armed' : ''}`}
      onClick={() => (armed ? onDelete() : setArmed(true))}
      onBlur={() => setArmed(false)}
    >
      {armed ? t.notes.deleteConfirm : t.notes.delete}
    </button>
  )
}

interface Props {
  entry: NoteEntry
  namePlaceholder: string
  onChange: (patch: Partial<NoteEntry>) => void
  onClose: () => void
  onDelete: () => void
  /** Section-specific fields, below the note text. */
  children?: ReactNode
}

/** The one editor every notes section uses. Mount it with `key={entry.id}`. */
export function EntryEditor({
  entry,
  namePlaceholder,
  onChange,
  onClose,
  onDelete,
  children
}: Props): JSX.Element {
  const t = useT()
  const root = useRef<HTMLDivElement>(null)
  const name = useRef<HTMLInputElement>(null)
  const isNew = useRef(entry.name === '')

  useEffect(() => {
    if (isNew.current) name.current?.focus()
    root.current?.scrollIntoView({ block: 'nearest' })
  }, [])

  return (
    <div
      ref={root}
      className="note-editor"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
      }}
    >
      <input
        ref={name}
        placeholder={namePlaceholder}
        aria-label={namePlaceholder}
        value={entry.name}
        onChange={(e) => onChange({ name: e.target.value })}
      />
      <GrowingTextarea
        label={t.notes.bodyPlaceholder}
        value={entry.body}
        onChange={(body) => onChange({ body })}
      />
      {children}
      <div className="note-editor-actions">
        <DeleteButton onDelete={onDelete} />
        <button type="button" className="note-done" onClick={onClose}>
          {t.notes.done}
        </button>
      </div>
    </div>
  )
}
