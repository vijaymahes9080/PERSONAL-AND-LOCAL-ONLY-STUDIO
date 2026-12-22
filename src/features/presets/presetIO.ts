import { triggerBlobDownload } from '../../codecs/encoder';
import { parseImportedPresetJson } from '../../schemas/preset';
import { sanitizeFilename } from '../../utils/filename';
import type { AdjustmentParams, PresetDefinition } from '../../engine/core/types';
import { createDefaultAdjustments } from '../../engine/core/defaults';
import { HSL_CHANNELS } from '../../engine/core/types';

export function extractPartialFromAdjustments(params: AdjustmentParams): PresetDefinition['adjustments'] {
  const base = createDefaultAdjustments();
  const out: PresetDefinition['adjustments'] = {};
  if (JSON.stringify(params.lens) !== JSON.stringify(base.lens)) out.lens = structuredClone(params.lens);
  if (JSON.stringify(params.light) !== JSON.stringify(base.light)) out.light = structuredClone(params.light);
  if (JSON.stringify(params.colour) !== JSON.stringify(base.colour)) {
    const hsl: PresetDefinition['adjustments']['colour'] = {
      temperature: params.colour.temperature,
      tint: params.colour.tint,
      saturation: params.colour.saturation,
      vibrance: params.colour.vibrance,
      colourBalance: { ...params.colour.colourBalance },
      rgbGain: { ...params.colour.rgbGain },
      hsl: {},
    };
    for (const ch of HSL_CHANNELS) {
      const v = params.colour.hsl[ch];
      if (v.h !== 0 || v.s !== 0 || v.l !== 0) {
        hsl.hsl![ch] = { ...v };
      }
    }
    out.colour = hsl;
  }
  if (JSON.stringify(params.curves) !== JSON.stringify(base.curves)) out.curves = structuredClone(params.curves);
  if (JSON.stringify(params.grading) !== JSON.stringify(base.grading)) out.grading = structuredClone(params.grading);
  if (JSON.stringify(params.lut) !== JSON.stringify(base.lut)) out.lut = structuredClone(params.lut);
  if (JSON.stringify(params.detail) !== JSON.stringify(base.detail)) out.detail = structuredClone(params.detail);
  if (JSON.stringify(params.effects) !== JSON.stringify(base.effects)) out.effects = structuredClone(params.effects);
  if (params.outputSharpening !== 0) out.outputSharpening = params.outputSharpening;
  return out;
}

export function exportSinglePresetJson(preset: PresetDefinition): void {
  const payload = {
    schema: 'personal-local-only-studio/preset',
    version: '1.0.0',
    preset: { ...preset, isCustom: true },
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerBlobDownload(blob, `${sanitizeFilename(preset.name, 'preset')}.studio-preset.json`);
}

export function exportPresetCollectionJson(
  presets: PresetDefinition[],
  collectionName = 'My Custom Presets',
): void {
  const payload = {
    schema: 'personal-local-only-studio/preset-collection',
    version: '1.0.0',
    name: collectionName,
    presets,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerBlobDownload(blob, `${sanitizeFilename(collectionName, 'presets')}.studio-collection.json`);
}

export async function importPresetsFromFile(file: File): Promise<{
  ok: true;
  presets: PresetDefinition[];
} | {
  ok: false;
  error: string;
}> {
  if (file.size > 5 * 1024 * 1024) {
    return { ok: false, error: 'Preset file exceeds maximum allowed size (5 MB).' };
  }
  const text = await file.text();
  const parsed = parseImportedPresetJson(text);
  if (!parsed.ok) return parsed;
  const normalized: PresetDefinition[] = parsed.presets.map((p, idx) => ({
    ...p,
    id: p.id.startsWith('custom-') ? p.id : `custom-${Date.now()}-${idx}-${p.id}`,
    isCustom: true,
    category: p.category === 'Custom' ? 'Custom' : p.category,
  }));
  return { ok: true, presets: normalized };
}
