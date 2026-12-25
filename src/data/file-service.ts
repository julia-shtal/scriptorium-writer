/**
 * FileService — the single home of all disk I/O and the reliability backbone
 * (CLAUDE.md, SPEC §4, §5). The renderer never touches `fs`; every persistence
 * operation flows through here over IPC.
 *
 * Guarantees:
 *  - All data writes are atomic (tmp + fsync + rename) via {@link atomicWriteFile}.
 *  - Outgoing docs are validated; good canon is never overwritten with bad.
 *  - Every successful chapter save writes a version snapshot, pruned to a cap.
 *  - Corrupt/missing canon is surfaced for recovery, never silently blanked.
 *  - Deletes are soft (moved to `.trash/`), never destructive.
 *
 * The service's own logic is Electron/Node-free and platform-portable: all disk work
 * flows through an injected {@link FsPort}, so it can be unit-tested against real temp
 * directories and run on any platform. The main process supplies that port
 * (`NodeFsPort`), `userDataPath`, and the default library path at construction time.
 * One exception remains: `exportLibraryArchive` uses `zipDirectory` from
 * `../main/library-archive` (Node-only, `archiver`), which MP2 deliberately left in
 * `src/main`. It is pulled in with a dynamic `import()` (not a static one) so it stays
 * out of the browser bundle's static graph — see the note at that call site.
 */

import type { FsPort } from './fs-port'
import { basenamePath as basename, joinPath as join, randomHex } from './path-utils'
import type {
  Chapter,
  ChapterRecovery,
  ChapterWrite,
  ImportDecision,
  ImportStoryPreview,
  ImportStoryStatus,
  LibraryImportPreview,
  LibraryImportResult,
  NewStoryInput,
  Notes,
  ProseMirrorJSON,
  SaveResult,
  Settings,
  Story,
  StoryMeta,
  LibraryManifest,
  StorySummary,
  VersionSummary
} from '@shared/types'
import {
  CHAPTER_SCHEMA_VERSION,
  NOTES_SCHEMA_VERSION,
  SETTINGS_SCHEMA_VERSION,
  STORY_SCHEMA_VERSION
} from '@shared/schema'
import { AppError, isAppError } from '@shared/errors'
import { atomicWriteFile } from './atomic-write'
import { buildLibraryManifest, isExcludedFromExport, manifestJson } from './library-manifest'
import { filesEqual, parseLibraryArchive, storyLastModified, type ParsedArchive } from './library-import'
import { applyImport, type PlannedStory } from './library-import-apply'
import { allowedDecisions, defaultDecision } from '@shared/library-import-rules'
import { serializeChapterToMarkdown } from './markdown'
// TODO(MP6): the remaining Node coupling in the data layer — `library-archive` uses
// `node:fs` + `archiver` and stays in `src/main` for now. Hoist zip/export behind a
// port so this module graph is fully Node-free. Until then it is loaded with a dynamic
// `import()` (in `exportLibraryArchive` below) rather than a static one, so it stays out
// of the browser bundle's static graph — the MP3 web build tree-shakes it away and never
// pulls `node:fs` into the browser (web maps `exportLibrary` to UNSUPPORTED anyway).
import { countWords } from '@shared/word-count'
import {
  chapterFileStem,
  isoSafeTimestamp,
  layout,
  makeChapterId,
  makeUniqueStoryId
} from './paths'

export interface FileServiceOptions {
  /** The platform filesystem port. Electron/main passes `new NodeFsPort()`. */
  fs: FsPort
  /** Where per-machine settings live (`app.getPath('userData')` in production). */
  userDataPath: string
  /** Default library root when settings carry no override (documents/Scriptorium-Writer). */
  defaultLibraryPath: string
  /**
   * UI language to seed ONLY on a genuine first run (no settings file). Absent → 'ru'.
   * Never affects an existing settings file (including an older one missing `language`,
   * which stays 'ru' via the merge-over-defaults path).
   */
  firstRunLanguage?: 'ru' | 'en'
  /** Recorded in export manifests (M31): `process.platform` on desktop, 'web', 'android'. */
  platform?: string
  /**
   * Optional per-platform sanity check on a persisted `settings.libraryPath` (MC3).
   *
   * A settings file can arrive from another platform — the library travels by USB and by
   * `exportLibrary`, so a Windows `C:\Users\...` path can land on Android, where `FsPort`
   * speaks plain absolute POSIX paths only. Returning false makes {@link getLibraryRoot} fall
   * back to `defaultLibraryPath`: an ignored setting, never a failed launch.
   *
   * Ignore only — the rejected value is deliberately NOT rewritten on disk, because it is
   * still correct on the platform that wrote it and the same file may travel back.
   *
   * Default: accept everything, so desktop and web behave exactly as before.
   */
  isLibraryPathUsable?: (path: string) => boolean
}

const nowIso = (): string => new Date().toISOString()

const clonePmDoc = (doc: ProseMirrorJSON): ProseMirrorJSON =>
  JSON.parse(JSON.stringify(doc)) as ProseMirrorJSON

export class FileService {
  private readonly fs: FsPort
  private readonly userDataPath: string
  private readonly defaultLibraryPath: string
  private readonly firstRunLanguage: 'ru' | 'en'
  private readonly platform: string
  private readonly isLibraryPathUsable: (path: string) => boolean
  private readonly settingsPath: string
  private settingsCache: Settings | null = null
  /** Guarantees strictly-increasing, unique, lexically-sortable snapshot names. */
  private lastSnapshotMs = 0
  /** The one parsed archive awaiting a decision (M31). A new preview replaces it. */
  private pendingImport: {
    importId: string
    parsed: ParsedArchive
    statuses: Map<string, ImportStoryStatus>
    /** Archive id → the local id it matched (case-insensitively). */
    localIds: Map<string, string>
  } | null = null

  constructor(options: FileServiceOptions) {
    this.fs = options.fs
    this.userDataPath = options.userDataPath
    this.defaultLibraryPath = options.defaultLibraryPath
    this.firstRunLanguage = options.firstRunLanguage ?? 'ru'
    this.platform = options.platform ?? 'unknown'
    this.isLibraryPathUsable = options.isLibraryPathUsable ?? (() => true)
    this.settingsPath = join(this.userDataPath, 'settings.json')
  }

  // ── Settings ──────────────────────────────────────────────────────────────

  private defaultSettings(): Settings {
    return {
      theme: 'book',
      autosaveIntervalMs: 120_000,
      autosaveDebounceMs: 2_000,
      spellLanguages: ['ru', 'en-US'],
      editorFontFamily: 'PT Serif',
      editorFontSizePx: 17,
      maxVersionsPerChapter: 20,
      libraryPath: this.defaultLibraryPath,
      demoSeeded: false,
      language: 'ru',
      schemaVersion: SETTINGS_SCHEMA_VERSION
    }
  }

  async readSettings(): Promise<Settings> {
    if (this.settingsCache) return this.settingsCache
    try {
      const raw = await this.fs.readFile(this.settingsPath)
      const parsed = JSON.parse(raw) as Partial<Settings>
      // Merge over defaults so a settings file from an older schema still boots.
      this.settingsCache = { ...this.defaultSettings(), ...parsed }
    } catch (err) {
      if (isNotFound(err)) {
        // Genuine first run: no settings file on disk. Seed `language` from the OS
        // locale (via firstRunLanguage). The merge-over-defaults branch above does
        // NOT do this, so an existing file missing `language` stays 'ru'.
        const seeded: Settings = { ...this.defaultSettings(), language: this.firstRunLanguage }
        this.settingsCache = seeded
        await this.writeSettingsFile(seeded)
      } else {
        // Corrupt settings are non-precious: fall back to defaults in memory, but do
        // NOT overwrite the file (it may be recoverable by hand).
        this.settingsCache = this.defaultSettings()
      }
    }
    return this.settingsCache
  }

  async saveSettings(settings: Settings): Promise<void> {
    const next: Settings = { ...settings, schemaVersion: SETTINGS_SCHEMA_VERSION }
    await this.writeSettingsFile(next)
    this.settingsCache = next
  }

  private async writeSettingsFile(settings: Settings): Promise<void> {
    await atomicWriteFile(this.fs, this.settingsPath, pretty(settings))
  }

  private async getLibraryRoot(): Promise<string> {
    const settings = await this.readSettings()
    const override = settings.libraryPath
    // Two independent reasons to fall back, kept separate on purpose: an empty string means
    // "no override recorded", while a non-empty value the platform predicate rejects means
    // "recorded on a different platform" (MC3 — see isLibraryPathUsable). Both land on the
    // default; neither is an error, and neither rewrites settings.json.
    if (!override) return this.defaultLibraryPath
    if (!this.isLibraryPathUsable(override)) return this.defaultLibraryPath
    return override
  }

  /** Create the top-level library folders. Called once at app init. */
  async ensureLibrary(): Promise<void> {
    const root = await this.getLibraryRoot()
    await this.fs.mkdir(layout.storiesDir(root), { recursive: true })
    await this.fs.mkdir(layout.trashDir(root), { recursive: true })
    // M31: a crash mid-import leaves staged stories here. They were never published, so
    // dropping them loses nothing — the archive they came from is still on disk.
    // Safe only because ensureLibrary runs once at boot (main before the IPC handlers are
    // registered; web/Android before the Api exists), so no apply can be in flight. Two
    // PWA tabs on one origin are the exception: a second tab booting mid-import in the
    // first would wipe its staging, and the story being staged then fails (and is reported).
    await this.fs.rm(layout.importTmpDir(root), { recursive: true, force: true })
  }

  // ── Library / stories ───────────────────────────────────────────────────────

  async listStories(): Promise<StorySummary[]> {
    const root = await this.getLibraryRoot()
    const ids = await this.listStoryIds(root)
    const summaries: StorySummary[] = []
    for (const id of ids) {
      let story: Story
      try {
        story = await this.readStoryAt(root, id)
      } catch {
        continue // skip unreadable story dirs rather than failing the whole list
      }
      let wordCount = 0
      for (const chapterId of story.chapterOrder) {
        const chapter = await this.tryReadChapter(root, id, chapterId)
        if (chapter) wordCount += chapter.wordCount
      }
      summaries.push({
        id: story.id,
        title: story.title,
        status: story.status,
        chapterCount: story.chapterOrder.length,
        wordCount,
        updatedAt: story.updatedAt
      })
    }
    return summaries
  }

  async createStory(input: NewStoryInput): Promise<Story> {
    const root = await this.getLibraryRoot()
    const existing = await this.listStoryIds(root)
    const id = makeUniqueStoryId(input.title, existing)
    const timestamp = nowIso()
    const story: Story = {
      id,
      title: input.title,
      description: input.description ?? '',
      tags: input.tags ?? [],
      status: input.status ?? 'draft',
      createdAt: timestamp,
      updatedAt: timestamp,
      chapterOrder: [],
      schemaVersion: STORY_SCHEMA_VERSION
    }
    // Materialize the story's folders up front.
    await this.fs.mkdir(layout.chaptersDir(root, id), { recursive: true })
    await this.fs.mkdir(layout.versionsDir(root, id), { recursive: true })
    await this.fs.mkdir(layout.notesDir(root, id), { recursive: true })
    await this.writeStory(root, story)
    return story
  }

  async readStory(id: string): Promise<Story> {
    const root = await this.getLibraryRoot()
    return this.readStoryAt(root, id)
  }

  async updateStoryMeta(id: string, meta: Partial<StoryMeta>): Promise<Story> {
    const root = await this.getLibraryRoot()
    const story = await this.readStoryAt(root, id)
    // Only mutable metadata fields; id/timestamps/order are managed here.
    const next: Story = {
      ...story,
      title: meta.title ?? story.title,
      description: meta.description ?? story.description,
      tags: meta.tags ?? story.tags,
      status: meta.status ?? story.status,
      updatedAt: nowIso()
    }
    await this.writeStory(root, next)
    return next
  }

  async deleteStory(id: string): Promise<void> {
    const root = await this.getLibraryRoot()
    await this.moveStoryToTrash(root, id)
  }

  /** Soft-delete a story folder; returns where it went (M31 Replace needs it to roll back). */
  private async moveStoryToTrash(root: string, id: string): Promise<string> {
    const from = layout.storyDir(root, id)
    await assertExists(this.fs, from, () => new AppError('NOT_FOUND', `story "${id}" not found`))
    const dest = join(layout.trashDir(root), `${id}-${isoSafeTimestamp(new Date())}`)
    await this.fs.mkdir(layout.trashDir(root), { recursive: true })
    await this.fs.rename(from, dest)
    return dest
  }

  async reorderChapters(id: string, chapterIds: string[]): Promise<void> {
    const root = await this.getLibraryRoot()
    const story = await this.readStoryAt(root, id)

    const current = story.chapterOrder
    const sameSet =
      chapterIds.length === current.length &&
      new Set(chapterIds).size === chapterIds.length &&
      chapterIds.every((c) => current.includes(c))
    if (!sameSet) {
      throw new AppError('INVALID_INPUT', 'reorder list must be a permutation of chapterOrder')
    }

    await this.renumberChapterFiles(layout.chaptersDir(root, id), chapterIds)
    await this.writeStory(root, { ...story, chapterOrder: [...chapterIds], updatedAt: nowIso() })
  }

  /**
   * Rename chapter files (and their `.md` siblings) to contiguous `NN-slug` names
   * matching `orderedIds`. Two-phase (unique temp name, then final name) so a reorder
   * that swaps ordinals — or a delete that shifts everything down — never transiently
   * collides. Files whose canon is missing/corrupt are left in place; chapters resolve
   * by stable id regardless of filename. Called after both reorder and delete so the
   * `NN-` prefixes always mirror the live chapter order and never leave a gap a later
   * create could reuse (which, with a matching slug, would overwrite good data).
   */
  private async renumberChapterFiles(chaptersDir: string, orderedIds: string[]): Promise<void> {
    const located = await this.listChapterFiles(chaptersDir)
    const byId = new Map(located.map((c) => [c.chapter.id, c]))
    const staged: {
      tempPath: string
      finalName: string
      mdTempPath?: string
      mdFinalName?: string
    }[] = []
    for (let i = 0; i < orderedIds.length; i++) {
      const entry = byId.get(orderedIds[i])
      if (!entry) continue // corrupt/missing file; leave it, resolve-by-id still holds
      const stem = chapterFileStem(i + 1, entry.chapter.title)
      const tempPath = join(chaptersDir, `.reorder-${i}-${Date.now()}.tmp`)
      await this.fs.rename(entry.path, tempPath)

      const item: {
        tempPath: string
        finalName: string
        mdTempPath?: string
        mdFinalName?: string
      } = { tempPath, finalName: `${stem}.json` }

      const mdSource = entry.path.replace(/\.json$/, '.md')
      if (await exists(this.fs, mdSource)) {
        const mdTempPath = join(chaptersDir, `.reorder-md-${i}-${Date.now()}.tmp`)
        await this.fs.rename(mdSource, mdTempPath)
        item.mdTempPath = mdTempPath
        item.mdFinalName = `${stem}.md`
      }
      staged.push(item)
    }
    for (const s of staged) {
      await this.fs.rename(s.tempPath, join(chaptersDir, s.finalName))
      if (s.mdTempPath && s.mdFinalName) {
        await this.fs.rename(s.mdTempPath, join(chaptersDir, s.mdFinalName))
      }
    }
  }

  /**
   * A chapter file path guaranteed not to collide with an existing file. Normally
   * returns `NN-slug.json`; if that already exists (a library left in the pre-fix
   * duplicate-ordinal state), it appends `-2`, `-3`, … so a create can never clobber
   * another chapter's canon.
   */
  private async freeChapterPath(dir: string, ordinal: number, title: string): Promise<string> {
    const stem = chapterFileStem(ordinal, title)
    let candidate = join(dir, `${stem}.json`)
    for (let n = 2; await exists(this.fs, candidate); n++) {
      candidate = join(dir, `${stem}-${n}.json`)
    }
    return candidate
  }

  // ── Chapters ────────────────────────────────────────────────────────────────

  async createChapter(storyId: string, title: string): Promise<Chapter> {
    const root = await this.getLibraryRoot()
    const story = await this.readStoryAt(root, storyId)
    const id = makeChapterId(title, story.chapterOrder)
    const timestamp = nowIso()
    const chapter: Chapter = {
      id,
      title,
      doc: emptyDoc(),
      wordCount: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
      schemaVersion: CHAPTER_SCHEMA_VERSION
    }
    const ordinal = story.chapterOrder.length + 1
    // Never overwrite an existing file: renumbering keeps ordinals contiguous, but a
    // library already carrying duplicate `NN-slug` names (from before that fix) could
    // still collide — pick a free name rather than clobber good data.
    const target = await this.freeChapterPath(layout.chaptersDir(root, storyId), ordinal, title)
    await atomicWriteFile(this.fs, target, pretty(chapter))
    await this.writeStory(root, {
      ...story,
      chapterOrder: [...story.chapterOrder, id],
      updatedAt: timestamp
    })
    return chapter
  }

  async readChapter(storyId: string, chapterId: string): Promise<Chapter> {
    const root = await this.getLibraryRoot()
    const story = await this.readStoryAt(root, storyId)
    const path = await this.resolveChapterPath(root, storyId, story, chapterId)
    if (!path) throw new AppError('NOT_FOUND', `chapter "${chapterId}" not found`)
    return this.readChapterFile(path)
  }

  async saveChapter(storyId: string, incoming: ChapterWrite): Promise<SaveResult> {
    const root = await this.getLibraryRoot()
    const story = await this.readStoryAt(root, storyId)
    if (!story.chapterOrder.includes(incoming.id)) {
      throw new AppError('NOT_FOUND', `chapter "${incoming.id}" not in story "${storyId}"`)
    }
    validateDoc(incoming.doc)

    // Preserve createdAt from existing canon when we can; recover gracefully if the
    // canon is missing (e.g. restoring into a gap) by starting a fresh createdAt.
    const existingPath = await this.resolveChapterPath(root, storyId, story, incoming.id)
    let createdAt = nowIso()
    if (existingPath) {
      const prior = await this.tryReadChapterFile(existingPath)
      if (prior) createdAt = prior.createdAt
    }

    const stamp = this.nextSnapshotDate()
    const savedAt = stamp.toISOString()
    const chapter: Chapter = {
      id: incoming.id,
      title: incoming.title,
      doc: clonePmDoc(incoming.doc),
      wordCount: countWords(incoming.doc),
      createdAt,
      updatedAt: savedAt,
      schemaVersion: CHAPTER_SCHEMA_VERSION
    }

    const ordinal = story.chapterOrder.indexOf(incoming.id) + 1
    const desired = join(
      layout.chaptersDir(root, storyId),
      `${chapterFileStem(ordinal, incoming.title)}.json`
    )
    const target = existingPath ? await this.retitleChapterFiles(existingPath, desired) : desired
    await atomicWriteFile(this.fs, target, pretty(chapter))

    // M7: write the human-readable Markdown backup alongside the canon. Best-effort —
    // a failure here must never fail the save or corrupt the .json canon (SPEC §5, §8).
    let mdWarning: string | undefined
    try {
      const mdTarget = target.replace(/\.json$/, '.md')
      await atomicWriteFile(this.fs, mdTarget, serializeChapterToMarkdown(chapter.title, chapter.doc))
    } catch (err) {
      mdWarning = `Markdown backup failed: ${err instanceof Error ? err.message : String(err)}`
      console.error(`[saveChapter] ${mdWarning}`, err)
    }

    const versionId = await this.writeSnapshot(root, storyId, chapter, stamp)
    await this.pruneVersions(root, storyId, incoming.id)

    return {
      savedAt,
      wordCount: chapter.wordCount,
      versionId,
      ...(mdWarning ? { mdWarning } : {})
    }
  }

  /**
   * Keep the `NN-slug` filename in step with the chapter's title, so the folder a
   * person browses in Files/Explorer reads the same as the chapter list in the app.
   * Returns the path the canon should be written to.
   *
   * Best-effort by design: filenames are human legibility only (chapters resolve by
   * the stable id inside the file), so a rename that cannot happen is not an error —
   * we keep the old name and let the save proceed. Two things it will never do:
   * overwrite a file already sitting at the desired name, or leave the save without
   * a destination.
   */
  private async retitleChapterFiles(current: string, desired: string): Promise<string> {
    if (current === desired) return current
    if (await exists(this.fs, desired)) return current // another chapter's canon — leave both alone
    try {
      await this.fs.rename(current, desired)
    } catch (err) {
      console.error(`[saveChapter] could not rename ${current} → ${desired}`, err)
      return current
    }
    // The Markdown backup follows its canon; it is rewritten right after this either
    // way, so a failure here only risks a stale sibling — remove it rather than leave
    // an orphan under the old title.
    const mdFrom = current.replace(/\.json$/, '.md')
    if (await exists(this.fs, mdFrom)) {
      try {
        await this.fs.rename(mdFrom, desired.replace(/\.json$/, '.md'))
      } catch {
        await this.fs.rm(mdFrom, { force: true }).catch(() => undefined)
      }
    }
    return desired
  }

  async deleteChapter(storyId: string, chapterId: string): Promise<void> {
    const root = await this.getLibraryRoot()
    const story = await this.readStoryAt(root, storyId)
    if (!story.chapterOrder.includes(chapterId)) {
      throw new AppError('NOT_FOUND', `chapter "${chapterId}" not found`)
    }
    const trashRoot = join(
      layout.trashDir(root),
      `${storyId}--${chapterId}--${isoSafeTimestamp(new Date())}`
    )
    // Soft-delete the canon file and the chapter's version history together.
    const path = await this.resolveChapterPath(root, storyId, story, chapterId)
    if (path) {
      await this.fs.mkdir(join(trashRoot, 'chapters'), { recursive: true })
      await this.fs.rename(path, join(trashRoot, 'chapters', basename(path)))
      // M7: the Markdown backup follows its canon into the trash so no orphan lingers.
      const mdPath = path.replace(/\.json$/, '.md')
      if (await exists(this.fs, mdPath)) {
        await this.fs.rename(mdPath, join(trashRoot, 'chapters', basename(mdPath)))
      }
    }
    const versionsDir = layout.chapterVersionsDir(root, storyId, chapterId)
    if (await exists(this.fs, versionsDir)) {
      await this.fs.mkdir(trashRoot, { recursive: true })
      await this.fs.rename(versionsDir, join(trashRoot, 'versions'))
    }
    // Renumber the survivors so their `NN-` prefixes stay contiguous — otherwise the
    // deleted ordinal becomes a gap the next create would reuse, colliding with (and
    // overwriting) a same-slug chapter that kept its old, higher number.
    const remaining = story.chapterOrder.filter((c) => c !== chapterId)
    await this.renumberChapterFiles(layout.chaptersDir(root, storyId), remaining)
    await this.writeStory(root, { ...story, chapterOrder: remaining, updatedAt: nowIso() })
  }

  // ── Versions ──────────────────────────────────────────────────────────────

  async listVersions(storyId: string, chapterId: string): Promise<VersionSummary[]> {
    const root = await this.getLibraryRoot()
    const dir = layout.chapterVersionsDir(root, storyId, chapterId)
    let names: string[]
    try {
      names = (await this.fs.readdir(dir)).filter((n) => n.endsWith('.json'))
    } catch (err) {
      if (isNotFound(err)) return []
      throw err
    }
    const summaries: VersionSummary[] = []
    for (const name of names) {
      const snapshot = await this.tryReadChapterFile(join(dir, name))
      if (!snapshot) continue
      summaries.push({
        versionId: name.replace(/\.json$/, ''),
        savedAt: snapshot.updatedAt,
        wordCount: snapshot.wordCount
      })
    }
    // Newest first (version ids sort lexically in chronological order).
    summaries.sort((a, b) => (a.versionId < b.versionId ? 1 : a.versionId > b.versionId ? -1 : 0))
    return summaries
  }

  async readVersion(storyId: string, chapterId: string, versionId: string): Promise<Chapter> {
    const root = await this.getLibraryRoot()
    const path = join(layout.chapterVersionsDir(root, storyId, chapterId), `${versionId}.json`)
    if (!(await exists(this.fs, path))) {
      throw new AppError('NOT_FOUND', `version "${versionId}" not found`)
    }
    return this.readChapterFile(path)
  }

  async restoreVersion(storyId: string, chapterId: string, versionId: string): Promise<Chapter> {
    const root = await this.getLibraryRoot()
    const story = await this.readStoryAt(root, storyId)
    const snapshot = await this.readVersion(storyId, chapterId, versionId)

    // Snapshot the current canon first (if it is readable) so a restore is itself
    // reversible, then write the restored doc as the new canon via the shared path.
    const currentPath = await this.resolveChapterPath(root, storyId, story, chapterId)
    if (currentPath) {
      const current = await this.tryReadChapterFile(currentPath)
      if (current) await this.writeSnapshot(root, storyId, current, this.nextSnapshotDate())
    }

    await this.saveChapter(storyId, {
      id: snapshot.id,
      title: snapshot.title,
      doc: snapshot.doc
    })
    return this.readChapter(storyId, chapterId)
  }

  // ── Notes ──────────────────────────────────────────────────────────────────

  async readNotes(storyId: string): Promise<Notes> {
    const root = await this.getLibraryRoot()
    await this.readStoryAt(root, storyId) // ensures the story exists
    const path = layout.notesFile(root, storyId)
    try {
      const raw = await this.fs.readFile(path)
      const parsed = JSON.parse(raw) as Partial<Notes>
      assertNotesReadable(parsed, storyId)
      return { ...emptyNotes(), ...parsed }
    } catch (err) {
      if (isAppError(err)) throw err
      if (isNotFound(err)) {
        const notes = emptyNotes()
        await atomicWriteFile(this.fs, path, pretty(notes))
        return notes
      }
      throw new AppError('READ_FAILED', `failed to read notes for "${storyId}"`, { cause: err })
    }
  }

  async saveNotes(storyId: string, notes: Notes): Promise<void> {
    const root = await this.getLibraryRoot()
    await this.readStoryAt(root, storyId)
    await this.guardExistingNotes(root, storyId)
    const next: Notes = { ...notes, schemaVersion: NOTES_SCHEMA_VERSION }
    await atomicWriteFile(this.fs, layout.notesFile(root, storyId), pretty(next))
  }

  /**
   * Runs before every notes write: refuses to overwrite a file from a newer app version,
   * and copies a v1 file aside once, before v2 replaces it. A failed copy fails the save,
   * so the v1 file is never replaced without its backup.
   */
  private async guardExistingNotes(root: string, storyId: string): Promise<void> {
    let raw: string
    try {
      raw = await this.fs.readFile(layout.notesFile(root, storyId))
    } catch (err) {
      if (isNotFound(err)) return
      throw new AppError('READ_FAILED', `failed to read notes for "${storyId}"`, { cause: err })
    }
    let existing: Partial<Notes> | null
    try {
      existing = JSON.parse(raw) as Partial<Notes> | null
    } catch {
      return // damaged on disk: the notes held in memory are the better copy
    }
    assertNotesReadable(existing, storyId)
    if ((existing?.schemaVersion ?? 1) > 1) return
    const backup = layout.notesV1Backup(root, storyId)
    if (!(await exists(this.fs, backup))) await atomicWriteFile(this.fs, backup, raw)
  }

  // ── Startup scan / recovery ─────────────────────────────────────────────────

  async scanLibrary(): Promise<ChapterRecovery[]> {
    const root = await this.getLibraryRoot()
    const out: ChapterRecovery[] = []
    let storyIds: string[]
    try {
      storyIds = await this.listStoryIds(root)
    } catch {
      return out
    }
    for (const storyId of storyIds) {
      let story: Story
      try {
        story = await this.readStoryAt(root, storyId)
      } catch {
        continue
      }
      for (const chapterId of story.chapterOrder) {
        const path = await this.resolveChapterPath(root, storyId, story, chapterId)
        let reason: 'missing' | 'corrupt' | null = null
        let title: string | undefined
        if (!path) {
          reason = 'missing'
        } else {
          const chapter = await this.tryReadChapterFile(path)
          if (!chapter) reason = 'corrupt'
          else title = chapter.title
        }
        if (reason) {
          out.push({
            storyId,
            chapterId,
            chapterTitle: title,
            reason,
            newestVersionId: await this.newestVersionId(root, storyId, chapterId)
          })
        }
      }
    }
    return out
  }

  // ── Export (M13) ────────────────────────────────────────────────────────────

  /**
   * Export the entire library directory to a single `.zip` at `destPath`
   * (full-fidelity backup — includes `.trash/`; leaves out a stray root `manifest.json`
   * and `.import-tmp/`, and adds a generated `manifest.json`, M31). Reads only from the library;
   * the source is never modified. Any failure surfaces as a typed AppError.
   */
  async exportLibraryArchive(destPath: string): Promise<void> {
    const root = await this.getLibraryRoot()
    try {
      const { zipDirectory } = await import('../main/library-archive')
      await zipDirectory(root, destPath, manifestJson(this.libraryManifest()))
    } catch (err) {
      throw new AppError('EXPORT_FAILED', `failed to export library to ${destPath}`, {
        cause: err
      })
    }
  }

  /** The manifest an export made right now would carry (M31). */
  libraryManifest(): LibraryManifest {
    return buildLibraryManifest(this.platform)
  }

  /**
   * Walk the entire library tree through the injected {@link FsPort} and return every
   * file as `{ path, data }`, where `path` is forward-slash separated and relative to
   * the library root (reproducing the on-disk layout, `.trash/` included, minus a stray
   * root `manifest.json` and `.import-tmp/`). Reused by
   * the web `.zip` export (fflate) and, later, Capacitor (MC2) — the walk stays in the
   * tested data layer rather than in any single platform. Reads only; never mutates.
   */
  async readLibraryEntries(): Promise<{ path: string; data: Uint8Array }[]> {
    return this.walkFiles(await this.getLibraryRoot(), isExcludedFromExport)
  }

  /**
   * Every file under `absDir` as `{ path relative to absDir, data }`, forward-slashed.
   * A `skip`ped path is not descended into (a skipped directory drops its whole subtree).
   */
  private async walkFiles(
    absDir: string,
    skip: (rel: string) => boolean
  ): Promise<{ path: string; data: Uint8Array }[]> {
    const out: { path: string; data: Uint8Array }[] = []
    const walk = async (abs: string, relDir: string): Promise<void> => {
      for (const name of await this.fs.readdir(abs)) {
        const child = join(abs, name)
        const rel = relDir ? `${relDir}/${name}` : name
        if (skip(rel)) continue
        if ((await this.fs.stat(child)).isDirectory) await walk(child, rel)
        else out.push({ path: rel, data: await this.fs.readFileBytes(child) })
      }
    }
    await walk(absDir, '')
    return out
  }

  // ── Library import (M31) ────────────────────────────────────────────────────

  /**
   * Parse and validate an archive and classify each story against the library. Writes
   * nothing. The parsed archive is held under the returned `importId` until applied,
   * discarded, or replaced by the next preview.
   */
  async previewLibraryImport(
    bytes: Uint8Array,
    fileName: string
  ): Promise<Extract<LibraryImportPreview, { canceled: false }>> {
    // Drop the previous preview first: if this archive is refused, no stale import
    // stays applicable behind a dialog that now shows an error.
    this.pendingImport = null
    const parsed = parseLibraryArchive(bytes)
    const root = await this.getLibraryRoot()
    const localIdList = await this.listStoryIds(root)
    const localExact = new Set(localIdList)
    // Match ids case-insensitively: on Windows and Android storage "A" and "a" are one
    // folder, so an archive "A" against a local "a" is a conflict, not a new story (whose
    // publish would then fail). An exact match wins when both spellings exist locally.
    const localFolded = new Map<string, string>()
    for (const id of localIdList) if (!localFolded.has(id.toLowerCase())) localFolded.set(id.toLowerCase(), id)
    const summaries = new Map((await this.listStories()).map((s) => [s.id, s]))
    const statuses = new Map<string, ImportStoryStatus>()
    const matched = new Map<string, string>()
    const stories: ImportStoryPreview[] = []
    for (const p of parsed.stories) {
      const localId = localExact.has(p.id) ? p.id : localFolded.get(p.id.toLowerCase())
      const isLocal = localId !== undefined
      if (localId !== undefined) matched.set(p.id, localId)
      const summary = localId !== undefined ? summaries.get(localId) : undefined
      let status: ImportStoryStatus
      let localFiles: Map<string, Uint8Array> | undefined
      if (p.invalidReason) status = 'invalid'
      else if (localId === undefined) status = 'new'
      else {
        localFiles = await this.readStoryFiles(root, localId)
        status = filesEqual(p.files, localFiles) ? 'identical' : 'conflict'
      }
      statuses.set(p.id, status)
      stories.push({
        id: p.id,
        status,
        incoming: p.incoming,
        local: !isLocal
          ? undefined
          : summary
            ? {
                title: summary.title,
                chapterCount: summary.chapterCount,
                wordCount: summary.wordCount,
                // Same definition as the incoming side (newest chapter edit counts, not just
                // story.json); only colliding non-invalid stories were read, else the summary's.
                updatedAt: (localFiles ? storyLastModified(localFiles) : '') || summary.updatedAt
              }
            : // The folder exists but story.json is unreadable (listStories skipped it).
              { title: localId, chapterCount: 0, wordCount: 0, updatedAt: '' },
        warnings: p.warnings,
        invalidReason: p.invalidReason
      })
    }
    const importId = randomHex(8)
    this.pendingImport = { importId, parsed, statuses, localIds: matched }
    return {
      canceled: false,
      importId,
      fileName,
      manifest: parsed.manifest,
      stories,
      ignoredEntries: parsed.ignoredEntries
    }
  }

  /**
   * Apply decisions to the pending import. A story with no entry in `decisions` takes
   * its status default. Every decision is validated BEFORE the pending import is
   * consumed and before the first write, so a bad request (INVALID_INPUT) changes
   * nothing and the same `importId` can be applied again with corrected decisions.
   * Keys in `decisions` that name no story in the archive are ignored.
   * Once validation passes the import is consumed — whatever happens next — so a retry
   * can never apply the same archive twice (Keep both would duplicate stories).
   */
  async applyLibraryImport(
    importId: string,
    decisions: Record<string, ImportDecision>
  ): Promise<LibraryImportResult> {
    const pending = this.pendingImport
    if (!pending || pending.importId !== importId) {
      throw new AppError('NOT_FOUND', 'this import is no longer available — choose the archive again')
    }
    const plan: PlannedStory[] = pending.parsed.stories.map((parsed) => {
      const status = pending.statuses.get(parsed.id)
      if (!status) throw new AppError('UNKNOWN', `no status recorded for "${parsed.id}"`)
      // Own keys only: a story id like "constructor" or "__proto__" must not pick up an
      // inherited Object.prototype member as its "decision".
      const decision = Object.prototype.hasOwnProperty.call(decisions, parsed.id)
        ? decisions[parsed.id]
        : defaultDecision(status)
      if (!allowedDecisions(status).includes(decision)) {
        throw new AppError(
          'INVALID_INPUT',
          `"${String(decision)}" is not allowed for a ${status} story ("${parsed.id}")`
        )
      }
      return { parsed, status, decision, localId: pending.localIds.get(parsed.id) }
    })
    this.pendingImport = null
    const root = await this.getLibraryRoot()
    const { language } = await this.readSettings()
    return applyImport(
      {
        fs: this.fs,
        root,
        localIds: await this.listStoryIds(root),
        trashStory: (id) => this.moveStoryToTrash(root, id),
        language,
        now: new Date()
      },
      plan
    )
  }

  /** Drop the pending import. Idempotent: an unknown or consumed id is a no-op. */
  async discardLibraryImport(importId: string): Promise<void> {
    if (this.pendingImport?.importId === importId) this.pendingImport = null
  }

  /**
   * A local story's files keyed like ParsedStory.files, for the Identical check. Only
   * the story's own top-level `versions/` is left out (history differs per device);
   * filesEqual ignores it too.
   */
  private async readStoryFiles(root: string, id: string): Promise<Map<string, Uint8Array>> {
    const entries = await this.walkFiles(layout.storyDir(root, id), (rel) => rel === 'versions')
    return new Map(entries.map((e) => [e.path, e.data]))
  }

  // ── Internal helpers ────────────────────────────────────────────────────────

  private async listStoryIds(root: string): Promise<string[]> {
    const storiesDir = layout.storiesDir(root)
    let names: string[]
    try {
      names = await this.fs.readdir(storiesDir)
    } catch (err) {
      if (isNotFound(err)) return []
      throw err
    }
    // The FsPort's readdir returns names only (no dirent types), so stat each entry
    // and keep only directories — behaviour-identical to the previous
    // `readdir(..., { withFileTypes: true }).filter(isDirectory)`. A racing removal
    // between readdir and stat is tolerated (skip the vanished entry).
    const ids: string[] = []
    for (const name of names) {
      try {
        const s = await this.fs.stat(join(storiesDir, name))
        if (s.isDirectory) ids.push(name)
      } catch {
        // entry disappeared or is unreadable; skip it
      }
    }
    return ids
  }

  private async readStoryAt(root: string, id: string): Promise<Story> {
    const path = layout.storyMeta(root, id)
    let raw: string
    try {
      raw = await this.fs.readFile(path)
    } catch (err) {
      if (isNotFound(err)) throw new AppError('NOT_FOUND', `story "${id}" not found`)
      throw new AppError('READ_FAILED', `failed to read story "${id}"`, { cause: err })
    }
    try {
      return JSON.parse(raw) as Story
    } catch (err) {
      throw new AppError('READ_FAILED', `story "${id}" metadata is corrupt`, { cause: err })
    }
  }

  private async writeStory(root: string, story: Story): Promise<void> {
    await atomicWriteFile(this.fs, layout.storyMeta(root, story.id), pretty(story))
  }

  /**
   * Locate a chapter's canon file. Authoritative path: scan files and match the
   * stable `id` inside each. Fallback (used when a file is corrupt and therefore
   * can't be parsed for its id): match the ordinal `NN-` prefix from `chapterOrder`,
   * so recovery can still find a broken canon.
   */
  private async resolveChapterPath(
    root: string,
    storyId: string,
    story: Story,
    chapterId: string
  ): Promise<string | null> {
    const ordinal = story.chapterOrder.indexOf(chapterId)
    if (ordinal === -1) return null
    const dir = layout.chaptersDir(root, storyId)
    let names: string[]
    try {
      names = (await this.fs.readdir(dir)).filter((n) => n.endsWith('.json'))
    } catch (err) {
      if (isNotFound(err)) return null
      throw err
    }
    // Authoritative: match by id.
    for (const name of names) {
      const chapter = await this.tryReadChapterFile(join(dir, name))
      if (chapter?.id === chapterId) return join(dir, name)
    }
    // Fallback: match by ordinal prefix (handles a corrupt/unparseable canon).
    const prefix = new RegExp(`^0*${ordinal + 1}-`)
    const match = names.find((n) => prefix.test(n))
    return match ? join(dir, match) : null
  }

  private async listChapterFiles(
    dir: string
  ): Promise<{ path: string; chapter: Chapter }[]> {
    let names: string[]
    try {
      names = (await this.fs.readdir(dir)).filter((n) => n.endsWith('.json'))
    } catch (err) {
      if (isNotFound(err)) return []
      throw err
    }
    const out: { path: string; chapter: Chapter }[] = []
    for (const name of names) {
      const path = join(dir, name)
      const chapter = await this.tryReadChapterFile(path)
      if (chapter) out.push({ path, chapter })
    }
    return out
  }

  private async readChapterFile(path: string): Promise<Chapter> {
    let raw: string
    try {
      raw = await this.fs.readFile(path)
    } catch (err) {
      throw new AppError('READ_FAILED', `failed to read chapter at ${path}`, { cause: err })
    }
    try {
      return JSON.parse(raw) as Chapter
    } catch (err) {
      // Never blank a corrupt canon — surface a typed error so the caller can offer
      // recovery from a snapshot (SPEC §5.3).
      throw new AppError('CHAPTER_CORRUPT', `chapter canon at ${path} failed to parse`, {
        cause: err
      })
    }
  }

  private async tryReadChapterFile(path: string): Promise<Chapter | null> {
    try {
      return await this.readChapterFile(path)
    } catch {
      return null
    }
  }

  private async tryReadChapter(
    root: string,
    storyId: string,
    chapterId: string
  ): Promise<Chapter | null> {
    const story = await this.readStoryAt(root, storyId).catch(() => null)
    if (!story) return null
    const path = await this.resolveChapterPath(root, storyId, story, chapterId)
    return path ? this.tryReadChapterFile(path) : null
  }

  private async writeSnapshot(
    root: string,
    storyId: string,
    chapter: Chapter,
    stamp: Date
  ): Promise<string> {
    const versionId = isoSafeTimestamp(stamp)
    const dir = layout.chapterVersionsDir(root, storyId, chapter.id)
    await atomicWriteFile(this.fs, join(dir, `${versionId}.json`), pretty(chapter))
    return versionId
  }

  private async pruneVersions(root: string, storyId: string, chapterId: string): Promise<void> {
    const { maxVersionsPerChapter } = await this.readSettings()
    const dir = layout.chapterVersionsDir(root, storyId, chapterId)
    let names: string[]
    try {
      names = (await this.fs.readdir(dir)).filter((n) => n.endsWith('.json'))
    } catch (err) {
      if (isNotFound(err)) return
      throw err
    }
    if (names.length <= maxVersionsPerChapter) return
    names.sort() // ascending = oldest first
    const toDelete = names.slice(0, names.length - maxVersionsPerChapter)
    await Promise.all(toDelete.map((n) => this.fs.rm(join(dir, n), { force: true })))
  }

  private async newestVersionId(
    root: string,
    storyId: string,
    chapterId: string
  ): Promise<string | null> {
    const dir = layout.chapterVersionsDir(root, storyId, chapterId)
    try {
      const names = (await this.fs.readdir(dir)).filter((n) => n.endsWith('.json')).sort()
      const newest = names[names.length - 1]
      return newest ? newest.replace(/\.json$/, '') : null
    } catch (err) {
      if (isNotFound(err)) return null
      throw err
    }
  }

  private nextSnapshotDate(): Date {
    let ms = Date.now()
    if (ms <= this.lastSnapshotMs) ms = this.lastSnapshotMs + 1
    this.lastSnapshotMs = ms
    return new Date(ms)
  }
}

// ── Module-level helpers ──────────────────────────────────────────────────────

function emptyDoc(): ProseMirrorJSON {
  return { type: 'doc', content: [{ type: 'paragraph' }] }
}

function assertNotesReadable(notes: Partial<Notes> | null, storyId: string): void {
  if ((notes?.schemaVersion ?? 1) > NOTES_SCHEMA_VERSION) {
    throw new AppError(
      'NOTES_SCHEMA_TOO_NEW',
      `notes for "${storyId}" were saved by a newer app version`
    )
  }
}

function emptyNotes(): Notes {
  return {
    characters: [],
    locations: [],
    world: [],
    timeline: [],
    scratch: '',
    schemaVersion: NOTES_SCHEMA_VERSION
  }
}

/** Validate an outgoing ProseMirror doc: a good canon is never overwritten with bad. */
function validateDoc(doc: unknown): asserts doc is ProseMirrorJSON {
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    throw new AppError('INVALID_DOC', 'document must be a ProseMirror object')
  }
  if ((doc as Record<string, unknown>).type !== 'doc') {
    throw new AppError('INVALID_DOC', 'document root must be a "doc" node')
  }
}

const pretty = (value: unknown): string => JSON.stringify(value, null, 2)

const isNotFound = (err: unknown): boolean =>
  typeof err === 'object' && err !== null && (err as { code?: string }).code === 'ENOENT'

const exists = async (fs: FsPort, path: string): Promise<boolean> => {
  try {
    await fs.stat(path)
    return true
  } catch {
    return false
  }
}

const assertExists = async (
  fs: FsPort,
  path: string,
  makeError: () => AppError
): Promise<void> => {
  if (!(await exists(fs, path))) throw makeError()
}
