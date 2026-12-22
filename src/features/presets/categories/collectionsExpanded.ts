import type { PresetDefinition } from '../../../engine/core/types';
import { makePreset } from './filmCinema';

/**
 * Expanded original presets powering the 14-Collection Pro Folder System
 * (01 POR .. 14 COR). Zero trademarked film/brand names, zero duplicate signatures.
 */
export const COLLECTIONS_EXPANDED_PRESETS: PresetDefinition[] = [
  // 02 WED — Wedding & Bridal Collection (14)
  makePreset('wed-traditional', 'Traditional Wedding', 'Event and Stage', 'Rich ceremonial reds and warm gold highlights preserving skin balance.', {
    light: { exposure: 0.12, contrast: 16, highlights: -24, shadows: 24 },
    colour: { temperature: 10, tint: 4, vibrance: 16, hsl: { red: { s: 18, l: -4 }, orange: { s: 12, l: 6 }, yellow: { h: -6, s: 14 } } },
    detail: { sharpening: 18, luminanceDenoise: 10 },
  }),
  makePreset('wed-candid', 'Candid Wedding', 'Natural Portrait', 'True-to-moment warmth with forgiving shadow lift for unposed scenes.', {
    light: { exposure: 0.18, contrast: 10, highlights: -28, shadows: 28, fade: 6 },
    colour: { temperature: 8, tint: 3, vibrance: 12, hsl: { orange: { l: 8, s: -4 } } },
    detail: { luminanceDenoise: 12 },
  }),
  makePreset('wed-cinematic', 'Cinematic Wedding', 'Cinematic', 'Filmic soft roll-off with slate shadows and romantic amber highlights.', {
    light: { contrast: 18, highlights: -30, shadows: 20, fade: 12 },
    colour: { temperature: 12, saturation: -10, vibrance: 12 },
    grading: { shadows: { hue: 206, saturation: 20, luminance: -2 }, highlights: { hue: 38, saturation: 20, luminance: 4 } },
    effects: { grainAmount: 10 },
  }),
  makePreset('wed-moody', 'Moody Wedding', 'Dark and Moody', 'Intimate candlelit depth with muted greens and deep velvet shadows.', {
    light: { exposure: -0.22, contrast: 20, highlights: -30, shadows: 14, fade: 14 },
    colour: { temperature: 12, saturation: -20, hsl: { green: { h: 14, s: -38, l: -18 }, yellow: { s: -32 } } },
    effects: { vignetteAmount: -22 },
  }),
  makePreset('wed-bright', 'Bright Wedding', 'Bright and Airy', 'Luminous clean ceremony whites with open shadows and gentle glow.', {
    light: { exposure: 0.42, contrast: -2, highlights: -32, shadows: 38, whites: 10 },
    colour: { temperature: 6, tint: 4, saturation: -8, vibrance: 12 },
  }),
  makePreset('wed-pastel', 'Pastel Wedding', 'Bright and Airy', 'Airy floral pastel grading with delicate blush skin warmth.', {
    light: { exposure: 0.34, contrast: -6, highlights: -34, shadows: 36, fade: 10 },
    colour: { temperature: 6, tint: 8, saturation: -14, vibrance: 14, hsl: { magenta: { s: -10, l: 10 }, green: { h: 18, s: -28, l: 12 } } },
  }),
  makePreset('wed-indian', 'Royal Heritage Wedding', 'Event and Stage', 'Vibrant silk, gold zari, and marigold richness with natural skin tones.', {
    light: { exposure: 0.14, contrast: 20, highlights: -26, shadows: 26, blacks: -6 },
    colour: { temperature: 12, vibrance: 22, hsl: { red: { s: 24, l: -4 }, orange: { h: -3, s: 14, l: 4 }, yellow: { h: -10, s: 20 }, green: { h: 8, s: 10, l: -8 } } },
    detail: { clarity: 10, sharpening: 20 },
  }),
  makePreset('wed-outdoor', 'Outdoor Garden Wedding', 'Golden Hour', 'Balanced sunlit lawns with calm natural greens and airy sky detail.', {
    light: { exposure: 0.16, contrast: 12, highlights: -34, shadows: 30 },
    colour: { temperature: 10, vibrance: 14, hsl: { green: { h: -10, s: -18, l: -4 }, yellow: { h: -12, s: -16 } } },
  }),
  makePreset('wed-reception', 'Reception Lights', 'Event and Stage', 'Controls dance-floor highlights while denoising dim indoor shadows.', {
    light: { exposure: 0.18, contrast: 16, highlights: -38, shadows: 32 },
    colour: { temperature: -8, tint: 5, vibrance: 14 },
    detail: { luminanceDenoise: 24, colourDenoise: 30, sharpening: 18 },
    effects: { bloom: 12 },
  }),
  makePreset('wed-bridal', 'Bridal Portrait', 'Natural Portrait', 'Flattering luminous highlights for ivory lace, jewelry, and delicate skin.', {
    light: { exposure: 0.24, contrast: 6, highlights: -38, shadows: 30 },
    colour: { temperature: 5, tint: 5, saturation: -10, vibrance: 10, hsl: { orange: { s: -8, l: 10 } } },
    detail: { texture: -10, sharpening: 16 },
    effects: { glow: 6 },
  }),
  makePreset('wed-haldi', 'Haldi Marigold Glow', 'Golden Hour', 'Joyful turmeric yellows and warm sunlit skin without harsh orange clipping.', {
    light: { exposure: 0.22, contrast: 12, highlights: -30, shadows: 28 },
    colour: { temperature: 14, vibrance: 18, hsl: { yellow: { h: -4, s: 22, l: 8 }, orange: { h: 4, s: 6, l: 6 } } },
    effects: { glow: 10 },
  }),
  makePreset('wed-mehendi', 'Mehendi Emerald', 'Nature and Landscape', 'Rich botanical greens and crisp henna warmth for daytime garden celebrations.', {
    light: { exposure: 0.15, contrast: 16, highlights: -24, shadows: 26 },
    colour: { temperature: 8, tint: -6, vibrance: 20, hsl: { green: { h: 12, s: 18, l: -6 }, yellow: { h: -8, s: 10 } } },
    detail: { clarity: 10, texture: 12 },
  }),
  makePreset('wed-sangeet', 'Sangeet Celebration', 'Event and Stage', 'Punchy jewel-tone energy balancing stage spotlights and shimmering outfits.', {
    light: { exposure: 0.12, contrast: 24, highlights: -36, shadows: 26, blacks: -10 },
    colour: { vibrance: 24, hsl: { magenta: { s: 18 }, purple: { s: 14 }, yellow: { s: 12 } } },
    detail: { luminanceDenoise: 20, colourDenoise: 26, sharpening: 20 },
  }),
  makePreset('wed-destination', 'Destination Sunset', 'Travel Photography', 'Warm coastal dusk elegance for beachside and courtyard weddings.', {
    light: { exposure: 0.16, contrast: 14, highlights: -32, shadows: 24, fade: 8 },
    colour: { temperature: 18, tint: 8, vibrance: 16, hsl: { blue: { h: -16, s: 12 }, aqua: { s: 16 } } },
    grading: { highlights: { hue: 34, saturation: 18, luminance: 4 } },
  }),

  // 01 POR — Portrait, Family, Newborn & Maternity (10)
  makePreset('por2-newborn', 'Newborn Soft', 'Natural Portrait', 'Ultra-gentle creamy tones reducing blotchy redness on delicate skin.', {
    light: { exposure: 0.28, contrast: -6, highlights: -26, shadows: 34, fade: 8 },
    colour: { temperature: 8, tint: 4, saturation: -14, hsl: { red: { h: 8, s: -22, l: 10 }, orange: { l: 8, s: -10 } } },
    detail: { texture: -18, luminanceDenoise: 12 },
  }),
  makePreset('por2-family', 'Family Warmth', 'Natural Portrait', 'Natural welcoming tones ideal for outdoor group portraits and albums.', {
    light: { exposure: 0.18, contrast: 10, highlights: -24, shadows: 26 },
    colour: { temperature: 10, vibrance: 14, hsl: { green: { s: -14, l: -4 } } },
    detail: { sharpening: 16 },
  }),
  makePreset('por2-maternity', 'Maternity Glow', 'Natural Portrait', 'Soft golden backlight lift celebrating serene maternity silhouettes.', {
    light: { exposure: 0.22, contrast: 4, highlights: -30, shadows: 30, fade: 6 },
    colour: { temperature: 16, tint: 6, vibrance: 12 },
    effects: { glow: 12, softFocus: 8 },
  }),
  makePreset('por2-natural-skin', 'Natural Skin True', 'Natural Portrait', 'Minimal neutral refinement protecting authentic undertones.', {
    light: { contrast: 8, highlights: -18, shadows: 18 },
    colour: { temperature: 2, vibrance: 8, hsl: { orange: { s: -4, l: 4 }, red: { h: 3, s: -6 } } },
  }),
  makePreset('por2-warm-skin', 'Warm Skin Balance', 'Natural Portrait', 'Subtle sunlit warmth enhancing midtone portraits without orange cast.', {
    light: { exposure: 0.12, contrast: 10, highlights: -20, shadows: 20 },
    colour: { temperature: 12, tint: 3, vibrance: 10, hsl: { orange: { s: 4, l: 6 } } },
  }),
  makePreset('por2-neutral-skin', 'Neutral Skin Studio', 'Natural Portrait', 'Balanced commercial headshot rendering with accurate neutral whites.', {
    light: { exposure: 0.1, contrast: 12, highlights: -16, shadows: 16, blacks: -4 },
    colour: { temperature: -2, saturation: -4, vibrance: 6 },
    detail: { sharpening: 20, sharpeningRadius: 0.75 },
  }),
  makePreset('por2-outdoor', 'Outdoor Portrait', 'Natural Portrait', 'Tames bright canopy highlights while keeping eyes bright and crisp.', {
    light: { contrast: 12, highlights: -34, shadows: 28 },
    colour: { temperature: 6, vibrance: 14, hsl: { green: { h: 10, s: -18, l: -6 } } },
    detail: { clarity: 6, sharpening: 18 },
  }),
  makePreset('por2-fine-art', 'Fine Art Portrait', 'Dark and Moody', 'Painterly chiaroscuro tone ideal for dramatic studio drapery.', {
    light: { exposure: -0.25, contrast: 18, highlights: -26, shadows: 8, fade: 18 },
    colour: { temperature: 6, saturation: -26 },
    grading: { shadows: { hue: 210, saturation: 18, luminance: -4 }, highlights: { hue: 36, saturation: 14, luminance: 2 } },
    effects: { vignetteAmount: -32, grainAmount: 14 },
  }),
  makePreset('por2-environmental', 'Environmental Portrait', 'Travel Photography', 'Balanced subject separation keeping context location textures vivid.', {
    light: { contrast: 18, highlights: -22, shadows: 22 },
    colour: { temperature: 4, saturation: -8, vibrance: 16 },
    detail: { clarity: 16, texture: 12 },
  }),
  makePreset('por2-beauty', 'Beauty Clean', 'Product Photography', 'High-clarity studio skin polish retaining authentic texture detail.', {
    light: { exposure: 0.2, contrast: 10, highlights: -20, shadows: 24 },
    colour: { temperature: 2, tint: 4, vibrance: 10, hsl: { red: { s: -8 }, yellow: { s: -16 } } },
    detail: { luminanceDenoise: 8, sharpening: 22 },
  }),

  // 05 EDT & 06 FSH — Editorial, Aesthetic & Fashion (14)
  makePreset('fsh-high-fashion', 'High Fashion Crisp', 'Bright and Airy', 'Sculptural contrast with restrained luxury saturation.', {
    light: { contrast: 28, highlights: -14, shadows: 8, whites: 12, blacks: -16 },
    colour: { temperature: -4, saturation: -22, vibrance: 12 },
    detail: { clarity: 18, sharpening: 26 },
  }),
  makePreset('fsh-runway', 'Runway Spotlight', 'Event and Stage', 'Recovers harsh catwalk overhead highlights while sharpening garment weaves.', {
    light: { contrast: 26, highlights: -44, shadows: 18, blacks: -14 },
    colour: { temperature: -6, saturation: -8, vibrance: 14 },
    detail: { texture: 18, sharpening: 28, luminanceDenoise: 14 },
  }),
  makePreset('fsh-street', 'Street Fashion', 'Urban and Street', 'Bold desaturated urban palette letting statement outfits stand out.', {
    light: { contrast: 24, highlights: -20, shadows: 16, fade: 8 },
    colour: { temperature: -4, saturation: -18, vibrance: 18 },
    detail: { clarity: 20, texture: 14 },
  }),
  makePreset('fsh-avant-garde', 'Avant-Garde Split', 'Cinematic', 'Conceptual emerald-plum split with dramatic shadow geometry.', {
    light: { contrast: 32, highlights: -22, shadows: -6, blacks: -20 },
    colour: { saturation: -24 },
    grading: { shadows: { hue: 288, saturation: 28, luminance: -6 }, highlights: { hue: 160, saturation: 20, luminance: 4 } },
    effects: { grainAmount: 18 },
  }),
  makePreset('fsh-mono', 'Monochrome Fashion', 'Black and White', 'Crisp studio lookbook black-and-white with sharp edge contrast.', {
    light: { contrast: 34, highlights: -8, shadows: 6, whites: 16, blacks: -20 },
    detail: { clarity: 22, sharpening: 26 },
    effects: { monochrome: 100 },
  }),
  makePreset('edt-magazine', 'Magazine Editorial', 'Bright and Airy', 'Polished neutral editorial grade designed for multi-page spreads.', {
    light: { exposure: 0.14, contrast: 14, highlights: -24, shadows: 20, fade: 8 },
    colour: { saturation: -14, vibrance: 10 },
    detail: { clarity: 10, sharpening: 20 },
  }),
  makePreset('edt-minimalist', 'Minimalist Calm', 'Bright and Airy', 'Muted neutral tones stripping distracting color noise.', {
    light: { exposure: 0.24, contrast: 4, highlights: -22, shadows: 26, fade: 10 },
    colour: { saturation: -30, vibrance: 8 },
  }),
  makePreset('edt-luxury', 'Luxury Editorial', 'Dark and Moody', 'Deep warm taupe shadows and restrained champagne highlights.', {
    light: { exposure: -0.1, contrast: 20, highlights: -26, shadows: 14, fade: 10 },
    colour: { temperature: 10, saturation: -24 },
    grading: { shadows: { hue: 30, saturation: 12, luminance: -4 }, highlights: { hue: 46, saturation: 14, luminance: 2 } },
    effects: { vignetteAmount: -18 },
  }),
  makePreset('edt-dark-academia', 'Dark Academia', 'Dark and Moody', 'Moody parchment, walnut, and deep forest study aesthetic.', {
    light: { exposure: -0.35, contrast: 20, highlights: -28, shadows: 8, fade: 20 },
    colour: { temperature: 14, saturation: -34, hsl: { green: { h: 20, s: -42, l: -22 }, orange: { s: -8, l: -10 } } },
    effects: { grainAmount: 22, vignetteAmount: -32 },
  }),
  makePreset('edt-light-academia', 'Light Academia', 'Vintage and Retro', 'Warm library parchment softness with faded espresso shadows.', {
    light: { exposure: 0.22, contrast: 2, highlights: -26, shadows: 28, fade: 22 },
    colour: { temperature: 18, saturation: -26 },
    grading: { highlights: { hue: 44, saturation: 16, luminance: 4 } },
    effects: { grainAmount: 12 },
  }),
  makePreset('edt-boho', 'Boho Earth', 'Vintage and Retro', 'Terracotta, sand, and olive earth tones for warm sunlit shoots.', {
    light: { contrast: 12, highlights: -22, shadows: 20, fade: 12 },
    colour: { temperature: 20, saturation: -14, hsl: { green: { h: -22, s: -38, l: -8 }, yellow: { h: -18, s: -10 }, orange: { h: -6, s: 18 } } },
    effects: { grainAmount: 14 },
  }),
  makePreset('edt-rustic', 'Rustic Timber', 'Vintage and Retro', 'Warm weathered wood tones with tactile grain and deep midtones.', {
    light: { contrast: 18, highlights: -24, shadows: 18, fade: 10 },
    colour: { temperature: 16, saturation: -20, hsl: { orange: { s: 10, l: -8 } } },
    detail: { clarity: 20, texture: 18 },
    effects: { grainAmount: 20, vignetteAmount: -20 },
  }),
  makePreset('edt-scandi', 'Scandinavian Air', 'Architecture and Interior', 'Bright cool whites, soft greys, and muted sage natural light.', {
    light: { exposure: 0.36, contrast: 2, highlights: -28, shadows: 34, fade: 8 },
    colour: { temperature: -6, saturation: -26, hsl: { yellow: { s: -46 }, green: { s: -28 } } },
  }),
  makePreset('edt-romantic', 'Soft & Romantic', 'Bright and Airy', 'Delicate blush highlights with low-contrast dreamlike warmth.', {
    light: { exposure: 0.24, contrast: -6, highlights: -30, shadows: 32, fade: 14 },
    colour: { temperature: 10, tint: 10, saturation: -12, vibrance: 10 },
    effects: { glow: 14, softFocus: 10 },
  }),

  // 04 FLM — Original Analog Film-Inspired Emulations (14 — ZERO trademarked brand names!)
  makePreset('flm2-daylight-160', 'Daylight Portrait 160', 'Film Emulation', 'Fine-grain daylight negative look with gentle pastel skin roll-off.', {
    light: { exposure: 0.14, contrast: 6, highlights: -28, shadows: 26, fade: 8 },
    colour: { temperature: 8, tint: 4, saturation: -10, vibrance: 12, hsl: { green: { h: 12, s: -18, l: 4 } } },
    effects: { grainAmount: 8, grainSize: 0.85 },
  }),
  makePreset('flm2-warm-400', 'Warm Negative 400', 'Film Emulation', 'Classic balanced 400-speed portrait warmth with creamy highlights.', {
    light: { exposure: 0.12, contrast: 12, highlights: -26, shadows: 24, fade: 10 },
    colour: { temperature: 14, tint: 6, saturation: -6, vibrance: 14, hsl: { orange: { s: 6, l: 6 }, yellow: { h: -6, s: -8 } } },
    effects: { grainAmount: 14, grainSize: 1.05 },
  }),
  makePreset('flm2-evening-800', 'Evening Negative 800', 'Film Emulation', 'Rich latitude high-speed color film look tailored for dusk and indoors.', {
    light: { contrast: 16, highlights: -24, shadows: 22, fade: 12 },
    colour: { temperature: 10, tint: 8, vibrance: 16 },
    grading: { shadows: { hue: 220, saturation: 14, luminance: 2 }, highlights: { hue: 36, saturation: 18, luminance: 4 } },
    effects: { grainAmount: 22, grainSize: 1.25 },
  }),
  makePreset('flm2-amber-200', 'Amber Roll 200', 'Film Emulation', 'Sunny golden consumer-roll hues with lively warm midtones.', {
    light: { contrast: 18, highlights: -18, shadows: 16, fade: 6 },
    colour: { temperature: 22, tint: 2, saturation: 8, hsl: { yellow: { h: -8, s: 18 }, orange: { s: 14 } } },
    effects: { grainAmount: 18, grainSize: 1.2 },
  }),
  makePreset('flm2-vivid-100', 'Vivid Color 100', 'Film Emulation', 'High-saturation fine-grain negative look for landscapes and travel.', {
    light: { contrast: 24, highlights: -18, shadows: 12, blacks: -12 },
    colour: { temperature: 6, saturation: 18, vibrance: 22, hsl: { red: { s: 18 }, blue: { s: 18, l: -6 } } },
    detail: { sharpening: 18 },
    effects: { grainAmount: 6, grainSize: 0.75 },
  }),
  makePreset('flm2-pastel-green-400', 'Pastel Green 400', 'Film Emulation', 'Airy bright emulsion favoring cool-mint greens and soft shadows.', {
    light: { exposure: 0.24, contrast: 2, highlights: -30, shadows: 34, fade: 12 },
    colour: { temperature: -4, tint: -8, saturation: -12, hsl: { green: { h: 20, s: -16, l: 10 }, aqua: { s: 14 } } },
    effects: { grainAmount: 12, grainSize: 1.0 },
  }),
  makePreset('flm2-doc-chrome', 'Muted Documentary Chrome', 'Film Emulation', 'Restrained editorial color with hard deep shadows and muted skies.', {
    light: { contrast: 24, highlights: -24, shadows: -4, blacks: -10, fade: 10 },
    colour: { saturation: -26, vibrance: 10, hsl: { blue: { h: -18, s: -14, l: -8 }, red: { s: 10 } } },
    effects: { grainAmount: 14, grainSize: 1.0 },
  }),
  makePreset('flm2-classic-neg', 'Nostalgic Classic Negative', 'Film Emulation', 'Retro street-negative curve pushing reds warm and shadows jade.', {
    light: { contrast: 26, highlights: -20, shadows: 14, fade: 14 },
    colour: { temperature: 6, saturation: -12, hsl: { red: { h: 8, s: 20 }, green: { h: 16, s: -18, l: -12 } } },
    grading: { shadows: { hue: 162, saturation: 20, luminance: -2 }, highlights: { hue: 36, saturation: 18, luminance: 2 } },
    effects: { grainAmount: 20, grainSize: 1.2 },
  }),
  makePreset('flm2-halation-800', 'Tungsten Halation 800', 'Film Emulation', 'Cool night-balanced emulsion with glowing warm highlight bloom.', {
    light: { contrast: 22, highlights: -24, shadows: 18, fade: 10 },
    colour: { temperature: -30, tint: -4, vibrance: 20, hsl: { aqua: { s: 22 }, red: { s: 20 } } },
    effects: { bloom: 32, glow: 14, grainAmount: 26, grainSize: 1.35 },
  }),
  makePreset('flm2-street-silver-400', 'Street Silver 400', 'Black and White', 'Classic pushed 400-ISO monochrome with expressive crisp grain.', {
    light: { contrast: 32, highlights: -16, shadows: 14, blacks: -16 },
    detail: { clarity: 22, texture: 18 },
    effects: { monochrome: 100, grainAmount: 30, grainSize: 1.3 },
  }),
  makePreset('flm2-fine-silver-100', 'Fine Silver 100', 'Black and White', 'Ultra-smooth tonal monochrome preserving delicate shadow texture.', {
    light: { contrast: 18, highlights: -22, shadows: 20 },
    detail: { sharpening: 20 },
    effects: { monochrome: 100, grainAmount: 8, grainSize: 0.75 },
  }),
  makePreset('flm2-sunny-200', 'Sunny Consumer 200', 'Film Emulation', 'Lively retro daylight print look with crisp warm highlights.', {
    light: { contrast: 20, highlights: -14, shadows: 14, fade: 8 },
    colour: { temperature: 16, saturation: 10, hsl: { red: { s: 20 }, green: { s: 12 }, yellow: { s: 10 } } },
    effects: { grainAmount: 16 },
  }),
  makePreset('flm2-disposable-flash', 'Disposable Flash', 'Vintage and Retro', 'Direct point-and-shoot flash look with cool faded blacks and punch.', {
    light: { exposure: 0.1, contrast: 26, highlights: 6, shadows: 10, fade: 20 },
    colour: { temperature: -6, tint: -10, saturation: -8 },
    grading: { shadows: { hue: 140, saturation: 22, luminance: 4 } },
    effects: { grainAmount: 32, grainSize: 1.5, vignetteAmount: -26 },
  }),
  makePreset('flm2-medium-format', 'Medium Format Creamy', 'Film Emulation', 'Expansive tonal latitude with silky shadow-to-highlight transitions.', {
    light: { exposure: 0.12, contrast: 8, highlights: -32, shadows: 28, dynamicRange: 22 },
    colour: { temperature: 6, vibrance: 10 },
    effects: { grainAmount: 6, grainSize: 0.7 },
  }),

  // 09 LND — Nature & Outdoor Expanded (14)
  makePreset('lnd2-greenery', 'Lush Greenery', 'Nature and Landscape', 'Fresh deep emerald foliage balancing overcast leaf sheen.', {
    light: { contrast: 16, highlights: -24, shadows: 20 },
    colour: { tint: -8, vibrance: 20, hsl: { green: { h: 6, s: 22, l: -6 } } },
    detail: { clarity: 12, dehaze: 10 },
  }),
  makePreset('lnd2-forest', 'Deep Woodland', 'Nature and Landscape', 'Earthy shadowed cedar and moss depth for dense forest hikes.', {
    light: { exposure: -0.15, contrast: 20, highlights: -28, shadows: 16, blacks: -10 },
    colour: { temperature: 2, saturation: -14, hsl: { green: { h: 16, s: -10, l: -18 }, yellow: { s: -32 } } },
    detail: { clarity: 16 },
    effects: { vignetteAmount: -22 },
  }),
  makePreset('lnd2-mountain', 'Mountain Peak', 'Nature and Landscape', 'Cuts alpine atmospheric haze for razor-sharp ridge separation.', {
    light: { contrast: 24, highlights: -30, shadows: 22 },
    colour: { temperature: -6, vibrance: 18, hsl: { blue: { s: 18, l: -8 } } },
    detail: { dehaze: 28, clarity: 24, sharpening: 24 },
  }),
  makePreset('lnd2-beach', 'Sunlit Beach', 'Nature and Landscape', 'Soft sandy warmth contrasted against bright tropical surf.', {
    light: { exposure: 0.2, contrast: 12, highlights: -26, shadows: 24 },
    colour: { temperature: 10, vibrance: 20, hsl: { aqua: { s: 24, l: 8 }, yellow: { s: -10 } } },
  }),
  makePreset('lnd2-ocean', 'Deep Seascape', 'Nature and Landscape', 'Moody oceanic cobalt depth with crisp whitewave highlights.', {
    light: { contrast: 26, highlights: -22, shadows: 12, whites: 10, blacks: -14 },
    colour: { temperature: -12, vibrance: 16, hsl: { blue: { h: -10, s: 26, l: -10 }, aqua: { s: 20 } } },
    detail: { clarity: 20, dehaze: 16 },
  }),
  makePreset('lnd2-sunrise', 'Sunrise Mist', 'Golden Hour', 'Soft pastel morning pink-gold awakening across foggy hills.', {
    light: { exposure: 0.16, contrast: 8, highlights: -28, shadows: 28, fade: 8 },
    colour: { temperature: 14, tint: 12, vibrance: 16 },
    detail: { dehaze: -10 },
    effects: { glow: 12 },
  }),
  makePreset('lnd2-blue-hour', 'Blue Hour Calm', 'Golden Hour', 'Cool twilight sapphire skies balancing gentle distant city warmth.', {
    light: { contrast: 18, highlights: -28, shadows: 24 },
    colour: { temperature: -26, tint: 6, vibrance: 18 },
    grading: { shadows: { hue: 224, saturation: 28, luminance: -2 }, highlights: { hue: 34, saturation: 18, luminance: 4 } },
    detail: { luminanceDenoise: 14 },
  }),
  makePreset('lnd2-tropical', 'Tropical Paradise', 'Nature and Landscape', 'Rich vibrant palms and glowing turquoise lagoons.', {
    light: { contrast: 18, highlights: -20, shadows: 20 },
    colour: { temperature: 8, vibrance: 28, hsl: { green: { h: 14, s: 20, l: -8 }, aqua: { s: 32 } } },
    detail: { dehaze: 12 },
  }),
  makePreset('lnd2-desert', 'Arid Desert', 'Nature and Landscape', 'Warm ochre sand texture with bold late-sun shadow contrast.', {
    light: { contrast: 22, highlights: -24, shadows: 14 },
    colour: { temperature: 26, saturation: -4, hsl: { yellow: { h: -16, s: 18 }, orange: { s: 22 } } },
    detail: { clarity: 20, texture: 18 },
  }),
  makePreset('lnd2-autumn', 'Autumn Leaves', 'Nature and Landscape', 'Elevates amber, rust, and gold foliage while taming leftover greens.', {
    light: { contrast: 20, highlights: -22, shadows: 18 },
    colour: { temperature: 14, vibrance: 20, hsl: { yellow: { h: -26, s: 24 }, orange: { h: -6, s: 24 }, green: { h: -22, s: -36 } } },
  }),
  makePreset('lnd2-snow', 'Winter Snow Clean', 'Nature and Landscape', 'Neutral bright snow whites eliminating heavy blue shade casts.', {
    light: { exposure: 0.45, contrast: 14, highlights: -20, shadows: 28, whites: 18 },
    colour: { temperature: 4, saturation: -14, hsl: { blue: { s: -18, l: 8 } } },
    detail: { clarity: 12 },
  }),
  makePreset('lnd2-sky', 'Sky Enhancement', 'Nature and Landscape', 'Deepens pale blue skies and carves out fluffy white cloud volume.', {
    light: { contrast: 16, highlights: -42, shadows: 18 },
    colour: { hsl: { blue: { s: 28, l: -18 }, aqua: { s: 14, l: -8 } } },
    detail: { dehaze: 22, clarity: 16 },
  }),
  makePreset('lnd2-atmospheric', 'Atmospheric Valley', 'Nature and Landscape', 'Soft layered haze enhancing far mountain ridges and quiet depth.', {
    light: { contrast: 10, highlights: -26, shadows: 24, fade: 14 },
    colour: { temperature: -8, saturation: -20 },
    detail: { dehaze: -22, clarity: 12 },
  }),
  makePreset('lnd2-wildlife', 'Wildlife Crisp', 'Nature and Landscape', 'Sharp feather/fur detail paired with calm muted background greens.', {
    light: { contrast: 18, highlights: -20, shadows: 22 },
    colour: { vibrance: 16, hsl: { green: { s: -18, l: -8 } } },
    detail: { texture: 20, sharpening: 32, sharpeningRadius: 0.8 },
  }),

  // 13 LGT — Lighting & Exposure Collection (12)
  makePreset('lgt-natural', 'Natural Light Balance', 'Bright and Airy', 'Soft unobtrusive tonal polish honoring ambient natural lighting.', {
    light: { exposure: 0.12, contrast: 8, highlights: -16, shadows: 18 },
    colour: { vibrance: 8 },
  }),
  makePreset('lgt-backlight', 'Backlight Rescue', 'HDR-Inspired', 'Recovers subjects silhouetted against bright windows or sunset skies.', {
    light: { exposure: 0.22, contrast: 8, highlights: -58, shadows: 64, dynamicRange: 38 },
    colour: { vibrance: 12 },
  }),
  makePreset('lgt-direct-sun', 'Direct Sun Tamer', 'Natural Portrait', 'Softens harsh midday shadows and pulls back clipped sunlit highlights.', {
    light: { contrast: -12, highlights: -62, shadows: 48, whites: -14 },
    colour: { temperature: 4, vibrance: 10 },
  }),
  makePreset('lgt-soft-light', 'Soft Diffused', 'Bright and Airy', 'Low-contrast luminous wrap ideal for cloudy days and shaded porches.', {
    light: { exposure: 0.2, contrast: -6, highlights: -20, shadows: 28, midtones: 8 },
    colour: { vibrance: 10 },
  }),
  makePreset('lgt-hard-light', 'Hard Light Sculpt', 'Urban and Street', 'Accentuates bold sunlit geometry and crisp graphic shadow edges.', {
    light: { contrast: 32, highlights: 6, shadows: -20, blacks: -18 },
    detail: { clarity: 22 },
  }),
  makePreset('lgt-studio-flash', 'Studio Flash Clean', 'Product Photography', 'Snappy controlled strobe contrast with true neutral skin and whites.', {
    light: { contrast: 18, highlights: -22, shadows: 16, whites: 12, blacks: -8 },
    colour: { temperature: -2, saturation: -4, vibrance: 8 },
    detail: { sharpening: 24 },
  }),
  makePreset('lgt-low-light', 'Low Light Lift', 'Event and Stage', 'Brightens dim handheld frames while suppressing colour speckle noise.', {
    light: { exposure: 0.85, contrast: 12, highlights: -20, shadows: 44, gamma: 1.15 },
    detail: { luminanceDenoise: 32, colourDenoise: 42, sharpening: 14 },
  }),
  makePreset('lgt-high-key', 'High Key Pure', 'Bright and Airy', 'Airy bright white exposure pushing shadows open with crisp highlights.', {
    light: { exposure: 0.95, contrast: 10, highlights: 8, shadows: 46, whites: 24 },
    colour: { saturation: -12 },
  }),
  makePreset('lgt-low-key', 'Low Key Deep', 'Dark and Moody', 'Sculpted dark frame keeping spotlight subjects crisp and dramatic.', {
    light: { exposure: -0.9, contrast: 28, highlights: 4, shadows: -34, blacks: -26 },
    effects: { vignetteAmount: -36 },
  }),
  makePreset('lgt-overcast', 'Overcast Lift', 'Travel Photography', 'Adds gentle warmth and contrast to flat grey overcast days.', {
    light: { exposure: 0.16, contrast: 22, highlights: -24, shadows: 18, whites: 12 },
    colour: { temperature: 12, vibrance: 18 },
    detail: { dehaze: 12, clarity: 12 },
  }),
  makePreset('lgt-indoor-tungsten', 'Indoor Warm Fix', 'Architecture and Interior', 'Neutralizes strong orange indoor bulb casts for natural whites.', {
    light: { exposure: 0.25, contrast: 10, highlights: -24, shadows: 26 },
    colour: { temperature: -32, tint: 6, vibrance: 8 },
    detail: { colourDenoise: 20 },
  }),
  makePreset('lgt-night-exposure', 'Night Street Balance', 'Urban and Street', 'Balances dark sky noise with crisp luminous street lamps.', {
    light: { exposure: 0.35, contrast: 22, highlights: -52, shadows: 38, dynamicRange: 30 },
    colour: { temperature: -12, vibrance: 16 },
    detail: { luminanceDenoise: 30, colourDenoise: 38, sharpening: 18 },
  }),

  // 14 COR — Professional Corrections (12)
  makePreset('cor-skin-fix', 'Skin Tone Correction', 'Natural Portrait', 'Reduces harsh magenta/red hotspots for even natural skin.', {
    colour: { hsl: { red: { h: 8, s: -16, l: 4 }, orange: { s: -8, l: 6 } } },
  }),
  makePreset('cor-wb-clean', 'White Balance Reset+', 'Product Photography', 'Mild neutral cooling and tint balance for slightly warm indoor shots.', {
    colour: { temperature: -12, tint: -2, vibrance: 4 },
  }),
  makePreset('cor-exp-rescue', 'Exposure Recovery', 'HDR-Inspired', 'Gentle +0.65 EV lift with protective highlight shoulder roll-off.', {
    light: { exposure: 0.65, highlights: -36, shadows: 26, dynamicRange: 20 },
  }),
  makePreset('cor-hi-recovery', 'Highlight Recovery', 'HDR-Inspired', 'Pulls back hot skies and bright reflective surfaces without greying.', {
    light: { highlights: -82, whites: -24, dynamicRange: 24 },
  }),
  makePreset('cor-sh-recovery', 'Shadow Recovery', 'HDR-Inspired', 'Opens blocked dark areas cleanly with light chroma denoise.', {
    light: { shadows: 78, blacks: 18, dynamicRange: 20 },
    detail: { colourDenoise: 14 },
  }),
  makePreset('cor-consistency', 'Colour Consistency', 'Product Photography', 'Gentle uniform contrast & vibrance anchor for matching sets.', {
    light: { contrast: 8, highlights: -16, shadows: 16, whites: 4, blacks: -4 },
    colour: { saturation: -4, vibrance: 8 },
  }),
  makePreset('cor-hsl-refine', 'HSL Clean Refinement', 'Nature and Landscape', 'Tames neon greens and overly heavy blues across natural scenes.', {
    colour: { hsl: { green: { s: -16, l: -4 }, yellow: { s: -12 }, blue: { s: -10 } } },
  }),
  makePreset('cor-contrast-refine', 'Contrast Refinement', 'Product Photography', 'Balanced S-curve midtone snap preserving black and white detail.', {
    curves: { master: [{ x: 0, y: 0 }, { x: 0.25, y: 0.2 }, { x: 0.75, y: 0.8 }, { x: 1, y: 1 }] },
  }),
  makePreset('cor-detail-lift', 'Detail Enhancement', 'Architecture and Interior', 'Focused micro-contrast, clarity, and radius-0.9 sharpening.', {
    detail: { clarity: 18, texture: 20, sharpening: 34, sharpeningRadius: 0.9 },
  }),
  makePreset('cor-noise-clean', 'High-ISO Noise Clean', 'Event and Stage', 'Strong YCbCr luminance and colour denoising with gentle recovery sharpen.', {
    detail: { luminanceDenoise: 54, colourDenoise: 68, sharpening: 14, sharpeningRadius: 1.0 },
  }),
  makePreset('cor-lens-clean', 'Lens Vignette Fix', 'Architecture and Interior', 'Lifts dark corner falloff and reduces mild lateral fringing.', {
    lens: { vignetteCorrection: 48, chromaticAberration: 16 },
  }),
  makePreset('cor-dehaze-clean', 'Clarity & Dehaze Fix', 'Nature and Landscape', 'Removes light lens glare and misty veil cleanly.', {
    detail: { dehaze: 24, clarity: 14, sharpening: 16 },
  }),

  // 12 FX — Creative Effects Collection (12)
  makePreset('fx2-soft-glow', 'Soft Glow Veil', 'Bright and Airy', 'Luminous highlight mist with gentle airy lift.', {
    light: { exposure: 0.14, contrast: -4, highlights: -16, shadows: 18 },
    effects: { glow: 28, softFocus: 12 },
  }),
  makePreset('fx2-halation', 'Warm Halation', 'Cinematic', 'Strong warm bloom around specular light sources.', {
    light: { contrast: 18, highlights: -14, fade: 8 },
    colour: { temperature: 10 },
    effects: { bloom: 42, glow: 16, grainAmount: 16 },
  }),
  makePreset('fx2-haze', 'Atmospheric Haze', 'Vintage and Retro', 'Veiled diffused contrast evoking golden dust in air.', {
    light: { contrast: -10, shadows: 20, fade: 22 },
    detail: { dehaze: -28 },
    effects: { glow: 14 },
  }),
  makePreset('fx2-light-leak', 'Warm Edge Leak', 'Vintage and Retro', 'Subtle sunlit amber edge lift and vintage softness.', {
    light: { contrast: 10, fade: 18 },
    colour: { temperature: 20, tint: 8 },
    effects: { vignetteAmount: 36, vignetteMidpoint: 68, vignetteFeather: 82, grainAmount: 20 },
  }),
  makePreset('fx2-faded-hi', 'Faded Highlights', 'Vintage and Retro', 'Pulled-down paper whites paired with soft lifted shadows.', {
    curves: { master: [{ x: 0, y: 0.06 }, { x: 0.3, y: 0.28 }, { x: 0.72, y: 0.72 }, { x: 1, y: 0.88 }] },
    colour: { saturation: -14 },
  }),
  makePreset('fx2-split-amber', 'Split Amber & Slate', 'Cinematic', 'Classic dual-tone contrast separating warm glow from cool shadows.', {
    light: { contrast: 22 },
    grading: { shadows: { hue: 215, saturation: 32, luminance: -4 }, highlights: { hue: 40, saturation: 32, luminance: 4 } },
  }),
  makePreset('fx2-high-contrast', 'Bold High Contrast', 'Urban and Street', 'Aggressive black-and-white-point punch for dramatic scenes.', {
    light: { contrast: 52, whites: 18, blacks: -24 },
    detail: { clarity: 22 },
  }),
  makePreset('fx2-low-contrast', 'Gentle Low Contrast', 'Bright and Airy', 'Flattened milky contrast for quiet dreamy edits.', {
    light: { contrast: -36, highlights: -24, shadows: 30, fade: 16 },
    colour: { saturation: -12 },
  }),
  makePreset('fx2-grain-35', 'Fine Grain 35', 'Film Emulation', 'Subtle organic deterministic grain with mild filmic contrast.', {
    light: { contrast: 14, fade: 8 },
    effects: { grainAmount: 28, grainSize: 1.0 },
  }),
  makePreset('fx2-grain-16', 'Heavy Grain 16', 'Vintage and Retro', 'Coarse expressive retro cinema grain texture.', {
    light: { contrast: 20, fade: 14 },
    colour: { saturation: -16 },
    effects: { grainAmount: 48, grainSize: 1.9 },
  }),
  makePreset('fx2-matte-pastel', 'Pastel Matte', 'Social Media and Lifestyle', 'Chalky lifted shadows paired with soft low saturation.', {
    light: { contrast: -6, fade: 30 },
    colour: { saturation: -24, vibrance: 14 },
    effects: { matte: 34 },
  }),
  makePreset('fx2-dream-focus', 'Soft Dream Focus', 'Bright and Airy', 'Ethereal diffused focus softening fine edges gently.', {
    light: { exposure: 0.14, contrast: -8 },
    effects: { softFocus: 36, glow: 22 },
  }),

  // 07 LFS & 08 TRV — Lifestyle, Social & Travel (14 — ZERO trademarked brand names!)
  makePreset('trv2-doc', 'Travel Documentary', 'Travel Photography', 'Authentic grounded contrast honoring real-world local colours.', {
    light: { contrast: 16, highlights: -22, shadows: 22 },
    colour: { saturation: -8, vibrance: 14 },
    detail: { clarity: 14, sharpening: 18 },
    effects: { grainAmount: 8 },
  }),
  makePreset('trv2-adventure', 'Adventure Trail', 'Travel Photography', 'Bold mountain-and-road palette with rich teal shadows and punch.', {
    light: { contrast: 24, highlights: -28, shadows: 24 },
    colour: { temperature: 4, vibrance: 20, hsl: { orange: { s: 18 }, blue: { h: -12, s: 18 } } },
    detail: { clarity: 22, dehaze: 16 },
  }),
  makePreset('trv2-coastal', 'Coastal Calm', 'Travel Photography', 'Soft sea-salt airiness with pale blue skies and neutral sand.', {
    light: { exposure: 0.18, contrast: 8, highlights: -24, shadows: 24, fade: 8 },
    colour: { temperature: 2, vibrance: 14, hsl: { aqua: { s: 18, l: 8 }, yellow: { s: -18 } } },
  }),
  makePreset('trv2-luxury', 'Luxury Resort', 'Travel Photography', 'Crisp turquoise pools and sunlit warm limestone glamour.', {
    light: { exposure: 0.2, contrast: 16, highlights: -22, shadows: 22 },
    colour: { temperature: 8, vibrance: 22, hsl: { aqua: { s: 28, l: 4 }, orange: { s: 14 } } },
    detail: { clarity: 12, sharpening: 18 },
  }),
  makePreset('trv2-cityscape', 'Cityscape Steel', 'Architecture and Interior', 'Architectural skyline precision cutting urban smog.', {
    light: { contrast: 24, highlights: -30, shadows: 20 },
    colour: { temperature: -8, saturation: -12, vibrance: 14 },
    detail: { dehaze: 22, clarity: 26, sharpening: 26 },
  }),
  makePreset('lfs2-minimal', 'Minimal Lifestyle', 'Social Media and Lifestyle', 'Tidy neutral tones keeping home and desk photos cohesive.', {
    light: { exposure: 0.22, contrast: 6, highlights: -22, shadows: 26, fade: 6 },
    colour: { saturation: -22, vibrance: 8 },
  }),
  makePreset('lfs2-summer', 'Summer Vibes', 'Social Media and Lifestyle', 'Warm bright sunlit cheer with vibrant turquoise and mango tones.', {
    light: { exposure: 0.18, contrast: 16, highlights: -18, shadows: 22 },
    colour: { temperature: 16, vibrance: 24, hsl: { aqua: { s: 20 }, yellow: { s: 16 } } },
  }),
  makePreset('lfs2-autumn', 'Autumn Vibes', 'Social Media and Lifestyle', 'Cozy knitwear amber and muted rust leaves for crisp fall walks.', {
    light: { contrast: 16, highlights: -20, shadows: 18, fade: 10 },
    colour: { temperature: 18, saturation: -10, hsl: { orange: { s: 20, l: -4 }, green: { s: -40 } } },
  }),
  makePreset('lfs2-winter', 'Winter Aesthetic', 'Social Media and Lifestyle', 'Crisp frosty blues and muted charcoal contrasts for cold days.', {
    light: { exposure: 0.12, contrast: 16, highlights: -20, shadows: 22, fade: 12 },
    colour: { temperature: -18, saturation: -22 },
  }),
  makePreset('lfs2-feed-glow', 'Square Feed Glow', 'Social Media and Lifestyle', 'Clean flattering social feed polish with gentle warm lift.', {
    light: { exposure: 0.18, contrast: 14, highlights: -22, shadows: 24 },
    colour: { temperature: 10, tint: 4, vibrance: 18 },
    detail: { sharpening: 16 },
  }),
  makePreset('lfs2-reel-crisp', 'Vertical Reel Crisp', 'Social Media and Lifestyle', 'Vibrant punchy contrast tuned for mobile vertical screens.', {
    light: { contrast: 22, highlights: -20, shadows: 20, whites: 8, blacks: -8 },
    colour: { vibrance: 24 },
    detail: { clarity: 16, sharpening: 24 },
  }),
  makePreset('lfs2-moodboard', 'Moodboard Pastel', 'Social Media and Lifestyle', 'Soft editorial Pinterest-inspired muted warmth.', {
    light: { exposure: 0.2, contrast: 4, highlights: -26, shadows: 28, fade: 16 },
    colour: { temperature: 12, saturation: -20, vibrance: 12 },
  }),
  makePreset('lfs2-everyday', 'Everyday Moments', 'Social Media and Lifestyle', 'Light effortless clean-up preserving candid daily charm.', {
    light: { exposure: 0.1, contrast: 12, highlights: -18, shadows: 18 },
    colour: { temperature: 4, vibrance: 12 },
  }),
  makePreset('lfs2-sports', 'Sports Action Crisp', 'Urban and Street', 'Punchy dynamic clarity freezing energetic outdoor action scenes.', {
    light: { contrast: 28, highlights: -22, shadows: 22, whites: 10, blacks: -12 },
    colour: { vibrance: 20 },
    detail: { clarity: 28, texture: 22, sharpening: 34, sharpeningRadius: 0.8 },
  }),

  // 10 COM — Commercial, Real Estate, Corporate & Branding (10)
  makePreset('com2-product-camp', 'Product Campaign', 'Product Photography', 'Bold advertising contrast keeping label colours crisp and accurate.', {
    light: { exposure: 0.16, contrast: 20, highlights: -16, shadows: 20, whites: 10 },
    colour: { vibrance: 16 },
    detail: { clarity: 14, sharpening: 28 },
  }),
  makePreset('com2-real-estate', 'Real Estate Bright', 'Architecture and Interior', 'Bright airy listing interiors with balanced window exposure and neutral walls.', {
    light: { exposure: 0.42, contrast: 8, highlights: -58, shadows: 52, dynamicRange: 34 },
    colour: { temperature: -6, saturation: -12, hsl: { yellow: { s: -38 } } },
    detail: { clarity: 14, sharpening: 22 },
  }),
  makePreset('com2-hospitality', 'Hospitality Warm', 'Architecture and Interior', 'Inviting boutique hotel warmth highlighting brass, linen, and ambient lamps.', {
    light: { exposure: 0.22, contrast: 12, highlights: -34, shadows: 30 },
    colour: { temperature: 12, vibrance: 12 },
    detail: { clarity: 12, luminanceDenoise: 10 },
  }),
  makePreset('com2-corporate', 'Corporate Clean', 'Product Photography', 'Polished neutral brand consistency for team headshots and offices.', {
    light: { exposure: 0.14, contrast: 14, highlights: -22, shadows: 20 },
    colour: { temperature: -4, saturation: -8, vibrance: 8 },
    detail: { sharpening: 20 },
  }),
  makePreset('com2-beauty-camp', 'Beauty Campaign', 'Product Photography', 'Clean luminous sheen highlighting cosmetics, glass, and packaging.', {
    light: { exposure: 0.26, contrast: 10, highlights: -20, shadows: 26 },
    colour: { temperature: 2, tint: 4, vibrance: 14 },
    detail: { sharpening: 22 },
    effects: { glow: 6 },
  }),
  makePreset('com2-advertising', 'Advertising Bold', 'Product Photography', 'Ultra-punchy high-impact grade engineered to stop scrolling eyes.', {
    light: { contrast: 30, highlights: -14, shadows: 18, whites: 16, blacks: -14 },
    colour: { saturation: 8, vibrance: 24 },
    detail: { clarity: 22, sharpening: 32 },
  }),
  makePreset('com2-ecom', 'E-Commerce Pure', 'Product Photography', 'Clean neutral shadows with crisp edge acuity for catalog listings.', {
    light: { exposure: 0.3, contrast: 12, highlights: -14, shadows: 24, whites: 16 },
    colour: { temperature: 0, saturation: -2, vibrance: 6 },
    detail: { sharpening: 26 },
  }),
  makePreset('com2-beverage', 'Beverage Gloss', 'Food Photography', 'Crisp specular condensation highlights and appetizing warm amber hues.', {
    light: { contrast: 24, highlights: 4, shadows: 16, blacks: -10 },
    colour: { temperature: 10, vibrance: 24 },
    detail: { clarity: 18, texture: 24, sharpening: 28 },
  }),
  makePreset('com2-luxury-brand', 'Luxury Branding', 'Product Photography', 'Deep sculpted matte obsidian with quiet champagne highlights.', {
    light: { exposure: -0.2, contrast: 24, highlights: -10, shadows: -6, fade: 14 },
    colour: { saturation: -26, vibrance: 10 },
    grading: { highlights: { hue: 44, saturation: 14, luminance: 4 } },
    effects: { vignetteAmount: -24 },
  }),
  makePreset('com2-food-rich', 'Editorial Dining', 'Food Photography', 'Rich natural plated colour balancing moody café lighting.', {
    light: { contrast: 20, highlights: -24, shadows: 20 },
    colour: { temperature: 12, vibrance: 20, hsl: { orange: { s: 16 }, red: { s: 16 } } },
    detail: { texture: 18, sharpening: 24 },
  }),

  // 11 B&W — Black & White Expanded (10)
  makePreset('bw2-fine-art', 'Fine Art Gallery B&W', 'Black and White', 'Wide silver tonal range with gentle edge framing for prints.', {
    light: { contrast: 24, highlights: -20, shadows: 18, blacks: -10 },
    detail: { clarity: 18, sharpening: 20 },
    effects: { monochrome: 100, vignetteAmount: -18 },
  }),
  makePreset('bw2-editorial', 'Editorial B&W', 'Black and White', 'Clean modern magazine monochrome with restrained smooth blacks.', {
    light: { contrast: 20, highlights: -18, shadows: 16, fade: 10 },
    effects: { monochrome: 100, grainAmount: 10 },
  }),
  makePreset('bw2-soft-contrast', 'Soft Contrast B&W', 'Black and White', 'Low-contrast luminous silver tone ideal for quiet overcast moods.', {
    light: { contrast: -10, highlights: -24, shadows: 28, fade: 14 },
    effects: { monochrome: 100, grainAmount: 12 },
  }),
  makePreset('bw2-dramatic', 'Dramatic Storm B&W', 'Black and White', 'Deep dramatic skies carved by high clarity and crisp white peaks.', {
    light: { contrast: 42, highlights: -32, shadows: 10, whites: 18, blacks: -22 },
    detail: { clarity: 34, dehaze: 22 },
    effects: { monochrome: 100, vignetteAmount: -28 },
  }),
  makePreset('bw2-street', 'Street Monochrome', 'Black and White', 'Gritty high-contrast reportage monochrome with lively grain.', {
    light: { contrast: 36, highlights: -12, shadows: 8, blacks: -20 },
    detail: { clarity: 28, texture: 20 },
    effects: { monochrome: 100, grainAmount: 28 },
  }),
  makePreset('bw2-portrait', 'Portrait Monochrome', 'Black and White', 'Smooth luminous skin midtones and crisp bright eye catchlights.', {
    light: { exposure: 0.12, contrast: 18, highlights: -22, shadows: 24 },
    detail: { texture: -8, sharpening: 18 },
    effects: { monochrome: 100, grainAmount: 10 },
  }),
  makePreset('bw2-vintage', 'Vintage Archive B&W', 'Black and White', 'Warm aged paper tint with faded blacks and tactile grain.', {
    light: { contrast: 14, fade: 26 },
    effects: { monochrome: 100, sepia: 22, grainAmount: 26, vignetteAmount: -24 },
  }),
  makePreset('bw2-matte', 'Matte Editorial B&W', 'Black and White', 'Soft velvety charcoal floor with calm rolled highlights.', {
    light: { contrast: 16, highlights: -22, fade: 26 },
    effects: { monochrome: 100, matte: 18, grainAmount: 14 },
  }),
  makePreset('bw2-film', 'Classic Film B&W', 'Black and White', 'Authentic mid-century negative grain curve with soft shadow toe.', {
    curves: { master: [{ x: 0, y: 0.04 }, { x: 0.25, y: 0.2 }, { x: 0.78, y: 0.84 }, { x: 1, y: 0.96 }] },
    effects: { monochrome: 100, grainAmount: 24, grainSize: 1.25 },
  }),
  makePreset('bw2-doc', 'Documentary Mono', 'Black and White', 'Balanced unpretentious reportage black-and-white.', {
    light: { contrast: 26, highlights: -18, shadows: 18 },
    detail: { clarity: 16, sharpening: 20 },
    effects: { monochrome: 100, grainAmount: 16 },
  }),

  // 03 CIN — Cinematic Expanded (10)
  makePreset('cin2-hollywood', 'Hollywood Contrast', 'Cinematic', 'High-dynamic theatrical polish balancing bold shadows and warm faces.', {
    light: { contrast: 26, highlights: -24, shadows: 16, dynamicRange: 18, blacks: -14 },
    colour: { saturation: -6, vibrance: 16 },
    grading: { shadows: { hue: 202, saturation: 28, luminance: -4 }, highlights: { hue: 34, saturation: 26, luminance: 4 } },
  }),
  makePreset('cin2-dark-thriller', 'Dark Thriller', 'Cinematic', 'Cold slate-teal shadows crafting suspenseful dramatic tension.', {
    light: { exposure: -0.35, contrast: 30, highlights: -32, shadows: 4, blacks: -20 },
    colour: { temperature: -20, saturation: -26 },
    grading: { shadows: { hue: 198, saturation: 36, luminance: -8 } },
    effects: { vignetteAmount: -36 },
  }),
  makePreset('cin2-warm-romance', 'Warm Romance', 'Cinematic', 'Golden tender highlights and velvety soft-contrast shadows.', {
    light: { exposure: 0.1, contrast: 12, highlights: -24, shadows: 22, fade: 12 },
    colour: { temperature: 20, tint: 6, vibrance: 14 },
    effects: { glow: 14, bloom: 12 },
  }),
  makePreset('cin2-indie', 'Indie Film', 'Cinematic', 'Low-saturation natural storytelling look with organic matte grain.', {
    light: { contrast: 14, highlights: -24, shadows: 20, fade: 18 },
    colour: { temperature: 4, saturation: -22, vibrance: 10 },
    effects: { grainAmount: 22 },
  }),
  makePreset('cin2-vintage-cinema', 'Vintage Theatre', 'Cinematic', 'Rich nostalgic sepia-slate projection tones with gentle vignette.', {
    light: { contrast: 20, highlights: -20, fade: 18 },
    colour: { temperature: 16, saturation: -24 },
    grading: { shadows: { hue: 196, saturation: 18, luminance: -4 }, midtones: { hue: 36, saturation: 18, luminance: 2 } },
    effects: { grainAmount: 24, vignetteAmount: -26 },
  }),
  makePreset('cin2-soft-drama', 'Soft Drama', 'Cinematic', 'Understated cool shadows preserving natural expressive skin tones.', {
    light: { contrast: 16, highlights: -26, shadows: 20, fade: 12 },
    colour: { temperature: -6, saturation: -14, vibrance: 8 },
    grading: { shadows: { hue: 214, saturation: 18, luminance: -2 } },
  }),
  makePreset('cin2-night-cinema', 'Urban Night Cinema', 'Cinematic', 'Deep indigo night skies contrasted with glowing amber streetlamps.', {
    light: { exposure: -0.15, contrast: 26, highlights: -32, shadows: 20 },
    colour: { temperature: -18, vibrance: 20 },
    grading: { shadows: { hue: 222, saturation: 34, luminance: -4 }, highlights: { hue: 34, saturation: 28, luminance: 4 } },
    detail: { luminanceDenoise: 20, colourDenoise: 28 },
    effects: { bloom: 22 },
  }),
  makePreset('cin2-film-noir', 'Film Noir Classic', 'Black and White', 'Classic high-contrast silver mystery shadows with sharp highlights.', {
    light: { exposure: -0.25, contrast: 44, highlights: 10, shadows: -22, blacks: -26 },
    detail: { clarity: 24 },
    effects: { monochrome: 100, grainAmount: 24, vignetteAmount: -42 },
  }),
  makePreset('cin2-desert-epic', 'Desert Epic', 'Cinematic', 'Expansive burnt-sienna dunes balanced against cool sky shadows.', {
    light: { contrast: 24, highlights: -24, shadows: 14, dynamicRange: 18 },
    colour: { temperature: 24, hsl: { orange: { s: 24 }, yellow: { h: -14, s: 18 }, blue: { h: -16, s: 14 } } },
    detail: { clarity: 18, dehaze: 12 },
  }),
  makePreset('cin2-blue-steel', 'Blue Steel Drama', 'Cinematic', 'Cool architectural cyan-grey contrast ideal for moody urban cinema.', {
    light: { contrast: 28, highlights: -26, shadows: 10, blacks: -16 },
    colour: { temperature: -22, saturation: -30, vibrance: 10 },
    grading: { shadows: { hue: 208, saturation: 28, luminance: -4 } },
    detail: { clarity: 22 },
  }),
];
