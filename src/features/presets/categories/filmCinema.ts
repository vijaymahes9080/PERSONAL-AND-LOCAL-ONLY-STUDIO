import type {
  AdjustmentSection,
  PartialAdjustmentParams,
  PresetCategory,
  PresetDefinition,
} from '../../../engine/core/types';

export function makePreset(
  id: string,
  name: string,
  category: PresetCategory,
  description: string,
  adjustments: PartialAdjustmentParams,
  defaultIntensity = 100,
): PresetDefinition {
  const supportedAdjustments = Object.keys(adjustments) as AdjustmentSection[];
  return {
    id,
    name,
    category,
    description,
    version: '1.0.0',
    defaultIntensity,
    supportedAdjustments: supportedAdjustments.length > 0 ? supportedAdjustments : ['light'],
    adjustments,
  };
}

export const FILM_CINEMA_PRESETS: PresetDefinition[] = [
  // 1. Cinematic (10)
  makePreset('cin-amber-cinema', 'Amber Cinema', 'Cinematic', 'Warm amber highlights over deep slate shadows.', {
    light: { contrast: 22, highlights: -24, shadows: 14, blacks: -10, fade: 8 },
    colour: { temperature: 16, saturation: -8, vibrance: 14 },
    grading: { shadows: { hue: 212, saturation: 28, luminance: -6 }, highlights: { hue: 36, saturation: 30, luminance: 4 }, balance: -12 },
    effects: { vignetteAmount: -24, grainAmount: 14 },
  }),
  makePreset('cin-midnight-blue', 'Midnight Blue', 'Cinematic', 'Cool sapphire shadows with restrained silver highlights.', {
    light: { exposure: -0.25, contrast: 26, highlights: -30, shadows: 8, blacks: -16 },
    colour: { temperature: -24, tint: -6, saturation: -14, vibrance: 10 },
    grading: { shadows: { hue: 220, saturation: 40, luminance: -8 }, midtones: { hue: 210, saturation: 14, luminance: -2 }, highlights: { hue: 200, saturation: 12, luminance: 0 } },
    effects: { vignetteAmount: -32, grainAmount: 18 },
  }),
  makePreset('cin-emerald-noir', 'Emerald Noir', 'Cinematic', 'Muted forest-emerald midtones with crisp dark contrast.', {
    light: { contrast: 28, highlights: -20, shadows: -12, fade: 12 },
    colour: { temperature: -8, tint: -18, saturation: -18 },
    grading: { shadows: { hue: 168, saturation: 34, luminance: -6 }, highlights: { hue: 48, saturation: 14, luminance: 2 } },
    detail: { clarity: 16 },
    effects: { vignetteAmount: -28 },
  }),
  makePreset('cin-crimson-frame', 'Crimson Frame', 'Cinematic', 'Dramatic tungsten shadows with warm crimson skin accents.', {
    light: { contrast: 30, highlights: -28, shadows: 6, blacks: -18 },
    colour: { temperature: 10, tint: 12, saturation: -10, hsl: { red: { s: 22, l: -8 }, blue: { s: -30, l: -12 } } },
    grading: { shadows: { hue: 350, saturation: 24, luminance: -6 }, highlights: { hue: 28, saturation: 22, luminance: 4 } },
    effects: { grainAmount: 22, vignetteAmount: -30 },
  }),
  makePreset('cin-anamorphic-haze', 'Anamorphic Haze', 'Cinematic', 'Soft wide-screen bloom with lifted cyan-slate blacks.', {
    light: { contrast: 12, highlights: -18, shadows: 22, fade: 24 },
    colour: { temperature: -10, saturation: -12, vibrance: 8 },
    grading: { shadows: { hue: 196, saturation: 22, luminance: 4 }, highlights: { hue: 44, saturation: 18, luminance: 6 } },
    detail: { dehaze: -14 },
    effects: { bloom: 28, glow: 14, vignetteAmount: -18 },
  }),
  makePreset('cin-steel-drama', 'Steel Drama', 'Cinematic', 'Hard steel-grey midtones for tense storytelling.', {
    light: { exposure: -0.15, contrast: 34, highlights: -32, shadows: -6, blacks: -22 },
    colour: { temperature: -16, saturation: -32, vibrance: 16 },
    grading: { global: { hue: 215, saturation: 16, luminance: -4 } },
    detail: { clarity: 28, sharpening: 24 },
    effects: { vignetteAmount: -36 },
  }),
  makePreset('cin-copper-dusk', 'Copper Dusk', 'Cinematic', 'Burnished copper midtones and deep espresso blacks.', {
    light: { contrast: 20, highlights: -22, shadows: 18, fade: 14 },
    colour: { temperature: 24, tint: 6, saturation: -10, hsl: { orange: { h: -6, s: 18, l: -4 }, green: { s: -40 } } },
    grading: { shadows: { hue: 24, saturation: 26, luminance: -8 }, highlights: { hue: 42, saturation: 26, luminance: 4 } },
    effects: { vignetteAmount: -22, grainAmount: 16 },
  }),
  makePreset('cin-neon-drift', 'Neon Drift', 'Cinematic', 'Electric violet-cyan shadows with vivid magenta lights.', {
    light: { exposure: -0.1, contrast: 26, highlights: -16, shadows: 16 },
    colour: { temperature: -18, tint: 24, vibrance: 28, hsl: { aqua: { s: 32 }, magenta: { s: 28 }, blue: { h: -10, s: 22 } } },
    grading: { shadows: { hue: 200, saturation: 36, luminance: -4 }, highlights: { hue: 306, saturation: 28, luminance: 4 } },
    effects: { bloom: 32, grainAmount: 20 },
  }),
  makePreset('cin-bleached-epic', 'Bleached Epic', 'Cinematic', 'Desaturated high-contrast bleach-bypass film aesthetic.', {
    light: { contrast: 42, highlights: -26, shadows: -14, whites: 18, blacks: -18 },
    colour: { saturation: -48, vibrance: 10 },
    detail: { clarity: 34, texture: 18 },
    effects: { grainAmount: 26, vignetteAmount: -28 },
  }),
  makePreset('cin-velvet-horizon', 'Velvet Horizon', 'Cinematic', 'Subtle plum shadows balancing muted gold skies.', {
    light: { contrast: 16, highlights: -28, shadows: 24, fade: 16 },
    colour: { temperature: 8, tint: 14, saturation: -6 },
    grading: { shadows: { hue: 280, saturation: 20, luminance: -4 }, highlights: { hue: 42, saturation: 24, luminance: 2 } },
    curves: { master: [{ x: 0, y: 0.04 }, { x: 0.25, y: 0.22 }, { x: 0.75, y: 0.79 }, { x: 1, y: 0.96 }] },
  }),

  // 2. Teal and Orange (10)
  makePreset('to-classic-blockbuster', 'Classic Blockbuster', 'Teal and Orange', 'Signature cyan shadow split against warm orange highlights.', {
    light: { contrast: 24, highlights: -18, shadows: 14, blacks: -12 },
    colour: { saturation: 8, vibrance: 18, hsl: { orange: { s: 24, l: 4 }, blue: { h: -18, s: 26 }, aqua: { s: 20 }, green: { h: 24, s: -28 } } },
    grading: { shadows: { hue: 192, saturation: 36, luminance: -4 }, highlights: { hue: 30, saturation: 34, luminance: 4 } },
  }),
  makePreset('to-pacific-sunset', 'Pacific Sunset', 'Teal and Orange', 'Soft sea-foam shadows paired with peach-amber glow.', {
    light: { contrast: 14, highlights: -24, shadows: 20, fade: 10 },
    colour: { temperature: 12, vibrance: 22, hsl: { yellow: { h: -14, s: 12 }, blue: { h: -22, s: 18 }, aqua: { s: 24 } } },
    grading: { shadows: { hue: 182, saturation: 26, luminance: 0 }, highlights: { hue: 26, saturation: 28, luminance: 6 } },
    effects: { glow: 12 },
  }),
  makePreset('to-desert-highway', 'Desert Highway', 'Teal and Orange', 'Burnt terracotta highlights and dusty teal skies.', {
    light: { exposure: 0.1, contrast: 26, highlights: -22, shadows: 10 },
    colour: { temperature: 20, hsl: { orange: { h: -8, s: 28, l: -4 }, yellow: { h: -18, s: 16 }, blue: { h: -26, s: 18 }, green: { s: -42 } } },
    grading: { shadows: { hue: 196, saturation: 28, luminance: -4 }, midtones: { hue: 24, saturation: 16, luminance: 2 } },
    detail: { dehaze: 14 },
  }),
  makePreset('to-deep-tropic', 'Deep Tropic', 'Teal and Orange', 'Dense jade shadows with sunlit mango skin tones.', {
    light: { contrast: 22, highlights: -16, shadows: 8, blacks: -14 },
    colour: { temperature: 8, tint: -8, vibrance: 24, hsl: { green: { h: 28, s: 14, l: -14 }, orange: { s: 22 }, aqua: { s: 28 } } },
    grading: { shadows: { hue: 174, saturation: 34, luminance: -6 }, highlights: { hue: 34, saturation: 26, luminance: 4 } },
  }),
  makePreset('to-muted-teal', 'Muted Teal', 'Teal and Orange', 'Restrained editorial teal-orange with soft grain.', {
    light: { contrast: 16, highlights: -26, shadows: 18, fade: 18 },
    colour: { saturation: -14, vibrance: 16, hsl: { blue: { h: -16, s: 8 }, orange: { s: 14 }, green: { s: -38 } } },
    grading: { shadows: { hue: 190, saturation: 22, luminance: 0 }, highlights: { hue: 32, saturation: 20, luminance: 2 } },
    effects: { grainAmount: 16 },
  }),
  makePreset('to-cyber-harbor', 'Cyber Harbor', 'Teal and Orange', 'High-chroma aqua reflections against sodium-lamp orange.', {
    light: { contrast: 32, highlights: -20, shadows: 12, blacks: -18 },
    colour: { vibrance: 32, hsl: { aqua: { s: 38, l: 6 }, blue: { h: -24, s: 28 }, orange: { h: -6, s: 34 }, purple: { s: -32 } } },
    grading: { shadows: { hue: 188, saturation: 44, luminance: -6 }, highlights: { hue: 26, saturation: 38, luminance: 6 } },
    effects: { bloom: 20 },
  }),
  makePreset('to-rust-and-river', 'Rust and River', 'Teal and Orange', 'Autumn rust foliage separated from cool slate water.', {
    light: { contrast: 20, highlights: -14, shadows: 16 },
    colour: { temperature: 10, hsl: { yellow: { h: -28, s: 20 }, orange: { h: -10, s: 26, l: -6 }, red: { h: 10, s: 14 }, blue: { h: -12, s: 20 } } },
    grading: { shadows: { hue: 200, saturation: 24, luminance: -4 }, midtones: { hue: 22, saturation: 14, luminance: 0 } },
    detail: { clarity: 14 },
  }),
  makePreset('to-arctic-fire', 'Arctic Fire', 'Teal and Orange', 'Crisp glacier cyan shadows warmed by bright firelight.', {
    light: { contrast: 28, highlights: -28, shadows: 18, whites: 10 },
    colour: { temperature: -6, hsl: { aqua: { s: 32, l: 8 }, blue: { h: -14, s: 24 }, orange: { s: 30, l: 4 }, red: { s: 18 } } },
    grading: { shadows: { hue: 194, saturation: 38, luminance: -2 }, highlights: { hue: 30, saturation: 32, luminance: 4 } },
    detail: { dehaze: 18 },
  }),
  makePreset('to-bronze-coast', 'Bronze Coast', 'Teal and Orange', 'Sun-baked bronze highlights with deep ocean-teal lows.', {
    light: { contrast: 18, highlights: -20, shadows: 20, fade: 8 },
    colour: { temperature: 18, hsl: { yellow: { h: -16, s: -8 }, orange: { s: 20, l: -2 }, aqua: { s: 22, l: -6 }, blue: { h: -20, s: 16 } } },
    grading: { shadows: { hue: 186, saturation: 30, luminance: -4 }, highlights: { hue: 38, saturation: 26, luminance: 2 } },
    effects: { vignetteAmount: -18 },
  }),
  makePreset('to-soft-split', 'Soft Split', 'Teal and Orange', 'Gentle everyday teal-and-orange tone ideal for portraits.', {
    light: { contrast: 10, highlights: -14, shadows: 14 },
    colour: { temperature: 4, vibrance: 12, hsl: { orange: { s: 10, l: 4 }, blue: { h: -10, s: 12 }, aqua: { s: 12 } } },
    grading: { shadows: { hue: 196, saturation: 16, luminance: 0 }, highlights: { hue: 34, saturation: 14, luminance: 2 }, intensity: 75 },
  }),

  // 3. Film Emulation (10)
  makePreset('film-desert-film', 'Desert Film', 'Film Emulation', 'Warm daylight negative stock with creamy highlights and gentle grain.', {
    light: { contrast: 10, highlights: -26, shadows: 22, fade: 14 },
    colour: { temperature: 18, tint: 4, saturation: -8, vibrance: 14, hsl: { yellow: { h: -10, s: -10 }, green: { h: 16, s: -24, l: -6 } } },
    grading: { shadows: { hue: 40, saturation: 12, luminance: 4 }, highlights: { hue: 44, saturation: 16, luminance: 2 } },
    effects: { grainAmount: 20, grainSize: 1.3 },
  }),
  makePreset('film-warm-negative', 'Warm Negative', 'Film Emulation', 'Rich portrait color negative feel with soft shadow roll-off.', {
    light: { contrast: 12, highlights: -22, shadows: 26, blacks: 8, fade: 10 },
    colour: { temperature: 14, tint: 8, vibrance: 12, hsl: { orange: { s: 8, l: 6 }, red: { h: 6, s: -6 } } },
    curves: { master: [{ x: 0, y: 0.03 }, { x: 0.25, y: 0.24 }, { x: 0.78, y: 0.8 }, { x: 1, y: 0.96 }] },
    effects: { grainAmount: 16, grainSize: 1.1 },
  }),
  makePreset('film-cool-slide', 'Cool Slide', 'Film Emulation', 'Crisp positive slide transparency with cool shadows and vivid reds.', {
    light: { contrast: 28, highlights: -16, shadows: -10, blacks: -14 },
    colour: { temperature: -12, tint: 6, saturation: 14, hsl: { red: { s: 20, l: -4 }, blue: { s: 22, l: -8 }, green: { h: 12, s: 10 } } },
    grading: { shadows: { hue: 224, saturation: 20, luminance: -4 } },
    effects: { grainAmount: 10 },
  }),
  makePreset('film-green-consumer', 'Green Consumer', 'Film Emulation', 'Casual everyday 35mm emulsion with subtle jade shadow tint.', {
    light: { contrast: 16, highlights: -18, shadows: 18, fade: 16 },
    colour: { temperature: 4, tint: -10, saturation: -4, hsl: { green: { s: 14, l: -8 }, yellow: { h: 6, s: -8 } } },
    grading: { shadows: { hue: 148, saturation: 20, luminance: 2 }, highlights: { hue: 48, saturation: 10, luminance: 2 } },
    effects: { grainAmount: 24, grainSize: 1.4 },
  }),
  makePreset('film-tungsten-night', 'Tungsten Night', 'Film Emulation', 'Halation-inspired blue-balance night stock for street lamps.', {
    light: { contrast: 22, highlights: -24, shadows: 16, fade: 12 },
    colour: { temperature: -28, tint: -6, vibrance: 18, hsl: { aqua: { s: 24 }, blue: { s: 20 }, red: { s: 16 } } },
    grading: { shadows: { hue: 208, saturation: 30, luminance: -2 }, highlights: { hue: 14, saturation: 18, luminance: 4 } },
    effects: { bloom: 26, grainAmount: 28, grainSize: 1.5 },
  }),
  makePreset('film-muted-pastel', 'Muted Pastel', 'Film Emulation', 'Airy medium-format negative rendering with pale lifted shadows.', {
    light: { exposure: 0.25, contrast: -8, highlights: -32, shadows: 34, fade: 18 },
    colour: { temperature: 6, tint: 6, saturation: -16, vibrance: 12, hsl: { green: { h: 18, s: -22, l: 10 }, blue: { h: -10, s: -18, l: 12 } } },
    effects: { grainAmount: 12, grainSize: 1.1 },
  }),
  makePreset('film-gold-400', 'Gold 400', 'Film Emulation', 'Punchy amber-gold grain evoking sunlit vacation rolls.', {
    light: { contrast: 18, highlights: -18, shadows: 14, fade: 8 },
    colour: { temperature: 22, tint: 4, saturation: 10, hsl: { yellow: { h: -8, s: 20 }, orange: { s: 16 }, blue: { h: -12, s: 10 } } },
    grading: { midtones: { hue: 40, saturation: 18, luminance: 2 } },
    effects: { grainAmount: 22, grainSize: 1.35 },
  }),
  makePreset('film-instant-border', 'Instant Fade', 'Film Emulation', 'Instant-pack emulsion with magenta-warm shadows and matte finish.', {
    light: { contrast: 8, highlights: -24, shadows: 28, fade: 28 },
    colour: { temperature: 10, tint: 12, saturation: -18 },
    grading: { shadows: { hue: 320, saturation: 16, luminance: 4 }, highlights: { hue: 52, saturation: 14, luminance: 4 } },
    effects: { matte: 32, grainAmount: 18, vignetteAmount: -20 },
  }),
  makePreset('film-cross-process', 'Cross Process', 'Film Emulation', 'Experimental slide-in-C41 curve shift with acid yellows and cyan lows.', {
    light: { contrast: 28, highlights: -10, shadows: 8 },
    colour: { tint: -12, saturation: 16 },
    curves: {
      r: [{ x: 0, y: 0.02 }, { x: 0.3, y: 0.22 }, { x: 0.72, y: 0.84 }, { x: 1, y: 0.96 }],
      g: [{ x: 0, y: 0 }, { x: 0.5, y: 0.56 }, { x: 1, y: 0.94 }],
      b: [{ x: 0, y: 0.14 }, { x: 0.35, y: 0.32 }, { x: 0.75, y: 0.68 }, { x: 1, y: 0.84 }],
    },
    effects: { grainAmount: 20 },
  }),
  makePreset('film-cinema-vision', 'Cinema Print', 'Film Emulation', 'Soft-shoulder motion picture print emulation with natural neutrals.', {
    light: { contrast: 20, highlights: -28, shadows: 18, fade: 14, dynamicRange: 20 },
    colour: { temperature: 6, saturation: -10, vibrance: 10 },
    grading: { shadows: { hue: 198, saturation: 18, luminance: -2 }, highlights: { hue: 38, saturation: 16, luminance: 2 } },
    effects: { grainAmount: 14, grainSize: 1.0 },
  }),

  // 4. Vintage and Retro (10)
  makePreset('vin-golden-memory', 'Golden Memory', 'Vintage and Retro', 'Nostalgic warm afternoon tones with soft matte shadows.', {
    light: { contrast: -6, highlights: -24, shadows: 24, fade: 26 },
    colour: { temperature: 28, tint: 6, saturation: -16 },
    grading: { shadows: { hue: 32, saturation: 20, luminance: 6 }, highlights: { hue: 46, saturation: 22, luminance: 4 } },
    effects: { sepia: 18, grainAmount: 26, vignetteAmount: -24 },
  }),
  makePreset('vin-70s-postcard', '70s Postcard', 'Vintage and Retro', 'Sun-bleached amber and muted teal print throwback.', {
    light: { contrast: 14, highlights: -18, shadows: 18, fade: 22 },
    colour: { temperature: 24, saturation: -12, hsl: { red: { h: 12, s: -12 }, blue: { h: -24, s: -18 }, yellow: { h: -10, s: 18 } } },
    grading: { shadows: { hue: 170, saturation: 18, luminance: 2 }, highlights: { hue: 44, saturation: 26, luminance: 2 } },
    effects: { grainAmount: 30, grainSize: 1.6 },
  }),
  makePreset('vin-polaroid-warm', 'Warm Print', 'Vintage and Retro', 'Creamy highlights and soft dusty blacks reminiscent of boxed prints.', {
    light: { contrast: 4, highlights: -30, shadows: 30, fade: 34 },
    colour: { temperature: 16, tint: 8, saturation: -24 },
    effects: { matte: 28, sepia: 12, grainAmount: 22, softFocus: 10 },
  }),
  makePreset('vin-sepia-archive', 'Sepia Archive', 'Vintage and Retro', 'Warm darkroom sepia print with rich edge vignette.', {
    light: { contrast: 18, highlights: -18, shadows: 12, fade: 18 },
    effects: { monochrome: 100, sepia: 68, grainAmount: 28, vignetteAmount: -38 },
  }),
  makePreset('vin-faded-denim', 'Faded Denim', 'Vintage and Retro', 'Washed cobalt shadows with softened paper highlights.', {
    light: { contrast: 6, highlights: -22, shadows: 26, fade: 30 },
    colour: { temperature: -14, saturation: -26, hsl: { blue: { s: 14, l: -4 } } },
    grading: { shadows: { hue: 220, saturation: 24, luminance: 6 } },
    effects: { matte: 20, grainAmount: 20 },
  }),
  makePreset('vin-80s-synth', '80s Analog', 'Vintage and Retro', 'Magenta-laced retro flash look with crisp grain.', {
    light: { contrast: 22, highlights: -10, shadows: 14, fade: 18 },
    colour: { tint: 20, vibrance: 16, hsl: { magenta: { s: 24 }, aqua: { s: 20 } } },
    grading: { shadows: { hue: 268, saturation: 24, luminance: 2 }, highlights: { hue: 340, saturation: 18, luminance: 4 } },
    effects: { glow: 16, grainAmount: 26 },
  }),
  makePreset('vin-antique-parchment', 'Antique Parchment', 'Vintage and Retro', 'Low-contrast parchment warmth ideal for heirlooms and textures.', {
    light: { contrast: -10, highlights: -26, shadows: 24, fade: 28 },
    colour: { temperature: 32, saturation: -38 },
    detail: { clarity: -8 },
    effects: { sepia: 32, vignetteAmount: -28, grainAmount: 24 },
  }),
  makePreset('vin-flea-market', 'Flea Market', 'Vintage and Retro', 'Dusty olive-amber cast with tactile film sharpness.', {
    light: { contrast: 14, highlights: -20, shadows: 16, fade: 20 },
    colour: { temperature: 18, tint: -12, saturation: -22 },
    grading: { shadows: { hue: 82, saturation: 18, luminance: 2 }, highlights: { hue: 40, saturation: 18, luminance: 0 } },
    detail: { texture: 18 },
    effects: { grainAmount: 28 },
  }),
  makePreset('vin-vermilion-slide', 'Vermilion Retro', 'Vintage and Retro', 'Punchy orange-red retro highlights with dense matte darks.', {
    light: { contrast: 24, highlights: -14, shadows: 6, fade: 22 },
    colour: { temperature: 14, hsl: { red: { h: 12, s: 26 }, orange: { h: -6, s: 18 }, green: { s: -36 } } },
    effects: { matte: 22, grainAmount: 22, vignetteAmount: -26 },
  }),
  makePreset('vin-heirloom-fade', 'Heirloom Fade', 'Vintage and Retro', 'Delicate faded neutral tone preserving gentle skin hues.', {
    light: { contrast: -4, highlights: -20, shadows: 22, fade: 36 },
    colour: { temperature: 10, saturation: -20 },
    effects: { matte: 24, grainAmount: 18, softFocus: 12 },
  }),

  // 5. Natural Portrait (10)
  makePreset('por-soft-daylight', 'Soft Daylight', 'Natural Portrait', 'Balanced luminous daylight preserving true-to-life skin tones.', {
    light: { exposure: 0.15, contrast: 8, highlights: -22, shadows: 24, whites: 6 },
    colour: { temperature: 6, tint: 4, vibrance: 10, hsl: { orange: { s: -6, l: 8 }, red: { h: 4, s: -4 } } },
    detail: { texture: -8, sharpening: 14 },
  }),
  makePreset('por-clean-skin', 'Clean Editorial', 'Natural Portrait', 'Neutral white balance and crisp micro-contrast for studio portraits.', {
    light: { exposure: 0.1, contrast: 14, highlights: -18, shadows: 18, blacks: -6 },
    colour: { saturation: -6, vibrance: 12, hsl: { orange: { s: -4, l: 6 }, yellow: { s: -16 } } },
    detail: { clarity: 6, sharpening: 22, luminanceDenoise: 10 },
  }),
  makePreset('por-peach-glow', 'Peach Glow', 'Natural Portrait', 'Gentle warm peach midtones with flattering soft highlights.', {
    light: { exposure: 0.15, contrast: 6, highlights: -26, shadows: 22 },
    colour: { temperature: 12, tint: 8, vibrance: 14, hsl: { orange: { h: -4, s: 8, l: 8 } } },
    grading: { highlights: { hue: 26, saturation: 12, luminance: 4 } },
    effects: { glow: 8 },
  }),
  makePreset('por-window-light', 'Window Light', 'Natural Portrait', 'Calm directional contrast tailored for indoor natural-light portraits.', {
    light: { contrast: 12, highlights: -24, shadows: 20, fade: 8 },
    colour: { temperature: -4, tint: 2, saturation: -10, vibrance: 8 },
    grading: { shadows: { hue: 214, saturation: 12, luminance: -2 }, highlights: { hue: 40, saturation: 8, luminance: 2 } },
    effects: { vignetteAmount: -14 },
  }),
  makePreset('por-rich-studio', 'Rich Studio', 'Natural Portrait', 'Sculpted midtone depth with crisp eyes and velvety blacks.', {
    light: { contrast: 20, highlights: -16, shadows: 10, blacks: -12 },
    colour: { temperature: 4, saturation: -4, vibrance: 14 },
    detail: { clarity: 14, sharpening: 26, sharpeningRadius: 0.8 },
    effects: { vignetteAmount: -18 },
  }),
  makePreset('por-cool-minimal', 'Cool Minimal', 'Natural Portrait', 'Airy cool-neutral skin rendering with desaturated foliage.', {
    light: { exposure: 0.2, contrast: 6, highlights: -20, shadows: 24, fade: 6 },
    colour: { temperature: -10, saturation: -14, hsl: { green: { s: -42, l: 6 }, yellow: { s: -28 } } },
  }),
  makePreset('por-honey-warmth', 'Honey Warmth', 'Natural Portrait', 'Sun-kissed honey warmth keeping highlights smooth.', {
    light: { contrast: 10, highlights: -26, shadows: 20 },
    colour: { temperature: 16, vibrance: 12, hsl: { orange: { s: 10, l: 4 }, yellow: { h: -8, s: -6 } } },
    grading: { midtones: { hue: 36, saturation: 14, luminance: 2 } },
  }),
  makePreset('por-candid-film', 'Candid Portrait', 'Natural Portrait', 'Subtle documentary warmth with light organic grain.', {
    light: { contrast: 12, highlights: -22, shadows: 18, fade: 12 },
    colour: { temperature: 8, saturation: -8, vibrance: 8 },
    effects: { grainAmount: 14, grainSize: 1.1 },
  }),
  makePreset('por-soft-beauty', 'Soft Diffusion', 'Natural Portrait', 'Subtle highlight halation and softened harsh edges.', {
    light: { exposure: 0.15, contrast: 4, highlights: -28, shadows: 26 },
    colour: { temperature: 6, tint: 6, vibrance: 8 },
    detail: { texture: -16, luminanceDenoise: 14, colourDenoise: 16 },
    effects: { softFocus: 14, glow: 10 },
  }),
  makePreset('por-editorial-matte', 'Editorial Matte', 'Natural Portrait', 'Modern magazine matte blacks paired with calm natural tones.', {
    light: { contrast: 16, highlights: -24, shadows: 16, fade: 20 },
    colour: { temperature: 2, saturation: -16, vibrance: 10 },
    grading: { shadows: { hue: 220, saturation: 8, luminance: 2 } },
    detail: { clarity: 10 },
  }),
];
