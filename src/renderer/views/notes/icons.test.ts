import { readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { IconRef } from '@shared/types'
import { en, ru } from '@renderer/i18n/strings'
import { ICONS, iconUrl, resolveIcon } from './icons'

const ids = [...ICONS.places, ...ICONS.objects].sort()
const names = (dir: string, ext: string): string[] =>
  readdirSync(resolve(dir)).map((f) => f.replace(ext, '')).sort()

describe('built-in note icons', () => {
  it('every id has a shipped picture, an SVG source and a name in both languages', () => {
    expect(names('src/renderer/assets/icons', '.webp')).toEqual(ids)
    expect(names('assets/note-icons', '.svg')).toEqual(ids)
    expect(ids.filter((id) => !iconUrl(id))).toEqual([])
    expect(Object.keys(ru.noteIcons).sort()).toEqual(ids)
    expect(Object.keys(en.noteIcons).sort()).toEqual(ids)
  })

  it('resolves a stored reference and falls back to the default of its group', () => {
    expect(resolveIcon('builtin:marsh', 'places')).toBe('marsh')
    expect(resolveIcon(undefined, 'places')).toBe('cottage')
    expect(resolveIcon('builtin:from-the-future', 'objects')).toBe('book')
    expect(resolveIcon('user:upload' as IconRef, 'places')).toBe('cottage')
    // A place picture on an object is as unknown to that group as any other.
    expect(resolveIcon('builtin:marsh', 'objects')).toBe('book')
  })
})
