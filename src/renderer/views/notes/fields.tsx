import { useId, type ReactNode } from 'react'
import { useT } from '@renderer/i18n/useT'
import { useStoryStore } from '@renderer/store/storyStore'
import type { IconRef } from '@shared/types'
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

export function ChapterPicker({
  value,
  onChange
}: {
  value: string[] | undefined
  onChange: (chapterIds: string[]) => void
}): JSX.Element | null {
  const t = useT()
  const chapters = useStoryStore((s) => s.chapters)
  if (chapters.length === 0) return null
  const picked = value ?? []
  return (
    <Field label={t.notes.seenIn}>
      <div className="chapter-picker">
        {chapters.map((ch, i) => {
          const on = picked.includes(ch.id)
          return (
            <button
              key={ch.id}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? picked.filter((x) => x !== ch.id) : [...picked, ch.id])}
            >
              {i + 1}. {ch.title}
            </button>
          )
        })}
      </div>
    </Field>
  )
}
