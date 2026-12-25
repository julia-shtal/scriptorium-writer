import { IconPlus } from '@tabler/icons-react'

export function NotesAddButton({ label, onClick }: { label: string; onClick: () => void }): JSX.Element {
  return (
    <button type="button" className="notes-add" onClick={onClick}>
      <IconPlus size={15} /> {label}
    </button>
  )
}
