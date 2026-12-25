import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { Notes } from '@shared/types'
import { AppError } from '@shared/errors'
import { resetPlatform } from '@renderer/platform'
import { setFakeApi } from '@renderer/test/fakePlatform'
import { useNotesStore } from './notesStore'

const empty = (scratch = ''): Notes => ({
  characters: [],
  locations: [],
  world: [],
  timeline: [],
  scratch,
  schemaVersion: 2
})
const store = (): ReturnType<typeof useNotesStore.getState> => useNotesStore.getState()
const type = (scratch: string): void => store().update((n) => ({ ...n, scratch }))

describe('notesStore', () => {
  let readNotes: ReturnType<typeof vi.fn>
  let saveNotes: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.useFakeTimers()
    useNotesStore.setState({
      storyId: null,
      notes: null,
      loadError: null,
      saveFailed: false,
      unsaved: {}
    })
    readNotes = vi.fn(async (id: string) => empty(`disk ${id}`))
    saveNotes = vi.fn(async () => {})
    setFakeApi({ readNotes, saveNotes })
  })

  afterEach(() => {
    vi.clearAllTimers()
    vi.useRealTimers()
    resetPlatform()
  })

  test('saves once after typing pauses for 500 ms', async () => {
    await store().load('a')
    type('o')
    type('on')
    type('one')
    await vi.advanceTimersByTimeAsync(499)
    expect(saveNotes).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(saveNotes).toHaveBeenCalledTimes(1)
    expect(saveNotes).toHaveBeenCalledWith('a', empty('one'))
    expect(store().unsaved).toEqual({})
  })

  test('flush writes text typed a moment ago and resolves only when it is on disk', async () => {
    await store().load('a')
    type('last words')
    await store().flush()
    expect(saveNotes).toHaveBeenCalledWith('a', empty('last words'))
    await vi.advanceTimersByTimeAsync(10_000)
    expect(saveNotes).toHaveBeenCalledTimes(1)
  })

  test('a failed save keeps the edits, reports it and retries on its own', async () => {
    await store().load('a')
    saveNotes.mockRejectedValueOnce(new AppError('WRITE_FAILED', 'disk full'))
    type('kept')
    await store().flush()
    expect(store().saveFailed).toBe(true)
    expect(store().unsaved.a.scratch).toBe('kept')
    await vi.advanceTimersByTimeAsync(5000)
    expect(saveNotes).toHaveBeenCalledTimes(2)
    expect(store()).toMatchObject({ saveFailed: false, unsaved: {} })
  })

  test('edits of one story survive a failed save and a switch to another story', async () => {
    await store().load('a')
    saveNotes.mockRejectedValue(new AppError('WRITE_FAILED', 'disk full'))
    type('from a')
    await store().flush()
    await store().load('b')
    expect(store().notes?.scratch).toBe('disk b')
    await store().load('a')
    expect(store().notes?.scratch).toBe('from a')
  })

  test('edits made during a write are written by a second, non-overlapping write', async () => {
    await store().load('a')
    let finish = (): void => {}
    saveNotes.mockImplementationOnce(() => new Promise<void>((r) => (finish = r)))
    type('first')
    const first = store().flush()
    await vi.advanceTimersByTimeAsync(0)
    type('second')
    const second = store().flush()
    await vi.advanceTimersByTimeAsync(0)
    expect(saveNotes).toHaveBeenCalledTimes(1)
    finish()
    await Promise.all([first, second])
    expect(saveNotes).toHaveBeenLastCalledWith('a', empty('second'))
    expect(store().unsaved).toEqual({})
  })

  test('after a failed load nothing can be edited or written', async () => {
    readNotes.mockRejectedValueOnce(new AppError('READ_FAILED', 'damaged'))
    await store().load('a')
    expect(store()).toMatchObject({ notes: null, loadError: 'failed' })
    type('must not replace the file')
    await store().flush()
    expect(saveNotes).not.toHaveBeenCalled()
    await store().load('a')
    expect(store()).toMatchObject({ loadError: null, notes: empty('disk a') })
  })

  test('tells notes from a newer app version apart from a damaged file', async () => {
    readNotes.mockRejectedValueOnce(new AppError('NOTES_SCHEMA_TOO_NEW', 'v3'))
    await store().load('a')
    expect(store().loadError).toBe('tooNew')
  })

  test('a slow load does not replace the story opened after it', async () => {
    let finishA = (_: Notes): void => {}
    readNotes.mockImplementationOnce(() => new Promise<Notes>((r) => (finishA = r)))
    const a = store().load('a')
    await store().load('b')
    finishA(empty('disk a'))
    await a
    expect(store()).toMatchObject({ storyId: 'b', notes: empty('disk b') })
  })

  test('forget drops pending edits of a deleted story and stops the retries', async () => {
    await store().load('a')
    saveNotes.mockRejectedValue(new AppError('NOT_FOUND', 'story is gone'))
    type('x')
    await store().flush()
    store().forget('a')
    await vi.advanceTimersByTimeAsync(20_000)
    expect(store()).toMatchObject({ saveFailed: false, unsaved: {} })
    expect(saveNotes).toHaveBeenCalledTimes(1)
  })
})
