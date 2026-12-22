import { describe, expect, it } from 'vitest';
import { applyPresetWithIntensity } from '../../src/engine/core/blend';
import { createDefaultAdjustments, isEqualToBaseline } from '../../src/engine/core/defaults';
import {
  ALL_PRESET_CATEGORIES,
  BUILT_IN_PRESETS,
  CORE_PRESETS_180,
  PRESET_COLLECTIONS,
  getPresetCollectionCode,
} from '../../src/features/presets';
import { PresetSchema, parseImportedPresetJson } from '../../src/schemas/preset';

describe('Original Preset Library (14 Collections, 18 Categories)', () => {
  it('contains 180 core presets (18x10) plus expanded collection folders (01 POR .. 14 COR)', () => {
    expect(ALL_PRESET_CATEGORIES).toHaveLength(18);
    expect(CORE_PRESETS_180.length).toBe(180);
    expect(BUILT_IN_PRESETS.length).toBeGreaterThanOrEqual(300);
    for (const cat of ALL_PRESET_CATEGORIES) {
      const count = CORE_PRESETS_180.filter((p) => p.category === cat).length;
      expect(count, `Core category "${cat}" should have 10 presets`).toBe(10);
    }
    expect(PRESET_COLLECTIONS).toHaveLength(14);
    for (const col of PRESET_COLLECTIONS) {
      const count = BUILT_IN_PRESETS.filter((p) => getPresetCollectionCode(p) === col.code).length;
      expect(count, `Collection ${col.num} ${col.code} should have presets`).toBeGreaterThanOrEqual(5);
    }
  });

  it('has unique IDs, unique names, and zero duplicate parameter signatures', () => {
    const ids = new Set<string>();
    const names = new Set<string>();
    const sigs = new Set<string>();

    for (const p of BUILT_IN_PRESETS) {
      expect(ids.has(p.id), `Duplicate ID: ${p.id}`).toBe(false);
      expect(names.has(p.name.toLowerCase()), `Duplicate Name: ${p.name}`).toBe(false);
      const sig = JSON.stringify(p.adjustments);
      expect(sigs.has(sig), `Duplicate adjustments on preset: ${p.id}`).toBe(false);
      ids.add(p.id);
      names.add(p.name.toLowerCase());
      sigs.add(sig);
    }
  });

  it('validates every built-in preset against the strict Zod schema', () => {
    for (const p of BUILT_IN_PRESETS) {
      const parsed = PresetSchema.safeParse(p);
      expect(parsed.success, `Preset ${p.id} failed schema: ${parsed.error?.message}`).toBe(true);
    }
  });

  it('guarantees intensity = 0 produces the exact unmodified baseline for all 180 presets', () => {
    const baseline = createDefaultAdjustments();
    for (const p of BUILT_IN_PRESETS) {
      const atZero = applyPresetWithIntensity(baseline, p.adjustments, 0);
      expect(isEqualToBaseline(atZero), `Preset ${p.id} at 0% was not baseline`).toBe(true);
    }
  });

  it('rejects malformed, out-of-range, or executable-injected imported preset JSON', () => {
    expect(parseImportedPresetJson('{bad json').ok).toBe(false);
    expect(parseImportedPresetJson('{"__proto__":{"polluted":true}}').ok).toBe(false);
    expect(
      parseImportedPresetJson(
        JSON.stringify({
          id: 'bad',
          name: 'Extreme',
          category: 'Custom',
          version: '1.0.0',
          supportedAdjustments: ['light'],
          adjustments: { light: { exposure: 999 } },
        }),
      ).ok,
    ).toBe(false);
    expect(
      parseImportedPresetJson(
        JSON.stringify({
          id: 'evil',
          name: 'Script',
          category: 'Custom',
          version: '1.0.0',
          supportedAdjustments: ['light'],
          adjustments: { light: { exposure: 1 } },
          onLoad: 'alert(1)',
        }),
      ).ok,
    ).toBe(false);
  });

  it('accepts a valid exported preset envelope', () => {
    const sample = BUILT_IN_PRESETS[0]!;
    const json = JSON.stringify({
      schema: 'personal-local-only-studio/preset',
      version: '1.0.0',
      preset: sample,
    });
    const res = parseImportedPresetJson(json);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.presets[0]?.id).toBe(sample.id);
  });
});
