import { describe, expect, it } from 'vitest'
import { chapterNumbers } from './chapters'
import { greetingIndex, tilt } from './postcard'

describe('chapterNumbers', () => {
  it('numbers chapters by story order, not by the order they were picked', () => {
    expect(chapterNumbers(['c', 'a'], ['a', 'b', 'c'])).toEqual([1, 3])
  })
  it('skips deleted chapters and copes with no links', () => {
    expect(chapterNumbers(['gone', 'b'], ['a', 'b'])).toEqual([2])
    expect(chapterNumbers(undefined, ['a'])).toEqual([])
  })
})

describe('postcard look', () => {
  const ids = Array.from({ length: 200 }, (_, i) => `entry-${i}`)
  it('is stable for an id and stays in range', () => {
    for (const id of ids) {
      expect(greetingIndex(id, 4)).toBe(greetingIndex(id, 4))
      expect([0, 1, 2, 3]).toContain(greetingIndex(id, 4))
      expect(Math.abs(tilt(id))).toBeLessThanOrEqual(2)
    }
  })
  it('varies between cards', () => {
    expect(new Set(ids.map((id) => greetingIndex(id, 4))).size).toBe(4)
    expect(new Set(ids.map(tilt)).size).toBe(9)
  })
})
