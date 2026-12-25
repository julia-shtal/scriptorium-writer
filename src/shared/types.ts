/**
 * Shared domain contract between main, preload, and renderer.
 *
 * This is the single source of truth for every persisted object and every IPC
 * payload. Never duplicate or redefine a type here elsewhere — import from
 * `@shared/types`.
 *
 * M0 ships the type skeleton only (compile-only, no logic). Later milestones fill
 * in the `window.api` surface and the FileService that backs it.
 */

/** ISO-8601 timestamp, e.g. "2026-07-09T10:15:00.000Z". */
export type ISODate = string

/**
 * A TipTap / ProseMirror document node tree. Loosely typed for now; the editor
 * (M2) is the authority on its concrete shape. Kept as an opaque record so the
 * canon stays lossless without the data layer needing to understand it.
 */
export type ProseMirrorJSON = Record<string, unknown>

export type StoryStatus = 'draft' | 'in_progress' | 'done'

export interface StoryMeta {
  /** Stable slug-ish id, e.g. "franz-story". Never derived from the filename. */
  id: string
  title: string
  description: string
  tags: string[]
  status: StoryStatus
  createdAt: ISODate
  updatedAt: ISODate
}

export interface Story extends StoryMeta {
  /** Chapter ids in display order. */
  chapterOrder: string[]
  schemaVersion: number
}

/** Lightweight row for the library list view. */
export interface StorySummary {
  id: string
  title: string
  status: StoryStatus
  chapterCount: number
  wordCount: number
  updatedAt: ISODate
}

/** Input for creating a new story. */
export interface NewStoryInput {
  title: string
  description?: string
  tags?: string[]
  status?: StoryStatus
}

export interface Chapter {
  id: string
  title: string
  /** TipTap document — the canonical content (source of truth). */
  doc: ProseMirrorJSON
  wordCount: number
  createdAt: ISODate
  updatedAt: ISODate
  schemaVersion: number
}

/** What the renderer sends on save; main computes counts + dates itself. */
export type ChapterWrite = Pick<Chapter, 'id' | 'title' | 'doc'>

/** Returned by a successful save (M1). */
export interface SaveResult {
  savedAt: ISODate
  wordCount: number
  versionId: string
  /**
   * Set when the sibling `.md` backup could not be written (M7). The `.json` canon
   * still saved successfully — this is a soft, non-fatal warning.
   */
  mdWarning?: string
}

export interface VersionSummary {
  versionId: string
  savedAt: ISODate
  wordCount: number
}

/**
 * Reported by the startup scan when a chapter's canon `.json` is missing or fails
 * to parse. Never a side effect — the corrupt/missing file is left untouched and the
 * renderer (M5) uses this to offer a one-click restore from `newestVersionId`.
 */
export interface ChapterRecovery {
  storyId: string
  chapterId: string
  /** Best-effort title (from a readable snapshot); may be absent if unrecoverable. */
  chapterTitle?: string
  reason: 'missing' | 'corrupt'
  /** Newest snapshot available to restore from, or `null` if none exists. */
  newestVersionId: string | null
}

export interface NoteEntry {
  id: string
  name: string
  body: string
}

/** Picture reference on a note entry. The `user:` prefix is reserved for uploads. */
export type IconRef = `builtin:${string}`

/*
 * Section-specific entries (notes schema v2). Every added field is optional, so a v1
 * entry is already a valid v2 entry. Links hold ids only and may dangle after a chapter
 * or character is deleted: readers must skip an unknown id, never fail on it.
 */
export interface LocationEntry extends NoteEntry {
  icon?: IconRef
  /** One line of sounds and smells. */
  senses?: string
  chapterIds?: string[]
}

export interface ObjectEntry extends NoteEntry {
  /**
   * Set for an object in the cabinet of curiosities. Without it the entry is a plain note
   * (a law, a custom), which is what every v1 World entry is.
   */
  kind?: 'object'
  icon?: IconRef
  /** Free text: whose hands the object passed through. */
  owners?: string
  chapterIds?: string[]
}

export interface EventEntry extends NoteEntry {
  /** Free text, e.g. "year 12, spring". Never parsed: array order is the story order. */
  when?: string
  chapterId?: string
  characterIds?: string[]
}

/** Per-story codex; kept flexible. */
export interface Notes {
  characters: NoteEntry[]
  locations: LocationEntry[]
  world: ObjectEntry[]
  timeline: EventEntry[]
  /** Free-form parked text. */
  scratch: string
  schemaVersion: number
}

export interface Settings {
  theme: 'book'
  autosaveIntervalMs: number
  autosaveDebounceMs: number
  spellLanguages: string[]
  editorFontFamily: string
  editorFontSizePx: number
  maxVersionsPerChapter: number
  /**
   * Where the library folder lives. The string is an absolute path in every build, but what
   * counts as absolute is per-platform:
   *
   * - desktop — a real OS path (`C:\Users\…\Documents\Scriptorium-Writer`).
   * - Android — an absolute POSIX path under `Directory.Documents`, as resolved at boot
   *   (`/storage/emulated/0/Documents/Scriptorium-Writer`); see `src/platform/capacitor/roots.ts`.
   * - web — `/library` inside OPFS, which is a path in the OPFS namespace only.
   *
   * A settings.json can therefore arrive from a platform other than the one reading it: the
   * library is meant to travel over USB and through `exportLibrary`. An unusable value is
   * IGNORED, not fatal — `FileService.getLibraryRoot()` falls back to the platform default via
   * `FileServiceOptions.isLibraryPathUsable` (MC3), and never rewrites the file, since the
   * rejected path is still correct on the platform that wrote it.
   */
  libraryPath: string
  /** True once the first-run demo story has been seeded; prevents re-seeding a deliberately-emptied library. */
  demoSeeded?: boolean
  /** Hide the footer's info line (word count, save status, language badge), keeping only «Сохранить». Persistent, independent of focus mode. */
  hideEditorFooterInfo?: boolean
  /**
   * UI language for the app's own chrome and system messages (M26). Author content
   * (story/chapter/notes text) is never affected. Existing installs with no `language`
   * key default to 'ru' via readSettings' merge-over-defaults, so behavior is unchanged
   * until the user switches; a genuine first run seeds it from the OS locale.
   */
  language: 'ru' | 'en'
  /** Id of the story the user last had open, so launch can reopen it instead of stories[0]. */
  lastOpenedStoryId?: string
  /** Id of the chapter the user last had open within `lastOpenedStoryId`. */
  lastOpenedChapterId?: string
  /** ISO timestamp of the last successful full-library export. Used to nudge web users (MP9). */
  lastLibraryBackupAt?: ISODate
  schemaVersion: number
}

/**
 * Result of a library export (M13). `canceled` when the user dismissed the save dialog.
 *
 * `canceled: true` is reachable ONLY on desktop, which has a real OS save dialog to dismiss.
 * On web and on Android (MC2) it never occurs: the web path either writes through the File
 * System Access picker or falls back to a download, and the native path writes the file
 * before anything is shown to the user — a dismissed Share sheet is not a cancellation,
 * because the archive is already on disk.
 *
 * `path` means different things per platform, and callers must not assume it is openable:
 * a real filesystem path on desktop and on Android (inside the exports folder), but only a
 * SUGGESTED FILENAME on web, where neither the download nor the File System Access API
 * reveals the folder the user chose.
 */
export type ExportLibraryResult = { canceled: true } | { canceled: false; path: string }

/** Normalized payload returned by the import file-picker (M14). */
export type ImportFileResult =
  | { canceled: true }
  | { canceled: false; kind: 'md'; text: string }
  | { canceled: false; kind: 'docx'; html: string; warnings: string[] }

/** Which file format a chapter/story export produces (M14). */
export type ExportFormat = 'docx' | 'md'

/**
 * Result of a chapter/story export (M14). `canceled` = user dismissed the save dialog.
 *
 * Same platform rules as {@link ExportLibraryResult}: `canceled: true` is reachable only on
 * desktop, and `path` is a real device path on desktop and Android but merely a suggested
 * download filename on web.
 */
export type ExportFileResult = { canceled: true } | { canceled: false; path: string }

/**
 * Header written as `manifest.json` at the root of every library export from M31 on.
 * Generated at zip time only — never written into the library folder. Archives without
 * one are legacy (≤ v1.6.0) and imported as `formatVersion: 1`.
 */
export interface LibraryManifest {
  format: 'scriptorium-library'
  formatVersion: number
  appVersion: string
  exportedAt: ISODate
  /** `process.platform` on desktop ('win32', …), 'web', or 'android'. */
  platform: string
  schema: { story: number; chapter: number; notes: number }
}

export type ImportStoryStatus = 'new' | 'identical' | 'conflict' | 'invalid'
export type ImportDecision = 'import' | 'skip' | 'keepBoth' | 'replace'

/** Why a story in an archive cannot be imported. Rendered via i18n, never shown raw. */
export type ImportInvalidReason =
  | 'missingStoryJson'
  | 'badStoryJson' // unparseable, or not a story shape
  | 'idMismatch' // story.json id ≠ its folder name
  | 'storySchemaTooNew'
  | 'badChapter' // a chapters/*.json is unparseable or not a chapter
  | 'chapterSchemaTooNew'
  | 'badNotes'
  | 'notesSchemaTooNew'

/** Non-blocking problem: the story imports, and post-import recovery offers to fix it. */
export type ImportStoryWarning = { kind: 'missingChapter'; chapterId: string }

export interface ImportStorySide {
  title: string
  chapterCount: number
  wordCount: number
  /** '' when unknown (an unreadable local story.json). */
  updatedAt: ISODate
}

export interface ImportStoryPreview {
  id: string
  status: ImportStoryStatus
  incoming: ImportStorySide
  /** Present when a story with this id already exists locally. */
  local?: ImportStorySide
  warnings: ImportStoryWarning[]
  invalidReason?: ImportInvalidReason
}

export type LibraryImportPreview =
  | { canceled: true }
  | {
      canceled: false
      importId: string
      fileName: string
      /** null for a legacy (≤ v1.6.0) archive with no manifest. */
      manifest: LibraryManifest | null
      stories: ImportStoryPreview[]
      /** Entries outside stories/<id>/** — `.trash/`, stray files. Never imported. */
      ignoredEntries: number
    }

export interface LibraryImportResult {
  imported: { id: string; finalId: string; decision: ImportDecision }[]
  skipped: string[]
  failed: { id: string; reason: string }[]
}

/**
 * The typed surface exposed on `window.api` via the preload contextBridge. Every
 * method here is backed 1:1 by an `ipcMain.handle` registration delegating to the
 * main-process `FileService`. Signatures are the single source of truth for both
 * the preload wrappers and the IPC handlers.
 */
export interface Api {
  /** Round-trips through `ipcMain.handle('ping')`; returns `'pong'`. */
  ping(): Promise<'pong'>

  // library
  listStories(): Promise<StorySummary[]>
  createStory(input: NewStoryInput): Promise<Story>
  deleteStory(id: string): Promise<void> // soft delete → .trash

  // story
  readStory(id: string): Promise<Story>
  updateStoryMeta(id: string, meta: Partial<StoryMeta>): Promise<Story>
  reorderChapters(id: string, chapterIds: string[]): Promise<void>

  // chapters
  createChapter(storyId: string, title: string): Promise<Chapter>
  readChapter(storyId: string, chapterId: string): Promise<Chapter>
  saveChapter(storyId: string, chapter: ChapterWrite): Promise<SaveResult>
  deleteChapter(storyId: string, chapterId: string): Promise<void> // soft delete

  // versions
  listVersions(storyId: string, chapterId: string): Promise<VersionSummary[]>
  readVersion(storyId: string, chapterId: string, versionId: string): Promise<Chapter>
  restoreVersion(storyId: string, chapterId: string, versionId: string): Promise<Chapter>

  // notes
  readNotes(storyId: string): Promise<Notes>
  saveNotes(storyId: string, notes: Notes): Promise<void>

  // settings
  readSettings(): Promise<Settings>
  saveSettings(settings: Settings): Promise<void>
  /** Re-apply spellcheck languages to the live session (no restart). M6. */
  applySpellLanguages(langs: string[]): Promise<void>

  // recovery — startup scan for missing/corrupt canon (consumed by M5)
  scanLibrary(): Promise<ChapterRecovery[]>

  // misc
  revealInFolder(path: string): Promise<void> // open a folder in the OS file explorer
  /** Export the whole library to a user-chosen .zip (M13). Main shows the save dialog. */
  exportLibrary(): Promise<ExportLibraryResult>

  // library import (M31)
  /** Pick a .zip, parse + validate + classify it. Writes nothing. */
  previewLibraryImport(): Promise<LibraryImportPreview>
  /** Apply per-story decisions to the pending import (missing -> status default). */
  applyLibraryImport(
    importId: string,
    decisions: Record<string, ImportDecision>
  ): Promise<LibraryImportResult>
  /** Drop the pending import. Idempotent. */
  discardLibraryImport(importId: string): Promise<void>

  // import / export (M14)
  /** Show an open dialog (.md/.docx), read the file, return normalized content. */
  readImportFile(): Promise<ImportFileResult>
  /** Export one chapter to a user-chosen .docx or .md (save dialog in main). */
  exportChapter(storyId: string, chapterId: string, format: ExportFormat): Promise<ExportFileResult>
  /**
   * Export the whole story to one .docx or .md. For .docx, one Heading-1 per chapter
   * in chapterOrder; for .md, each chapter's backup joined in chapterOrder.
   */
  exportStory(storyId: string, format: ExportFormat): Promise<ExportFileResult>
}

/**
 * Payload pushed to the renderer when `electron-updater` has finished downloading an
 * update and it is ready to install on next restart (M12). Kept minimal — the UI only
 * needs the version string for the "update ready" notice.
 */
export interface UpdateDownloadedInfo {
  version: string
}

/**
 * A separate main→renderer push bridge, exposed on `window.lifecycle`. Kept off the
 * invoke-only `Api` surface (which is compile-locked 1:1 to the IPC channels) because
 * this is an event subscription, not a request/response call.
 */
export interface LifecycleApi {
  /**
   * Register the renderer's final-flush handler. Main invokes it on `before-quit`;
   * when it resolves, the renderer acks so main can finish quitting.
   */
  onQuitFlush(handler: () => Promise<void> | void): void

  /**
   * Subscribe to "an update has been downloaded and is ready to install" pushes from
   * main (M12). The renderer shows a small dismissible notice offering restart-now.
   */
  onUpdateDownloaded(handler: (info: UpdateDownloadedInfo) => void): void

  /**
   * Ask main to flush the renderer and then install the downloaded update + restart.
   * Routed through the same quit-guard flush as a normal quit so unsaved edits are
   * never lost — main never calls `quitAndInstall()` without flushing first.
   */
  restartToUpdate(): void
}
