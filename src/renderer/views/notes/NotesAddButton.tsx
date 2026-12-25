import { IconPlus } from '@tabler/icons-react'
import { useT } from '@renderer/i18n/useT'

export function NotesAddButton({ onClick }: { onClick: () => void }): JSX.Element {
  const t = useT()
  return (
    <button type="button" className="notes-add" onClick={onClick}>
      <IconPlus size={15} /> {t.notes.add}
    </button>
  )
}
