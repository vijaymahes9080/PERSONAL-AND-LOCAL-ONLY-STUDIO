import type { PresetCategory, PresetDefinition } from '../../engine/core/types';

export interface PresetCollectionFolder {
  num: string;
  code:
    | 'POR'
    | 'WED'
    | 'CIN'
    | 'FLM'
    | 'EDT'
    | 'FSH'
    | 'LFS'
    | 'TRV'
    | 'LND'
    | 'COM'
    | 'B&W'
    | 'FX'
    | 'LGT'
    | 'COR';
  name: string;
  description: string;
}

export const PRESET_COLLECTIONS: readonly PresetCollectionFolder[] = [
  { num: '01', code: 'POR', name: 'Portrait Collection', description: 'Skin-accurate portrait, family, newborn, maternity & studio looks.' },
  { num: '02', code: 'WED', name: 'Wedding Collection', description: 'Traditional, candid, Indian wedding, Haldi, Mehendi, Sangeet & bridal looks.' },
  { num: '03', code: 'CIN', name: 'Cinematic Collection', description: 'Cinema grading, teal & orange, indie, noir & dramatic story palettes.' },
  { num: '04', code: 'FLM', name: 'Film Emulation Collection', description: 'Original analog-inspired negative, slide, instant & halation emulations.' },
  { num: '05', code: 'EDT', name: 'Editorial Collection', description: 'Magazine, dark/light academia, minimalist, clean & rustic aesthetics.' },
  { num: '06', code: 'FSH', name: 'Fashion Collection', description: 'High fashion, runway, beauty editorial, streetwear & monochrome style.' },
  { num: '07', code: 'LFS', name: 'Lifestyle Collection', description: 'Everyday moments, social feeds, reels, seasonal vibes & sports.' },
  { num: '08', code: 'TRV', name: 'Travel Collection', description: 'Documentary travel, coastal, urban streets, adventure & cityscapes.' },
  { num: '09', code: 'LND', name: 'Landscape Collection', description: 'Nature, mountains, forest, seascape, tropical, desert, autumn & snow.' },
  { num: '10', code: 'COM', name: 'Commercial Collection', description: 'Product, food, beverage, real estate, architecture, corporate & branding.' },
  { num: '11', code: 'B&W', name: 'Monochrome Collection', description: 'Classic silver, matte, high/low contrast, fine art & street monochrome.' },
  { num: '12', code: 'FX', name: 'Creative Effects Collection', description: 'Grain, matte, bloom, halation, haze, split toning & cross process.' },
  { num: '13', code: 'LGT', name: 'Lighting Collection', description: 'Golden/blue hour, backlight, flash, window light, high/low key & night.' },
  { num: '14', code: 'COR', name: 'Professional Corrections', description: 'WB, skin balance, highlight/shadow recovery, detail, denoise & lens fixes.' },
] as const;

export type CollectionCode = PresetCollectionFolder['code'];

const CATEGORY_TO_COLLECTION: Record<PresetCategory, CollectionCode> = {
  Cinematic: 'CIN',
  'Teal and Orange': 'CIN',
  'Film Emulation': 'FLM',
  'Vintage and Retro': 'FLM',
  'Natural Portrait': 'POR',
  'Golden Hour': 'LGT',
  'Nature and Landscape': 'LND',
  'Travel Photography': 'TRV',
  'Urban and Street': 'TRV',
  'Dark and Moody': 'FX',
  'Bright and Airy': 'EDT',
  'Black and White': 'B&W',
  'HDR-Inspired': 'COR',
  'Event and Stage': 'LGT',
  'Food Photography': 'COM',
  'Product Photography': 'COM',
  'Architecture and Interior': 'COM',
  'Social Media and Lifestyle': 'LFS',
};

const ID_PREFIX_TO_COLLECTION: Array<[string, CollectionCode]> = [
  ['wed-', 'WED'],
  ['por2-', 'POR'],
  ['fsh-', 'FSH'],
  ['edt-', 'EDT'],
  ['flm2-', 'FLM'],
  ['lnd2-', 'LND'],
  ['lgt-', 'LGT'],
  ['cor-', 'COR'],
  ['fx2-', 'FX'],
  ['lfs2-', 'LFS'],
  ['trv2-', 'TRV'],
  ['com2-', 'COM'],
  ['bw2-', 'B&W'],
  ['cin2-', 'CIN'],
];

export function getPresetCollectionCode(preset: PresetDefinition): CollectionCode | 'CUSTOM' {
  for (const [prefix, code] of ID_PREFIX_TO_COLLECTION) {
    if (preset.id.startsWith(prefix)) return code;
  }
  if (preset.category === 'Custom') return 'CUSTOM';
  return CATEGORY_TO_COLLECTION[preset.category];
}
