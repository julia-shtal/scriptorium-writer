import type { IconRef } from '@shared/types'

/**
 * The built-in watercolor pictures. Ids are persisted in notes as `builtin:<id>`: never
 * rename or drop one. The SVG sources are in assets/note-icons/; the app ships only the
 * rendered WebP files, because the SVG filters are too slow to run while scrolling.
 */
export const PLACE_ICONS = [
  'tower', 'ferry', 'marsh', 'forest', 'mountains', 'town', 'cottage', 'castle',
  'bridge', 'library', 'tavern', 'temple', 'cave', 'cemetery', 'port'
] as const
export const OBJECT_ICONS = [
  'key', 'lantern', 'compass', 'hourglass', 'book', 'letter', 'coin', 'scroll',
  'bottle', 'quill', 'mirror', 'dagger', 'ring', 'mask', 'goblet'
] as const

export type PlaceIcon = (typeof PLACE_ICONS)[number]
export type ObjectIcon = (typeof OBJECT_ICONS)[number]
export type BuiltinIcon = PlaceIcon | ObjectIcon
export type IconGroup = 'places' | 'objects'

export const ICONS: Record<IconGroup, readonly BuiltinIcon[]> = {
  places: PLACE_ICONS,
  objects: OBJECT_ICONS
}
const DEFAULT_ICON: Record<IconGroup, BuiltinIcon> = { places: 'cottage', objects: 'book' }

const files = import.meta.glob<string>('../../assets/icons/*.webp', {
  eager: true,
  query: '?url',
  import: 'default'
})

export const iconUrl = (id: BuiltinIcon): string => files[`../../assets/icons/${id}.webp`]

/**
 * The picture to show for a stored reference. A missing or unknown one (a later app version
 * may add pictures) falls back to the group's default; the stored value is left alone.
 */
export function resolveIcon(ref: IconRef | undefined, group: IconGroup): BuiltinIcon {
  const id = ref?.replace(/^builtin:/, '')
  return ICONS[group].find((x) => x === id) ?? DEFAULT_ICON[group]
}
