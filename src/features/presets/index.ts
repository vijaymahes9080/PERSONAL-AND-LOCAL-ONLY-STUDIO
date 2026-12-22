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
