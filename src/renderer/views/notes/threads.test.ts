import { describe, expect, it } from 'vitest'
import type { EventEntry, NoteEntry } from '@shared/types'
import { charactersInEvents, inTellingOrder, layoutThreads, threadStyle } from './threads'

const person = (id: string): NoteEntry => ({ id, name: id, body: '' })
const event = (id: string, characterIds?: string[], chapterId?: string): EventEntry => ({
  id, name: id, body: '', characterIds, chapterId
})
const [elin, tomas, archivist] = ['elin', 'tomas', 'archivist'].map(person)
const cast = [elin, tomas, archivist]

/** The y a thread has at each event: the end points of its curves. */
const stops = (d: string): number[] =>
  [...d.matchAll(/C\S+ \S+ \S+ \S+ \S+ (\S+)/g)].map((m) => Number(m[1]))

describe('inTellingOrder', () => {
  it('follows the chapters, keeps story order within one, and puts the rest last', () => {
    const events = [
      event('flood', [], 'c3'),
      event('nowhere'),
      event('letter', [], 'c1'),
      event('deleted', [], 'gone'),
      event('reply', [], 'c1')
    ]
    const told = inTellingOrder(events, ['c1', 'c2', 'c3']).map((e) => e.id)
    expect(told).toEqual(['letter', 'reply', 'flood', 'nowhere', 'deleted'])
    expect(events[0].id).toBe('flood') // the story order itself is untouched
  })
})

describe('charactersInEvents', () => {
  it('leaves out characters with no events and ids that no longer exist', () => {
    const events = [event('a', ['archivist', 'deleted']), event('b', ['elin'])]
    expect(charactersInEvents(cast, events)).toEqual([elin, archivist])
  })
})

describe('layoutThreads', () => {
  const layout = (events: EventEntry[], people = cast): ReturnType<typeof layoutThreads> =>
    layoutThreads(events, people, () => threadStyle(0))

  it('a thread touches a knot exactly when its character takes part', () => {
    const subsets = [['elin'], ['elin', 'archivist'], ['tomas', 'archivist'], ['elin', 'tomas', 'archivist'], ['tomas'], []]
    const events = subsets.map((ids, i) => event(`e${i}`, ids))
    const { knots, threads } = layout(events)
    for (const thread of threads) {
      stops(thread.d).forEach((y, i) => {
        const touches = Math.abs(y - knots[i].y) < 15
        expect(touches, `${thread.characterId} at ${i}`).toBe(subsets[i].includes(thread.characterId))
      })
    }
  })

  it('threads of one event stay apart inside its knot', () => {
    const { threads } = layout([event('all', ['elin', 'tomas', 'archivist'])])
    const ys = threads.map((t) => stops(t.d)[0])
    expect(new Set(ys).size).toBe(3)
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThanOrEqual(22)
  })

  it('ignores a deleted participant and still places an event nobody is in', () => {
    const { knots, threads } = layout([event('a', ['deleted']), event('b', ['elin'])], [elin])
    expect(knots).toHaveLength(2)
    expect(knots[0].y).toBeLessThan(knots[1].y)
    expect(threads).toHaveLength(1)
  })

  it('copes with no events and no characters', () => {
    expect(layout([], []).knots).toEqual([])
    expect(layout([event('a')], []).height).toBeGreaterThan(0)
  })
})

describe('threadStyle', () => {
  it('gives 32 characters different looks', () => {
    const looks = Array.from({ length: 32 }, (_, i) => JSON.stringify(threadStyle(i)))
    expect(new Set(looks).size).toBe(32)
  })
})
