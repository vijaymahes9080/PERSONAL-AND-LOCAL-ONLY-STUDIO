import type { PresetCategory, PresetDefinition } from '../../engine/core/types';
import { PRESET_CATEGORIES } from '../../engine/core/types';
import { FILM_CINEMA_PRESETS } from './categories/filmCinema';
import { NATURE_STREET_PRESETS } from './categories/natureStreet';
import { EDITORIAL_MONO_PRESETS } from './categories/editorialMono';
import { COMMERCIAL_LIFE_PRESETS } from './categories/commercialLife';
import { COLLECTIONS_EXPANDED_PRESETS } from './categories/collectionsExpanded';

export { PRESET_COLLECTIONS, getPresetCollectionCode, type CollectionCode, type PresetCollectionFolder } from './collections';

export const CORE_PRESETS_180: readonly PresetDefinition[] = [
  ...FILM_CINEMA_PRESETS,
  ...NATURE_STREET_PRESETS,
  ...EDITORIAL_MONO_PRESETS,
  ...COMMERCIAL_LIFE_PRESETS,
];

export const BUILT_IN_PRESETS: readonly PresetDefinition[] = [
  ...CORE_PRESETS_180,
  ...COLLECTIONS_EXPANDED_PRESETS,
];

/**
 * Curated all-time best presets shown first in the "Best" tab.
 */
export const BEST_OF_BEST_PRESET_IDS: readonly string[] = [
  'cin-amber-cinema',
  'to-classic-blockbuster',
  'gh-amber-glow',
  'ba-cloud-linen',
  'wed-cinematic',
  'wed-candid',
  'nat-alpine-crisp',
  'nat-forest-light',
  'cin-midnight-blue',
  'to-pacific-sunset',
  'urb-monsoon-streets',
  'dm-shadow-veil',
  'ba-ivory-bridal',
  'gh-honey-sun',
  'bw-classic-silver',
  'bw-high-contrast-noir',
] as const;

export const BEST_OF_BEST_PRESETS: readonly PresetDefinition[] = BEST_OF_BEST_PRESET_IDS.map(
  (id) => BUILT_IN_PRESETS.find((p) => p.id === id),
).filter((p): p is PresetDefinition => Boolean(p));

export const ALL_PRESET_CATEGORIES: readonly PresetCategory[] = PRESET_CATEGORIES;

export function findPresetById(
  id: string | null | undefined,
  customPresets: readonly PresetDefinition[] = [],
): PresetDefinition | undefined {
  if (!id) return undefined;
  return (
    customPresets.find((p) => p.id === id) ??
    BUILT_IN_PRESETS.find((p) => p.id === id)
  );
}
