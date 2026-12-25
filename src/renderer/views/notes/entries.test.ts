import { describe, expect, it } from 'vitest'
import type { Notes } from '@shared/types'
import { isEmptyEntry, putEntry, removeEntry } from './entries'

const notes: Notes = {
  characters: [
    { id: 'a', name: 'Elin', body: '' },
    { id: 'b', name: 'Tomas', body: '' }
  ],
  locations: [],
  world: [],
  timeline: [],
  scratch: 'kept',
  schemaVersion: 2
}

describe('isEmptyEntry', () => {
  it('is true for blank text and missing or empty optional fields', () => {
    expect(isEmptyEntry({ id: 'a', name: ' ', body: '\n' })).toBe(true)
    const location = { id: 'a', name: '', body: '', senses: '', chapterIds: [], icon: undefined }
    expect(isEmptyEntry(location)).toBe(true)
    const object = { id: 'a', name: '', body: '', kind: 'object' }
    expect(isEmptyEntry(object)).toBe(true)
  })

  it('is false when any field is filled, including section-specific ones', () => {
    expect(isEmptyEntry({ id: 'a', name: 'x', body: '' })).toBe(false)
    const location = { id: 'a', name: '', body: '', chapterIds: ['c1'] }
    expect(isEmptyEntry(location)).toBe(false)
  })
})

describe('putEntry / removeEntry', () => {
  it('replaces in place, appends when new, and leaves the rest alone', () => {
    const edited = putEntry(notes, 'characters', { id: 'a', name: 'Elin Varga', body: '' })
    expect(edited.characters.map((c) => c.name)).toEqual(['Elin Varga', 'Tomas'])
    const added = putEntry(edited, 'characters', { id: 'c', name: 'Archivist', body: '' })
    expect(added.characters.map((c) => c.id)).toEqual(['a', 'b', 'c'])
    expect(added.scratch).toBe('kept')
  })

  it('removes by id', () => {
    expect(removeEntry(notes, 'characters', 'a').characters.map((c) => c.id)).toEqual(['b'])
    expect(removeEntry(notes, 'characters', 'nope').characters).toHaveLength(2)
  })
})
