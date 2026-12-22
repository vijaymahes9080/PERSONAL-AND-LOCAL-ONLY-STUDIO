import type { PresetDefinition } from '../../../engine/core/types';
import { makePreset } from './filmCinema';

export const COMMERCIAL_LIFE_PRESETS: PresetDefinition[] = [
  // 15. Food Photography (10)
  makePreset('food-warm-bakery', 'Warm Bakery', 'Food Photography', 'Golden crusty tones with inviting soft shadows for pastries and bread.', {
    light: { exposure: 0.15, contrast: 16, highlights: -18, shadows: 24 },
    colour: { temperature: 16, tint: 4, vibrance: 18, hsl: { orange: { s: 20, l: 4 }, yellow: { h: -6, s: 14 } } },
    detail: { texture: 18, sharpening: 24 },
  }),
  makePreset('food-fresh-salad', 'Fresh Harvest', 'Food Photography', 'Crisp vibrant herbs and bright natural plates without yellowing.', {
    light: { exposure: 0.25, contrast: 14, highlights: -20, shadows: 24 },
    colour: { temperature: -4, tint: -6, vibrance: 24, hsl: { green: { s: 22, l: 4 }, red: { s: 18 } } },
    detail: { clarity: 12, texture: 16, sharpening: 22 },
  }),
  makePreset('food-dark-table', 'Dark Table', 'Food Photography', 'Moody wooden table chiaroscuro accentuating steam and gloss.', {
    light: { exposure: -0.3, contrast: 26, highlights: -16, shadows: 6, blacks: -16 },
    colour: { temperature: 8, saturation: -8, vibrance: 20 },
    detail: { clarity: 18, texture: 20, sharpening: 22 },
    effects: { vignetteAmount: -32 },
  }),
  makePreset('food-espresso-cafe', 'Espresso Cafe', 'Food Photography', 'Rich crema browns and muted matte café aesthetics.', {
    light: { contrast: 18, highlights: -22, shadows: 14, fade: 12 },
    colour: { temperature: 18, saturation: -14, hsl: { orange: { s: 18, l: -6 }, blue: { s: -36 } } },
    detail: { clarity: 14, texture: 16 },
    effects: { vignetteAmount: -18 },
  }),
  makePreset('food-bright-brunch', 'Bright Brunch', 'Food Photography', 'Clean overhead daylight lighting with fresh neutral ceramics.', {
    light: { exposure: 0.38, contrast: 10, highlights: -22, shadows: 30, whites: 10 },
    colour: { temperature: 4, vibrance: 18, hsl: { yellow: { s: -10 } } },
    detail: { sharpening: 18 },
  }),
  makePreset('food-spicy-crimson', 'Spicy Crimson', 'Food Photography', 'Bold appetizing reds and glossy rich contrast for curries and grills.', {
    light: { contrast: 22, highlights: -14, shadows: 16, blacks: -10 },
    colour: { temperature: 12, vibrance: 24, hsl: { red: { s: 28, l: -4 }, orange: { s: 22 } } },
    detail: { clarity: 16, texture: 22, sharpening: 26 },
  }),
  makePreset('food-cool-dessert', 'Patisserie Air', 'Food Photography', 'Soft bright neutrality highlighting frosting, berries, and glazes.', {
    light: { exposure: 0.32, contrast: 8, highlights: -24, shadows: 26 },
    colour: { temperature: -6, tint: 6, vibrance: 16, hsl: { magenta: { s: 12 }, red: { s: 12 } } },
    detail: { texture: 10, sharpening: 18 },
  }),
  makePreset('food-charred-grill', 'Charred Grill', 'Food Photography', 'Crisp smoky contrast showcasing sear marks and amber embers.', {
    light: { exposure: -0.1, contrast: 28, highlights: -22, shadows: 12, blacks: -14 },
    colour: { temperature: 14, hsl: { orange: { s: 24, l: -4 }, yellow: { s: -12 } } },
    detail: { clarity: 26, texture: 26, sharpening: 26 },
  }),
  makePreset('food-citrus-pop', 'Citrus Pop', 'Food Photography', 'Zesty clean highlights elevating yellows, oranges, and cocktails.', {
    light: { exposure: 0.2, contrast: 18, highlights: -18, shadows: 20 },
    colour: { vibrance: 28, hsl: { yellow: { s: 26, l: 4 }, orange: { s: 22 }, aqua: { s: 18 } } },
    detail: { clarity: 14, sharpening: 22 },
  }),
  makePreset('food-organic-ceramic', 'Organic Ceramic', 'Food Photography', 'Earthy low-saturation artisan table tone with gentle warmth.', {
    light: { contrast: 12, highlights: -26, shadows: 20, fade: 14 },
    colour: { temperature: 10, saturation: -18, vibrance: 10 },
    detail: { texture: 14 },
  }),

  // 16. Product Photography (10)
  makePreset('prd-clean-catalog', 'Clean Catalog', 'Product Photography', 'True-to-color neutrality with balanced whites and crisp contours.', {
    light: { exposure: 0.25, contrast: 12, highlights: -18, shadows: 22, whites: 12 },
    colour: { temperature: 0, tint: 0, saturation: 0, vibrance: 6 },
    detail: { clarity: 10, sharpening: 26, sharpeningRadius: 0.8 },
  }),
  makePreset('prd-pure-studio', 'Studio White', 'Product Photography', 'Clean bright white backdrop keeping delicate product shadows intact.', {
    light: { exposure: 0.38, contrast: 16, highlights: -8, shadows: 26, whites: 20, blacks: -8 },
    colour: { saturation: -4, vibrance: 8 },
    detail: { clarity: 12, sharpening: 28 },
  }),
  makePreset('prd-luxury-dark', 'Luxury Dark', 'Product Photography', 'Refined dark obsidian contrast spotlighting metallic and glass edges.', {
    light: { exposure: -0.25, contrast: 28, highlights: 6, shadows: -10, blacks: -22 },
    colour: { saturation: -12, vibrance: 12 },
    detail: { clarity: 22, texture: 16, sharpening: 30 },
    effects: { vignetteAmount: -28 },
  }),
  makePreset('prd-tech-slate', 'Tech Slate', 'Product Photography', 'Cool crisp precision tailored for gadgets, audio, and watches.', {
    light: { contrast: 24, highlights: -14, shadows: 14, blacks: -12 },
    colour: { temperature: -12, saturation: -18, vibrance: 12 },
    detail: { clarity: 24, texture: 18, sharpening: 32, sharpeningRadius: 0.75 },
  }),
  makePreset('prd-warm-craft', 'Warm Craft', 'Product Photography', 'Highlighting leather, wood, ceramics, and handmade textures.', {
    light: { contrast: 16, highlights: -20, shadows: 20 },
    colour: { temperature: 14, vibrance: 12, hsl: { orange: { s: 12, l: -4 } } },
    detail: { texture: 22, clarity: 14, sharpening: 22 },
  }),
  makePreset('prd-cosmetic-soft', 'Cosmetic Soft', 'Product Photography', 'Velvety low-contrast glow crafted for skincare and glass bottles.', {
    light: { exposure: 0.3, contrast: 4, highlights: -26, shadows: 28 },
    colour: { temperature: 4, tint: 6, saturation: -10, vibrance: 12 },
    detail: { luminanceDenoise: 10, sharpening: 18 },
    effects: { glow: 8 },
  }),
  makePreset('prd-jewel-spark', 'Jewel Spark', 'Product Photography', 'Razor-sharp highlights with deep contrast for jewelry and facets.', {
    light: { contrast: 30, highlights: 8, shadows: 12, whites: 18, blacks: -18 },
    colour: { saturation: -6, vibrance: 18 },
    detail: { clarity: 26, texture: 20, sharpening: 36, sharpeningRadius: 0.7 },
  }),
  makePreset('prd-earth-minimal', 'Earth Minimal', 'Product Photography', 'Muted stone and linen neutrality for sustainable brand lookbooks.', {
    light: { exposure: 0.15, contrast: 10, highlights: -22, shadows: 22, fade: 8 },
    colour: { temperature: 8, saturation: -20, vibrance: 8 },
    detail: { texture: 12, sharpening: 18 },
  }),
  makePreset('prd-matte-apparel', 'Matte Apparel', 'Product Photography', 'Even fabric detail and soft shadows preserving garment colours.', {
    light: { exposure: 0.15, contrast: 10, highlights: -26, shadows: 28, fade: 10 },
    colour: { saturation: -4, vibrance: 8 },
    detail: { texture: 18, sharpening: 20 },
  }),
  makePreset('prd-pop-ecom', 'Bold E-Commerce', 'Product Photography', 'Energetic crisp clarity designed to stand out in thumbnail grids.', {
    light: { exposure: 0.15, contrast: 22, highlights: -14, shadows: 22, whites: 10, blacks: -8 },
    colour: { vibrance: 22 },
    detail: { clarity: 18, sharpening: 28 },
  }),

  // 17. Architecture and Interior (10)
  makePreset('arc-clean-interior', 'Clean Interior', 'Architecture and Interior', 'Neutral walls, crisp vertical edges, and balanced window exposure.', {
    light: { exposure: 0.28, contrast: 12, highlights: -44, shadows: 36, dynamicRange: 26 },
    colour: { temperature: -6, saturation: -10, hsl: { yellow: { s: -28 }, orange: { s: -12 } } },
    detail: { clarity: 16, sharpening: 24 },
  }),
  makePreset('arc-warm-timber', 'Warm Timber', 'Architecture and Interior', 'Highlights oak flooring and warm ambient lamps without muddy casts.', {
    light: { exposure: 0.18, contrast: 14, highlights: -32, shadows: 28 },
    colour: { temperature: 12, saturation: -8, hsl: { orange: { s: 12, l: -4 }, yellow: { s: -18 } } },
    detail: { clarity: 14, texture: 12, sharpening: 20 },
  }),
  makePreset('arc-brutalist-slate', 'Brutalist Concrete', 'Architecture and Interior', 'Raw sculptural minimalism accentuating concrete planes and grain.', {
    light: { contrast: 28, highlights: -24, shadows: 18, blacks: -14 },
    colour: { temperature: -10, saturation: -44 },
    detail: { clarity: 34, texture: 24, dehaze: 18, sharpening: 26 },
  }),
  makePreset('arc-glass-facade', 'Glass Facade', 'Architecture and Interior', 'Cool sapphire reflections and ultra-clean sky gradients.', {
    light: { contrast: 24, highlights: -34, shadows: 20 },
    colour: { temperature: -14, vibrance: 16, hsl: { blue: { s: 24, l: -8 }, aqua: { s: 18 } } },
    detail: { clarity: 24, dehaze: 20, sharpening: 28 },
  }),
  makePreset('arc-scandi-day', 'Scandi Daylight', 'Architecture and Interior', 'Soft pale daylight interiors highlighting calm natural materials.', {
    light: { exposure: 0.42, contrast: 6, highlights: -28, shadows: 36 },
    colour: { temperature: -4, saturation: -20, hsl: { yellow: { s: -34 } } },
    detail: { clarity: 10 },
  }),
  makePreset('arc-twilight-exterior', 'Twilight Exterior', 'Architecture and Interior', 'Cool blue-hour sky contrasting cozy golden window glow.', {
    light: { contrast: 22, highlights: -32, shadows: 24, dynamicRange: 28 },
    colour: { temperature: -12, vibrance: 20 },
    grading: { shadows: { hue: 222, saturation: 28, luminance: -4 }, highlights: { hue: 36, saturation: 30, luminance: 4 } },
    detail: { clarity: 18, luminanceDenoise: 18 },
  }),
  makePreset('arc-lobby-marble', 'Lobby Marble', 'Architecture and Interior', 'Refined neutral sheen controlling specular stone highlights.', {
    light: { exposure: 0.15, contrast: 18, highlights: -38, shadows: 24 },
    colour: { temperature: -2, saturation: -16 },
    detail: { clarity: 20, texture: 14, sharpening: 24 },
  }),
  makePreset('arc-courtyard-sun', 'Courtyard Sun', 'Architecture and Interior', 'Celebrates bold geometric shadows carved across warm plaster.', {
    light: { contrast: 26, highlights: -22, shadows: 14, blacks: -12 },
    colour: { temperature: 16, vibrance: 12, hsl: { orange: { s: 12 }, blue: { s: 14 } } },
    detail: { clarity: 20, dehaze: 12 },
  }),
  makePreset('arc-gallery-minimal', 'Gallery Space', 'Architecture and Interior', 'Bright crisp exhibition tone prioritizing artwork color fidelity.', {
    light: { exposure: 0.3, contrast: 10, highlights: -20, shadows: 28 },
    colour: { temperature: -4, saturation: -6 },
    detail: { sharpening: 22 },
  }),
  makePreset('arc-loft-industrial', 'Industrial Loft', 'Architecture and Interior', 'Balances warm exposed brick with cool steel trusses and daylight.', {
    light: { contrast: 22, highlights: -30, shadows: 26 },
    colour: { temperature: 4, saturation: -16, hsl: { red: { s: 12, l: -6 }, orange: { s: 10 } } },
    detail: { clarity: 26, texture: 18 },
  }),

  // 18. Social Media and Lifestyle (10)
  makePreset('soc-daily-glow', 'Daily Glow', 'Social Media and Lifestyle', 'Instant warm friendly lift optimized for casual everyday feeds.', {
    light: { exposure: 0.15, contrast: 14, highlights: -20, shadows: 24, whites: 6 },
    colour: { temperature: 10, tint: 4, vibrance: 18 },
    detail: { clarity: 10, sharpening: 16 },
  }),
  makePreset('soc-coffee-morning', 'Coffee Morning', 'Social Media and Lifestyle', 'Cozy café tones with soft matte shadows and amber highlights.', {
    light: { contrast: 10, highlights: -24, shadows: 22, fade: 18 },
    colour: { temperature: 18, saturation: -12, vibrance: 12 },
    effects: { grainAmount: 14 },
  }),
  makePreset('soc-clean-aesthetic', 'Clean Aesthetic', 'Social Media and Lifestyle', 'Minimal muted neutrals creating cohesive modern grid feeds.', {
    light: { exposure: 0.2, contrast: 8, highlights: -26, shadows: 28, fade: 10 },
    colour: { saturation: -20, vibrance: 10 },
    grading: { highlights: { hue: 40, saturation: 8, luminance: 2 } },
  }),
  makePreset('soc-weekend-pop', 'Weekend Pop', 'Social Media and Lifestyle', 'Energetic crisp colour boost built for outings and bright days.', {
    light: { exposure: 0.1, contrast: 20, highlights: -16, shadows: 20 },
    colour: { saturation: 8, vibrance: 26 },
    detail: { clarity: 14, dehaze: 10, sharpening: 18 },
  }),
  makePreset('soc-soft-peach', 'Soft Peach', 'Social Media and Lifestyle', 'Flattering peach-rose lifestyle filter keeping skin radiant.', {
    light: { exposure: 0.22, contrast: 6, highlights: -24, shadows: 26, fade: 8 },
    colour: { temperature: 12, tint: 10, vibrance: 14, hsl: { orange: { h: -4, s: 10, l: 6 } } },
  }),
  makePreset('soc-cool-vibe', 'Cool Feed', 'Social Media and Lifestyle', 'Modern slate-blue lifestyle look with crisp calm highlights.', {
    light: { exposure: 0.1, contrast: 14, highlights: -24, shadows: 20, fade: 10 },
    colour: { temperature: -14, saturation: -14, vibrance: 12 },
  }),
  makePreset('soc-retro-snap', 'Retro Snap', 'Social Media and Lifestyle', 'Casual disposable-camera vibe with soft grain and lifted greens.', {
    light: { contrast: 16, highlights: -18, shadows: 20, fade: 22 },
    colour: { temperature: 10, tint: -8, saturation: -10 },
    grading: { shadows: { hue: 152, saturation: 18, luminance: 4 } },
    effects: { grainAmount: 24, grainSize: 1.35 },
  }),
  makePreset('soc-sunset-reel', 'Sunset Story', 'Social Media and Lifestyle', 'Punchy vertical-video warmth tailored for golden hour reels.', {
    light: { contrast: 18, highlights: -24, shadows: 24 },
    colour: { temperature: 22, tint: 8, vibrance: 24 },
    grading: { highlights: { hue: 34, saturation: 24, luminance: 4 } },
    effects: { glow: 10 },
  }),
  makePreset('soc-fitness-crisp', 'Active Crisp', 'Social Media and Lifestyle', 'High-clarity punchy athletic look enhancing definition and contrast.', {
    light: { contrast: 26, highlights: -20, shadows: 22, blacks: -12 },
    colour: { saturation: -8, vibrance: 18 },
    detail: { clarity: 28, texture: 20, sharpening: 26 },
  }),
  makePreset('soc-cozy-evening', 'Cozy Evening', 'Social Media and Lifestyle', 'Balanced indoor golden ambience with smooth shadow detail.', {
    light: { exposure: 0.1, contrast: 12, highlights: -26, shadows: 26, fade: 12 },
    colour: { temperature: 16, tint: 4, vibrance: 12 },
    detail: { luminanceDenoise: 14, colourDenoise: 18 },
    effects: { glow: 8, vignetteAmount: -14 },
  }),
];
