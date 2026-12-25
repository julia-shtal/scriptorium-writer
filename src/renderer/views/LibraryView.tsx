import { useEffect, useState } from 'react'
import { IconBooks, IconTrash, IconPlus } from '@tabler/icons-react'
import { useStoryStore } from '@renderer/store/storyStore'
import { useNotesStore } from '@renderer/store/notesStore'
import { useEditorStore } from '@renderer/store/editorStore'
import { useUiStore } from '@renderer/store/uiStore'
import { ConfirmDialog } from '@renderer/components/ConfirmDialog'
import { BackupNudge } from '@renderer/components/BackupNudge'
import { useSettingsStore } from '@renderer/store/settingsStore'
import { useT } from '@renderer/i18n/useT'
import { format } from '@renderer/i18n/strings'
import { plural } from '@renderer/i18n/plural'
import type { StorySummary } from '@shared/types'
import { api } from '@renderer/platform'
import { formatDate } from './format'

export function LibraryView(): JSX.Element {
  const [rows, setRows] = useState<StorySummary[]>([])
  const [title, setTitle] = useState('')
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const setActiveView = useUiStore((s) => s.setActiveView)
  const language = useSettingsStore((s) => s.settings?.language ?? 'ru')
  const t = useT()

  const refresh = async (): Promise<void> => setRows(await api().listStories())
  useEffect(() => {
    void refresh()
  }, [])

  const open = async (id: string): Promise<void> => {
    await useStoryStore.getState().openStory(id)
    setActiveView('editor')
  }
  const create = async (): Promise<void> => {
    if (!title.trim()) return
    await api().createStory({ title: title.trim() })
    setTitle('')
    await refresh()
  }
  const remove = async (id: string): Promise<void> => {
    await api().deleteStory(id)
    useNotesStore.getState().forget(id)
    setConfirmId(null)
    // If we just deleted the story currently open in the editor, close it so the UI
    // doesn't keep showing a deleted story's chapters/history/editor.
    if (useStoryStore.getState().story?.id === id) {
      useEditorStore.getState().closeChapter()
      useStoryStore.getState().close()
    }
    await refresh()
  }

  // The story targeted by the open delete-confirmation dialog, if it's still present.
  const confirmTarget = confirmId ? rows.find((x) => x.id === confirmId) : undefined

  return (
    <div className="library-view">
      <BackupNudge storyCount={rows.length} />
      <div className="library-head">
        <span className="library-title">
          <IconBooks size={18} /> {t.library.title} · {rows.length}
        </span>
        <div className="library-create">
          <input
            value={title}
            placeholder={t.library.createPlaceholder}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void create()}
          />
          <button className="linkish" disabled={!title.trim()} onClick={() => void create()}>
            <IconPlus size={15} /> {t.library.createButton}
          </button>
        </div>
      </div>
      <ul className="library-list">
        {rows.map((r) => (
          <li key={r.id} className="library-card" onClick={() => void open(r.id)}>
            <span className="library-card-title">{r.title}</span>
            <span className={`chip chip-${r.status}`}>{t.status[r.status]}</span>
            <span className="library-meta">
              {format(t.library.meta, {
                chapters: `${r.chapterCount} ${plural(r.chapterCount, t.plurals.chapters, language)}`,
                words: `${r.wordCount} ${plural(r.wordCount, t.plurals.words, language)}`
              })}
            </span>
            <span className="library-meta">{formatDate(r.updatedAt, language)}</span>
            <button
              className="linkish"
              onClick={(e) => {
                e.stopPropagation()
                setConfirmId(r.id)
              }}
            >
              <IconTrash size={15} />
            </button>
          </li>
        ))}
        {rows.length === 0 && <li className="library-empty">{t.library.empty}</li>}
      </ul>
      {confirmTarget && (
        <ConfirmDialog
          title={t.library.deleteConfirmTitle}
          message={format(t.library.deleteConfirmMessage, { title: confirmTarget.title })}
          onConfirm={() => void remove(confirmTarget.id)}
          onCancel={() => setConfirmId(null)}
        />
      )}
    </div>
  )
}
