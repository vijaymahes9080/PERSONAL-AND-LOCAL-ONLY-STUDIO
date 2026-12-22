import type { PresetDefinition } from '../../../engine/core/types';
import { makePreset } from './filmCinema';

export const NATURE_STREET_PRESETS: PresetDefinition[] = [
  // 6. Golden Hour (10)
  makePreset('gh-amber-glow', 'Amber Glow', 'Golden Hour', 'Warm late-afternoon radiance with soft glowing highlights.', {
    light: { exposure: 0.1, contrast: 14, highlights: -28, shadows: 22 },
    colour: { temperature: 28, tint: 6, vibrance: 18, hsl: { yellow: { h: -12, s: 18 }, orange: { s: 16 } } },
    grading: { highlights: { hue: 38, saturation: 28, luminance: 6 } },
    effects: { glow: 16, bloom: 14 },
  }),
  makePreset('gh-honey-sun', 'Honey Sun', 'Golden Hour', 'Rich liquid-gold highlights balancing soft cool shadows.', {
    light: { contrast: 16, highlights: -24, shadows: 20, fade: 8 },
    colour: { temperature: 24, tint: 4, vibrance: 20 },
    grading: { shadows: { hue: 228, saturation: 14, luminance: -2 }, highlights: { hue: 44, saturation: 32, luminance: 4 } },
  }),
  makePreset('gh-backlit-haze', 'Backlit Haze', 'Golden Hour', 'Dreamy sunlit haze for backlit portraits and meadows.', {
    light: { exposure: 0.25, contrast: -6, highlights: -32, shadows: 32, fade: 20 },
    colour: { temperature: 30, tint: 8, saturation: -8, vibrance: 12 },
    detail: { dehaze: -20 },
    effects: { bloom: 26, glow: 20 },
  }),
  makePreset('gh-rose-dusk', 'Rose Dusk', 'Golden Hour', 'Pastel rose-apricot sunset warmth with lavender shadows.', {
    light: { contrast: 12, highlights: -26, shadows: 24, fade: 10 },
    colour: { temperature: 16, tint: 20, vibrance: 18 },
    grading: { shadows: { hue: 290, saturation: 18, luminance: 0 }, highlights: { hue: 18, saturation: 26, luminance: 4 } },
  }),
  makePreset('gh-sahara-gold', 'Sahara Gold', 'Golden Hour', 'Deep ochre dunes with sculpted contrast and warm haze.', {
    light: { contrast: 24, highlights: -22, shadows: 14, blacks: -10 },
    colour: { temperature: 34, hsl: { yellow: { h: -16, s: 22 }, orange: { h: -6, s: 24 }, green: { s: -40 } } },
    detail: { clarity: 18, dehaze: 10 },
  }),
  makePreset('gh-apricot-breeze', 'Apricot Breeze', 'Golden Hour', 'Airy apricot brightness tailored for breezy coastal evenings.', {
    light: { exposure: 0.2, contrast: 8, highlights: -22, shadows: 26 },
    colour: { temperature: 20, tint: 10, vibrance: 16, hsl: { orange: { l: 8 } } },
    grading: { highlights: { hue: 28, saturation: 22, luminance: 6 } },
  }),
  makePreset('gh-burnt-horizon', 'Burnt Horizon', 'Golden Hour', 'Dramatic crimson-amber skies with deep silhouette shadows.', {
    light: { contrast: 30, highlights: -34, shadows: -12, blacks: -18 },
    colour: { temperature: 32, tint: 12, vibrance: 26, hsl: { red: { s: 24 }, orange: { s: 28 } } },
    effects: { vignetteAmount: -26 },
  }),
  makePreset('gh-golden-meadow', 'Golden Meadow', 'Golden Hour', 'Warm olive greens glowing beside luminous amber grass.', {
    light: { contrast: 14, highlights: -22, shadows: 20 },
    colour: { temperature: 22, hsl: { green: { h: -24, s: -10, l: 4 }, yellow: { h: -10, s: 20 } } },
    effects: { glow: 12 },
  }),
  makePreset('gh-sunset-silhouette', 'Sunset Silhouette', 'Golden Hour', 'Deep crisp shadows letting glowing sky gradients command focus.', {
    light: { exposure: -0.2, contrast: 28, highlights: -36, shadows: -26, blacks: -24 },
    colour: { temperature: 26, tint: 14, saturation: 18 },
    detail: { dehaze: 16 },
  }),
  makePreset('gh-last-light', 'Last Light', 'Golden Hour', 'Subtle twilight gold lingering against cool blue shade.', {
    light: { contrast: 16, highlights: -24, shadows: 22, fade: 8 },
    colour: { temperature: 14, tint: 6, vibrance: 14 },
    grading: { shadows: { hue: 218, saturation: 22, luminance: -2 }, highlights: { hue: 40, saturation: 28, luminance: 2 } },
  }),

  // 7. Nature and Landscape (10)
  makePreset('nat-forest-light', 'Forest Light', 'Nature and Landscape', 'Deep moss greens with dappled sunlit highlights.', {
    light: { contrast: 18, highlights: -26, shadows: 22, blacks: -10 },
    colour: { temperature: 4, tint: -8, vibrance: 16, hsl: { green: { h: 12, s: 8, l: -10 }, yellow: { h: 14, s: -14 } } },
    detail: { clarity: 16, dehaze: 12 },
    effects: { vignetteAmount: -16 },
  }),
  makePreset('nat-alpine-crisp', 'Alpine Crisp', 'Nature and Landscape', 'High-clarity mountain air with cool crisp blue skies.', {
    light: { contrast: 22, highlights: -28, shadows: 18, whites: 12 },
    colour: { temperature: -8, vibrance: 20, hsl: { blue: { s: 22, l: -10 }, aqua: { s: 14 } } },
    detail: { clarity: 24, dehaze: 22, sharpening: 28 },
  }),
  makePreset('nat-nordic-moss', 'Nordic Moss', 'Nature and Landscape', 'Moody overcast earth tones with subdued sage foliage.', {
    light: { contrast: 16, highlights: -30, shadows: 20, fade: 14 },
    colour: { temperature: -10, saturation: -24, vibrance: 12, hsl: { green: { h: 16, s: -32, l: -12 }, yellow: { s: -42 } } },
    grading: { shadows: { hue: 196, saturation: 18, luminance: -4 } },
  }),
  makePreset('nat-autumn-canopy', 'Autumn Canopy', 'Nature and Landscape', 'Warm crimson and ochre leaves glowing against cool shade.', {
    light: { contrast: 20, highlights: -22, shadows: 18 },
    colour: { temperature: 16, vibrance: 24, hsl: { yellow: { h: -24, s: 22 }, orange: { h: -8, s: 26 }, red: { s: 20 }, green: { h: -18, s: -28 } } },
    detail: { clarity: 14 },
  }),
  makePreset('nat-misty-valley', 'Misty Valley', 'Nature and Landscape', 'Soft atmospheric depth enhancing foggy ridges and valleys.', {
    light: { contrast: 8, highlights: -26, shadows: 28, fade: 16 },
    colour: { temperature: -12, saturation: -18, vibrance: 10 },
    detail: { dehaze: -18, clarity: 12 },
    effects: { glow: 10 },
  }),
  makePreset('nat-emerald-falls', 'Emerald Falls', 'Nature and Landscape', 'Lush saturated waterfalls with velvety dark basalt rocks.', {
    light: { contrast: 22, highlights: -32, shadows: 16, blacks: -14 },
    colour: { tint: -10, vibrance: 22, hsl: { green: { s: 22, l: -8 }, aqua: { s: 24, l: -6 }, blue: { s: 12 } } },
    detail: { clarity: 18, texture: 14 },
  }),
  makePreset('nat-canyon-strata', 'Canyon Strata', 'Nature and Landscape', 'Rich red-rock layering with crisp shadow texture.', {
    light: { contrast: 24, highlights: -26, shadows: 24 },
    colour: { temperature: 18, vibrance: 20, hsl: { red: { s: 18, l: -8 }, orange: { s: 24, l: -4 }, blue: { s: 18, l: -8 } } },
    detail: { clarity: 26, texture: 18, dehaze: 14 },
  }),
  makePreset('nat-meadow-dew', 'Meadow Dew', 'Nature and Landscape', 'Fresh spring luminosity with lively natural greens.', {
    light: { exposure: 0.15, contrast: 10, highlights: -20, shadows: 22 },
    colour: { temperature: 4, vibrance: 20, hsl: { green: { h: -6, s: 16, l: 4 }, yellow: { s: 10 } } },
    detail: { sharpening: 18 },
  }),
  makePreset('nat-ocean-cliff', 'Ocean Cliff', 'Nature and Landscape', 'Dynamic cobalt seas framed by rugged sunlit stone.', {
    light: { contrast: 24, highlights: -28, shadows: 20, blacks: -10 },
    colour: { temperature: -6, vibrance: 22, hsl: { blue: { h: -10, s: 24, l: -6 }, aqua: { s: 26 } } },
    detail: { clarity: 22, dehaze: 18 },
  }),
  makePreset('nat-storm-ridge', 'Storm Ridge', 'Nature and Landscape', 'Brooding overcast skies carved with bold dramatic texture.', {
    light: { exposure: -0.2, contrast: 32, highlights: -38, shadows: 14, blacks: -18 },
    colour: { temperature: -16, saturation: -20, vibrance: 16 },
    detail: { clarity: 34, dehaze: 28 },
    effects: { vignetteAmount: -28 },
  }),

  // 8. Travel Photography (10)
  makePreset('trv-coastal-fade', 'Coastal Fade', 'Travel Photography', 'Breezy sun-washed azure seas and warm limestone highlights.', {
    light: { exposure: 0.15, contrast: 10, highlights: -26, shadows: 24, fade: 14 },
    colour: { temperature: 6, vibrance: 16, hsl: { aqua: { s: 20, l: 6 }, blue: { h: -14, s: 10, l: 6 }, yellow: { s: -12 } } },
    effects: { grainAmount: 10 },
  }),
  makePreset('trv-bazaar-spice', 'Bazaar Spice', 'Travel Photography', 'Rich market vibrancy celebrating terracotta, saffron, and indigo.', {
    light: { contrast: 20, highlights: -18, shadows: 22 },
    colour: { temperature: 16, vibrance: 26, hsl: { red: { s: 20 }, orange: { s: 24 }, yellow: { h: -8, s: 18 }, blue: { s: 16 } } },
    detail: { clarity: 16, texture: 12 },
  }),
  makePreset('trv-mountain-road', 'Mountain Road', 'Travel Photography', 'Crisp scenic clarity balancing shadowed asphalt and bright peaks.', {
    light: { contrast: 20, highlights: -28, shadows: 26 },
    colour: { temperature: 2, vibrance: 18, hsl: { blue: { s: 18, l: -6 }, green: { h: 12, s: -14 } } },
    detail: { dehaze: 16, clarity: 18, sharpening: 20 },
  }),
  makePreset('trv-mediterranean-sun', 'Mediterranean Sun', 'Travel Photography', 'Bright whitewashed walls against deep Aegean blues.', {
    light: { exposure: 0.2, contrast: 16, highlights: -24, shadows: 20, whites: 10 },
    colour: { temperature: 10, vibrance: 22, hsl: { blue: { s: 26, l: -8 }, aqua: { s: 20 } } },
    detail: { dehaze: 12 },
  }),
  makePreset('trv-kyoto-rain', 'Temple Rain', 'Travel Photography', 'Quiet overcast greens, cedar warmth, and damp slate tones.', {
    light: { contrast: 18, highlights: -24, shadows: 18, fade: 12 },
    colour: { temperature: -6, saturation: -14, hsl: { red: { s: 20, l: -6 }, green: { h: 18, s: -12, l: -12 } } },
    grading: { shadows: { hue: 204, saturation: 20, luminance: -2 } },
    detail: { clarity: 14 },
  }),
  makePreset('trv-island-breeze', 'Island Breeze', 'Travel Photography', 'Vibrant turquoise shallows and soft sandy warm whites.', {
    light: { exposure: 0.15, contrast: 12, highlights: -22, shadows: 20 },
    colour: { temperature: 10, vibrance: 28, hsl: { aqua: { s: 32, l: 4 }, blue: { h: -18, s: 18 }, orange: { s: 14 } } },
  }),
  makePreset('trv-alpine-train', 'Alpine Train', 'Travel Photography', 'Muted editorial travel palette for moody scenic windows.', {
    light: { contrast: 14, highlights: -28, shadows: 24, fade: 16 },
    colour: { temperature: -6, saturation: -18, vibrance: 10 },
    grading: { shadows: { hue: 208, saturation: 18, luminance: 2 }, highlights: { hue: 40, saturation: 12, luminance: 2 } },
    effects: { grainAmount: 14 },
  }),
  makePreset('trv-old-town', 'Old Town Charm', 'Travel Photography', 'Warm cobblestone amber paired with crisp architectural contrast.', {
    light: { contrast: 18, highlights: -20, shadows: 18 },
    colour: { temperature: 18, vibrance: 14, hsl: { orange: { s: 16, l: -4 }, blue: { s: -10 } } },
    detail: { clarity: 18, texture: 12 },
    effects: { vignetteAmount: -14 },
  }),
  makePreset('trv-safari-dust', 'Savannah Dust', 'Travel Photography', 'Sunlit khaki gold and calm muted horizons for wildlife trips.', {
    light: { contrast: 16, highlights: -26, shadows: 20, fade: 10 },
    colour: { temperature: 22, saturation: -12, vibrance: 14, hsl: { yellow: { h: -12, s: -6 }, green: { h: -20, s: -30 } } },
    detail: { dehaze: 10, sharpening: 20 },
  }),
  makePreset('trv-postcard-vivid', 'Postcard Vivid', 'Travel Photography', 'Balanced punchy contrast and lively colour ready for travel albums.', {
    light: { contrast: 20, highlights: -20, shadows: 22, whites: 8, blacks: -8 },
    colour: { saturation: 10, vibrance: 22 },
    detail: { clarity: 14, dehaze: 10, sharpening: 18 },
  }),

  // 9. Urban and Street (10)
  makePreset('urb-monsoon-streets', 'Monsoon Streets', 'Urban and Street', 'Wet asphalt reflections with cool teal shadows and warm neon pops.', {
    light: { contrast: 26, highlights: -24, shadows: 16, blacks: -14 },
    colour: { temperature: -14, vibrance: 16, hsl: { blue: { h: -14, s: 20 }, aqua: { s: 24 }, orange: { s: 22 }, red: { s: 18 } } },
    grading: { shadows: { hue: 194, saturation: 30, luminance: -6 }, highlights: { hue: 36, saturation: 16, luminance: 2 } },
    detail: { clarity: 24, dehaze: 12 },
    effects: { vignetteAmount: -22 },
  }),
  makePreset('urb-urban-chrome', 'Urban Chrome', 'Urban and Street', 'Crisp metallic desaturation with bold specular edge definition.', {
    light: { contrast: 32, highlights: -16, shadows: 8, whites: 14, blacks: -18 },
    colour: { temperature: -8, saturation: -38, vibrance: 12 },
    detail: { clarity: 32, texture: 20, sharpening: 26 },
    effects: { vignetteAmount: -20 },
  }),
  makePreset('urb-concrete-fade', 'Concrete Fade', 'Urban and Street', 'Architectural slate greys softened by subtle matte blacks.', {
    light: { contrast: 14, highlights: -24, shadows: 20, fade: 22 },
    colour: { temperature: -6, saturation: -28 },
    grading: { shadows: { hue: 214, saturation: 14, luminance: 4 } },
    detail: { clarity: 18 },
  }),
  makePreset('urb-night-alley', 'Night Alley', 'Urban and Street', 'Deep low-key street atmosphere with controlled sodium glow.', {
    light: { exposure: -0.15, contrast: 28, highlights: -28, shadows: 22, blacks: -16 },
    colour: { temperature: -10, vibrance: 18, hsl: { yellow: { h: -18, s: 22 }, orange: { s: 24 } } },
    detail: { luminanceDenoise: 24, colourDenoise: 32 },
    effects: { bloom: 20, grainAmount: 18 },
  }),
  makePreset('urb-subway-green', 'Subway Tile', 'Urban and Street', 'Fluorescent cool-green shadows echoing underground transit.', {
    light: { contrast: 24, highlights: -18, shadows: 14, fade: 10 },
    colour: { temperature: -12, tint: -20, saturation: -16 },
    grading: { shadows: { hue: 158, saturation: 26, luminance: -4 } },
    effects: { grainAmount: 22 },
  }),
  makePreset('urb-amber-crosswalk', 'Amber Crosswalk', 'Urban and Street', 'High-contrast golden city light slicing through long shadows.', {
    light: { contrast: 28, highlights: -22, shadows: 6, blacks: -16 },
    colour: { temperature: 20, hsl: { yellow: { s: 24 }, orange: { s: 20 }, blue: { s: -18 } } },
    detail: { clarity: 22 },
    effects: { vignetteAmount: -22 },
  }),
  makePreset('urb-gritty-reportage', 'Gritty Reportage', 'Urban and Street', 'Punchy micro-contrast and raw documentary grain.', {
    light: { contrast: 30, highlights: -20, shadows: 18, blacks: -18 },
    colour: { saturation: -30, vibrance: 14 },
    detail: { clarity: 34, texture: 24, sharpening: 28 },
    effects: { grainAmount: 30, grainSize: 1.4 },
  }),
  makePreset('urb-pastel-block', 'Pastel Block', 'Urban and Street', 'Clean cheerful urban geometry with softened midtone pops.', {
    light: { exposure: 0.2, contrast: 8, highlights: -24, shadows: 24, fade: 12 },
    colour: { vibrance: 18, hsl: { aqua: { s: 14 }, orange: { s: 10 }, red: { s: -6 } } },
  }),
  makePreset('urb-neon-rain', 'Midnight Signage', 'Urban and Street', 'Vivid cyan-pink city lights lifted from ink-dark puddles.', {
    light: { contrast: 30, highlights: -18, shadows: 12, blacks: -20 },
    colour: { temperature: -16, tint: 18, vibrance: 32, hsl: { magenta: { s: 32 }, aqua: { s: 34 }, yellow: { s: -20 } } },
    detail: { clarity: 20, colourDenoise: 24 },
    effects: { bloom: 28 },
  }),
  makePreset('urb-brick-shadow', 'Brick and Shadow', 'Urban and Street', 'Terracotta brick tones intensified against cool overcast stone.', {
    light: { contrast: 20, highlights: -18, shadows: 14 },
    colour: { saturation: -14, hsl: { red: { h: 6, s: 24, l: -8 }, orange: { h: -6, s: 18, l: -6 }, blue: { s: -24 } } },
    detail: { clarity: 22, texture: 16 },
  }),

  // 10. Dark and Moody (10)
  makePreset('dm-shadow-veil', 'Shadow Veil', 'Dark and Moody', 'Low-key atmospheric shadow depth with crisp delicate highlights.', {
    light: { exposure: -0.55, contrast: 24, highlights: -28, shadows: -12, blacks: -20 },
    colour: { temperature: -6, saturation: -22, vibrance: 10 },
    effects: { vignetteAmount: -38, matte: 12 },
  }),
  makePreset('dm-deep-pine', 'Deep Pine', 'Dark and Moody', 'Dark botanical shadows ideal for moody forests and foliage.', {
    light: { exposure: -0.4, contrast: 22, highlights: -32, shadows: -8, blacks: -14, fade: 10 },
    colour: { temperature: -4, tint: -8, saturation: -26, hsl: { green: { h: 16, s: -22, l: -24 }, yellow: { s: -46, l: -18 } } },
    effects: { vignetteAmount: -32 },
  }),
  makePreset('dm-obsidian-matte', 'Obsidian Matte', 'Dark and Moody', 'Lifted charcoal blacks with muted cinematic restraint.', {
    light: { exposure: -0.35, contrast: 18, highlights: -26, shadows: 4, fade: 28 },
    colour: { saturation: -32, vibrance: 8 },
    grading: { shadows: { hue: 222, saturation: 18, luminance: 2 } },
    effects: { matte: 22, vignetteAmount: -30, grainAmount: 16 },
  }),
  makePreset('dm-candlelight', 'Candlelight', 'Dark and Moody', 'Rich darkened edges focusing warm amber glow on center subjects.', {
    light: { exposure: -0.5, contrast: 26, highlights: -16, shadows: -10, blacks: -22 },
    colour: { temperature: 28, tint: 6, saturation: -10 },
    grading: { highlights: { hue: 36, saturation: 30, luminance: 4 }, shadows: { hue: 24, saturation: 18, luminance: -8 } },
    effects: { glow: 14, vignetteAmount: -44 },
  }),
  makePreset('dm-storm-slate', 'Storm Slate', 'Dark and Moody', 'Cold graphite mood for dramatic seas, clouds, and ruins.', {
    light: { exposure: -0.45, contrast: 30, highlights: -34, shadows: -4, blacks: -18 },
    colour: { temperature: -20, saturation: -36 },
    detail: { clarity: 28, dehaze: 22 },
    effects: { vignetteAmount: -34 },
  }),
  makePreset('dm-mahogany-study', 'Mahogany Study', 'Dark and Moody', 'Still-life chiaroscuro warming deep wood and leather hues.', {
    light: { exposure: -0.4, contrast: 22, highlights: -24, shadows: -8, blacks: -16 },
    colour: { temperature: 18, saturation: -18, hsl: { orange: { s: 12, l: -12 }, red: { s: 10, l: -14 }, blue: { s: -40 } } },
    detail: { clarity: 16 },
    effects: { vignetteAmount: -36 },
  }),
  makePreset('dm-rainy-window', 'Rainy Window', 'Dark and Moody', 'Subtle blue-grey gloom evoking quiet rainy afternoons indoors.', {
    light: { exposure: -0.35, contrast: 14, highlights: -28, shadows: 14, fade: 18 },
    colour: { temperature: -18, tint: -4, saturation: -28 },
    grading: { shadows: { hue: 204, saturation: 24, luminance: 0 } },
    effects: { grainAmount: 18, vignetteAmount: -24 },
  }),
  makePreset('dm-espresso-velvet', 'Espresso Velvet', 'Dark and Moody', 'Warm roasted brown darks paired with quiet parchment highlights.', {
    light: { exposure: -0.3, contrast: 20, highlights: -26, shadows: 2, fade: 16 },
    colour: { temperature: 14, saturation: -28 },
    grading: { shadows: { hue: 26, saturation: 22, luminance: -6 }, highlights: { hue: 40, saturation: 14, luminance: 0 } },
    effects: { vignetteAmount: -28 },
  }),
  makePreset('dm-plum-dusk', 'Plum Dusk', 'Dark and Moody', 'Mysterious twilight plum shadows with calm pale skin highlights.', {
    light: { exposure: -0.4, contrast: 22, highlights: -28, shadows: 6, fade: 14 },
    colour: { temperature: -8, tint: 18, saturation: -22 },
    grading: { shadows: { hue: 286, saturation: 24, luminance: -4 } },
    effects: { vignetteAmount: -34 },
  }),
  makePreset('dm-noir-ember', 'Noir Ember', 'Dark and Moody', 'Almost-monochrome dark study retaining warm glowing embers.', {
    light: { exposure: -0.5, contrast: 34, highlights: -20, shadows: -18, blacks: -22 },
    colour: { saturation: -62, hsl: { red: { s: 44 }, orange: { s: 52 } } },
    detail: { clarity: 24 },
    effects: { vignetteAmount: -40, grainAmount: 20 },
  }),
];
