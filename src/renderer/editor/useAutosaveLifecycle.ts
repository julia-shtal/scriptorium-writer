// src/renderer/editor/useAutosaveLifecycle.ts
import { useEffect } from 'react'
import { useEditorStore } from '@renderer/store/editorStore'
import { useNotesStore } from '@renderer/store/notesStore'
import { useUiStore } from '@renderer/store/uiStore'
import { getPlatform } from '@renderer/platform'

/**
 * Registers the lifecycle flush triggers that don't originate from typing:
 *  - window `blur` → flush (leaving the app shouldn't strand unsaved edits);
 *  - the page being hidden → flush (Android and the PWA may be killed in the background
 *    without ever firing `blur`);
 *  - the main-process quit handshake (the platform lifecycle's onQuitFlush) → flush.
 *  - the main-process update-downloaded push (M12) → surface the update notice.
 * Each of them covers both the open chapter and the notes. Mounted once at the app root. The lifecycle capability is optional (absent on
 * platforms with no host lifecycle, e.g. web/PWA), so every call is null-checked.
 */
export function useAutosaveLifecycle(): void {
  useEffect(() => {
    const flushChapter = (): Promise<void> => useEditorStore.getState().flush()
    const flushNotes = (): Promise<void> => useNotesStore.getState().flush()

    const onLeave = (): void => {
      void flushNotes()
      // Don't flush a decoration-only wand preview to disk on window blur.
      if (useEditorStore.getState().wandPreviewActive) return
      void flushChapter()
    }
    const onVisibility = (): void => {
      if (document.visibilityState === 'hidden') onLeave()
    }
    window.addEventListener('blur', onLeave)
    window.addEventListener('pagehide', onLeave)
    document.addEventListener('visibilitychange', onVisibility)

    const { lifecycle } = getPlatform()

    // onQuitFlush registers a persistent listener in preload; register it once here.
    lifecycle?.onQuitFlush(async () => {
      await Promise.all([flushChapter(), flushNotes()])
    })

    // Auto-update ready notice (M12): main pushes once a download completes.
    lifecycle?.onUpdateDownloaded((info) => {
      useUiStore.getState().setUpdateReadyVersion(info.version)
    })

    return () => {
      window.removeEventListener('blur', onLeave)
      window.removeEventListener('pagehide', onLeave)
      document.removeEventListener('visibilitychange', onVisibility)
      useEditorStore.getState().stopAutosave()
    }
  }, [])
}
