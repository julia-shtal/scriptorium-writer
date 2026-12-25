import { useId, type ReactNode } from 'react'
import { useT } from '@renderer/i18n/useT'
import { useStoryStore } from '@renderer/store/storyStore'
import type { IconRef, NoteEntry } from '@shared/types'
import { ICONS, iconUrl, resolveIcon, type IconGroup } from './icons'

/** A caption over a control or a group of buttons. */
function Field({ label, children }: { label: string; children: ReactNode }): JSX.Element {
  const id = useId()
  return (
    <div className="note-field" role="group" aria-labelledby={id}>
      <span id={id} className="note-field-label">
        {label}
      </span>
      {children}
    </div>
  )
}

export function TextField({
  label,
  value,
  onChange
}: {
  label: string
  value: string | undefined
  onChange: (value: string) => void
}): JSX.Element {
  return (
    <label className="note-field">
      <span className="note-field-label">{label}</span>
      <input value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}

export function IconPicker({
  group,
  value,
  onChange
}: {
  group: IconGroup
  value: IconRef | undefined
  onChange: (icon: IconRef) => void
}): JSX.Element {
  const t = useT()
  const current = resolveIcon(value, group)
  return (
    <Field label={t.notes.picture}>
      <div className={`icon-picker icon-picker--${group}`}>
        {ICONS[group].map((id) => (
          <button
            key={id}
            type="button"
            title={t.noteIcons[id]}
            aria-label={t.noteIcons[id]}
            aria-pressed={id === current}
            onClick={() => onChange(`builtin:${id}`)}
          >
            <img src={iconUrl(id)} alt="" draggable={false} />
          </button>
        ))}
      </div>
    </Field>
  )
}

/** Toggle buttons for picking entries by id. */
function Chips({
  options,
  picked,
  onToggle
}: {
  options: { id: string; label: string }[]
  picked: readonly string[]
  onToggle: (id: string) => void
}): JSX.Element {
  return (
    <div className="note-chips">
      {options.map(({ id, label }) => (
        <button key={id} type="button" aria-pressed={picked.includes(id)} onClick={() => onToggle(id)}>
          {label}
        </button>
      ))}
    </div>
  )
}

const toggled = (ids: readonly string[], id: string): string[] =>
  ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]

const useChapterOptions = (): { id: string; label: string }[] =>
  useStoryStore((s) => s.chapters).map((ch, i) => ({ id: ch.id, label: `${i + 1}. ${ch.title}` }))

/** Any number of chapters. */
export function ChapterPicker({
  value,
  onChange
}: {
  value: string[] | undefined
  onChange: (chapterIds: string[]) => void
}): JSX.Element | null {
  const t = useT()
  const options = useChapterOptions()
  if (options.length === 0) return null
  const picked = value ?? []
  return (
    <Field label={t.notes.seenIn}>
      <Chips options={options} picked={picked} onToggle={(id) => onChange(toggled(picked, id))} />
    </Field>
  )
}

/** One chapter or none: picking the current one again clears it. */
export function SingleChapterPicker({
  value,
  onChange
}: {
  value: string | undefined
  onChange: (chapterId: string | undefined) => void
}): JSX.Element | null {
  const t = useT()
  const options = useChapterOptions()
  if (options.length === 0) return null
  return (
    <Field label={t.notes.toldIn}>
      <Chips
        options={options}
        picked={value ? [value] : []}
        onToggle={(id) => onChange(id === value ? undefined : id)}
      />
    </Field>
  )
}

export function CharacterPicker({
  value,
  characters,
  onChange
}: {
  value: string[] | undefined
  characters: NoteEntry[]
  onChange: (characterIds: string[]) => void
}): JSX.Element {
  const t = useT()
  const picked = value ?? []
  return (
    <Field label={t.notes.participants}>
      {characters.length === 0 ? (
        <span className="notes-empty">{t.notes.noCharacters}</span>
      ) : (
        <Chips
          options={characters.map((c) => ({ id: c.id, label: c.name || t.notes.unnamed }))}
          picked={picked}
          onToggle={(id) => onChange(toggled(picked, id))}
        />
      )}
    </Field>
  )
}
