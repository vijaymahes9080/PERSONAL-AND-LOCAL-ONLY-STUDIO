import type { PresetDefinition } from '../../../engine/core/types';
import { makePreset } from './filmCinema';

export const EDITORIAL_MONO_PRESETS: PresetDefinition[] = [
  // 11. Bright and Airy (10)
  makePreset('ba-cloud-linen', 'Cloud Linen', 'Bright and Airy', 'Luminous soft whites with open shadows and gentle warmth.', {
    light: { exposure: 0.55, contrast: -8, highlights: -28, shadows: 38, whites: 10 },
    colour: { temperature: 8, saturation: -14, vibrance: 10 },
    detail: { clarity: -8 },
  }),
  makePreset('ba-morning-cream', 'Morning Cream', 'Bright and Airy', 'Cheerful sunlit cream whites suited for interiors and brunches.', {
    light: { exposure: 0.5, contrast: -4, highlights: -22, shadows: 34 },
    colour: { temperature: 14, tint: 4, saturation: -8, vibrance: 12 },
    grading: { highlights: { hue: 46, saturation: 14, luminance: 6 } },
  }),
  makePreset('ba-fresh-mint', 'Fresh Mint', 'Bright and Airy', 'Crisp cool airiness keeping greens pastel and clean.', {
    light: { exposure: 0.48, contrast: 2, highlights: -24, shadows: 32 },
    colour: { temperature: -6, tint: -8, saturation: -12, hsl: { green: { h: 14, s: -22, l: 14 } } },
  }),
  makePreset('ba-ivory-bridal', 'Ivory Bridal', 'Bright and Airy', 'Soft ivory highlights preserving veil detail and delicate skin tones.', {
    light: { exposure: 0.45, contrast: -6, highlights: -36, shadows: 40, fade: 8 },
    colour: { temperature: 6, tint: 6, saturation: -16, vibrance: 10 },
    effects: { glow: 8 },
  }),
  makePreset('ba-sky-loft', 'Sky Loft', 'Bright and Airy', 'High-key daylight blue-white aesthetic for modern lofts.', {
    light: { exposure: 0.52, contrast: 4, highlights: -26, shadows: 30, whites: 12 },
    colour: { temperature: -12, saturation: -16, hsl: { yellow: { s: -38 } } },
  }),
  makePreset('ba-pastel-bloom', 'Pastel Bloom', 'Bright and Airy', 'Dreamy bright pastel saturation with soft highlight halo.', {
    light: { exposure: 0.42, contrast: -10, highlights: -28, shadows: 36, fade: 14 },
    colour: { temperature: 4, tint: 10, saturation: -10, vibrance: 18 },
    effects: { bloom: 18, glow: 12 },
  }),
  makePreset('ba-sunlit-studio', 'Sunlit Studio', 'Bright and Airy', 'Clean commercial brightness with neutral whites and soft fill.', {
    light: { exposure: 0.6, contrast: 8, highlights: -22, shadows: 32, whites: 14, blacks: -4 },
    colour: { saturation: -6, vibrance: 8 },
    detail: { sharpening: 16 },
  }),
  makePreset('ba-porcelain', 'Porcelain', 'Bright and Airy', 'Cool porcelain luminosity with ultra-soft shadow transitions.', {
    light: { exposure: 0.5, contrast: -12, highlights: -30, shadows: 42, fade: 12 },
    colour: { temperature: -8, tint: 4, saturation: -24 },
  }),
  makePreset('ba-golden-airy', 'Golden Airy', 'Bright and Airy', 'Bright lifted shadows kissed by gentle honey warmth.', {
    light: { exposure: 0.46, contrast: 0, highlights: -28, shadows: 36 },
    colour: { temperature: 20, saturation: -6, vibrance: 14 },
    effects: { glow: 10 },
  }),
  makePreset('ba-soft-minimal', 'Soft Minimal', 'Bright and Airy', 'Calm airy editorial minimalism with balanced tonal lightness.', {
    light: { exposure: 0.4, contrast: 4, highlights: -24, shadows: 28, fade: 10 },
    colour: { saturation: -18, vibrance: 6 },
    detail: { clarity: -4, texture: -6 },
  }),

  // 12. Black and White (10)
  makePreset('bw-classic-silver', 'Classic Silver', 'Black and White', 'Timeless silver-gelatin monochrome with rich tonal gradation.', {
    light: { contrast: 22, highlights: -16, shadows: 14, whites: 10, blacks: -12 },
    effects: { monochrome: 100, grainAmount: 14 },
  }),
  makePreset('bw-high-contrast-noir', 'High-Key Noir', 'Black and White', 'Bold ink blacks and crisp gleaming highlights.', {
    light: { contrast: 48, highlights: 12, shadows: -20, whites: 20, blacks: -26 },
    detail: { clarity: 28 },
    effects: { monochrome: 100, vignetteAmount: -28, grainAmount: 18 },
  }),
  makePreset('bw-soft-matte', 'Matte Graphite', 'Black and White', 'Lifted charcoal matte blacks for contemplative quiet studies.', {
    light: { contrast: 12, highlights: -24, shadows: 22, fade: 28 },
    effects: { monochrome: 100, matte: 20, grainAmount: 20 },
  }),
  makePreset('bw-tri-grain', 'Raw 400 Mono', 'Black and White', 'Punchy street-documentary grain with strong midtone separation.', {
    light: { contrast: 34, highlights: -14, shadows: 12, blacks: -18 },
    detail: { clarity: 26, texture: 22, sharpening: 24 },
    effects: { monochrome: 100, grainAmount: 36, grainSize: 1.45 },
  }),
  makePreset('bw-selenium-tone', 'Selenium Print', 'Black and White', 'Cool archival blue-violet metallic monochrome toning.', {
    light: { contrast: 24, highlights: -18, shadows: 12, blacks: -14 },
    grading: { shadows: { hue: 245, saturation: 18, luminance: -4 }, highlights: { hue: 210, saturation: 6, luminance: 2 } },
    effects: { monochrome: 100, grainAmount: 12 },
  }),
  makePreset('bw-platinum-warm', 'Platinum Warm', 'Black and White', 'Subtle warm cream darkroom toning evoking platinum prints.', {
    light: { contrast: 16, highlights: -22, shadows: 20, fade: 10 },
    grading: { midtones: { hue: 40, saturation: 14, luminance: 2 }, shadows: { hue: 34, saturation: 10, luminance: 0 } },
    effects: { monochrome: 100, grainAmount: 14 },
  }),
  makePreset('bw-low-key', 'Low-Key Dramatic', 'Black and White', 'Deep brooding shadows sculpted around minimal bright highlights.', {
    light: { exposure: -0.45, contrast: 38, highlights: 6, shadows: -28, blacks: -26 },
    detail: { clarity: 22 },
    effects: { monochrome: 100, vignetteAmount: -40 },
  }),
  makePreset('bw-high-key', 'High-Key Bright', 'Black and White', 'Airy bright monochrome ideal for minimal portraits and studios.', {
    light: { exposure: 0.55, contrast: 16, highlights: -10, shadows: 38, whites: 20 },
    effects: { monochrome: 100, grainAmount: 8 },
  }),
  makePreset('bw-arch-metal', 'Architectural Mono', 'Black and White', 'Ultra-crisp geometric micro-contrast for glass and concrete.', {
    light: { contrast: 32, highlights: -28, shadows: 24, blacks: -14 },
    detail: { clarity: 38, dehaze: 24, texture: 20, sharpening: 28 },
    effects: { monochrome: 100 },
  }),
  makePreset('bw-silver-soft', 'Velvet Silver', 'Black and White', 'Smooth gentle portrait monochrome softening harsh skin contrast.', {
    light: { exposure: 0.1, contrast: 10, highlights: -26, shadows: 26 },
    detail: { texture: -12, luminanceDenoise: 10 },
    effects: { monochrome: 100, softFocus: 10, grainAmount: 12 },
  }),

  // 13. HDR-Inspired (10)
  makePreset('hdr-balanced-dr', 'Balanced Range', 'HDR-Inspired', 'Smooth shadow lift and highlight recovery without artificial halos.', {
    light: { contrast: 12, highlights: -58, shadows: 56, dynamicRange: 48 },
    colour: { vibrance: 16 },
    detail: { clarity: 16, dehaze: 10 },
  }),
  makePreset('hdr-crisp-horizon', 'Crisp Horizon', 'HDR-Inspired', 'Wide tonal reach with punchy sky recovery and bold detail.', {
    light: { contrast: 20, highlights: -68, shadows: 52, dynamicRange: 54 },
    colour: { vibrance: 24, hsl: { blue: { s: 20, l: -10 } } },
    detail: { clarity: 30, texture: 22, dehaze: 20, sharpening: 28 },
  }),
  makePreset('hdr-dramatic-cloud', 'Dramatic Sky', 'HDR-Inspired', 'Deeply textured clouds emerging from high dynamic compression.', {
    light: { contrast: 26, highlights: -72, shadows: 46, dynamicRange: 60 },
    colour: { temperature: -6, vibrance: 18 },
    detail: { clarity: 36, dehaze: 30 },
  }),
  makePreset('hdr-interior-merge', 'Interior Merge', 'HDR-Inspired', 'Balances bright windows with deep indoor room shadows.', {
    light: { exposure: 0.2, contrast: 6, highlights: -76, shadows: 68, dynamicRange: 62 },
    colour: { vibrance: 10 },
    detail: { clarity: 14, luminanceDenoise: 14 },
  }),
  makePreset('hdr-vivid-scenic', 'Vivid Scenic', 'HDR-Inspired', 'Energetic landscape colour combined with extended tonal clarity.', {
    light: { contrast: 18, highlights: -60, shadows: 54, dynamicRange: 46 },
    colour: { saturation: 12, vibrance: 30 },
    detail: { clarity: 24, dehaze: 16, sharpening: 22 },
  }),
  makePreset('hdr-metal-detail', 'Industrial Steel', 'HDR-Inspired', 'Hyper-detailed metallic surfaces with controlled muted chroma.', {
    light: { contrast: 28, highlights: -58, shadows: 48, dynamicRange: 50 },
    colour: { saturation: -26, vibrance: 14 },
    detail: { clarity: 42, texture: 30, sharpening: 32 },
  }),
  makePreset('hdr-sunset-dr', 'Sunset Range', 'HDR-Inspired', 'Recovers glowing skies while illuminating dark foreground silhouettes.', {
    light: { contrast: 16, highlights: -70, shadows: 62, dynamicRange: 56 },
    colour: { temperature: 16, vibrance: 24 },
    detail: { clarity: 18 },
  }),
  makePreset('hdr-subtle-filmic', 'Subtle Filmic DR', 'HDR-Inspired', 'Natural-looking dynamic compression mimicking cinema RAW latitude.', {
    light: { contrast: 10, highlights: -44, shadows: 40, dynamicRange: 40, fade: 8 },
    colour: { saturation: -6, vibrance: 12 },
    detail: { clarity: 10 },
  }),
  makePreset('hdr-night-city', 'Night City DR', 'HDR-Inspired', 'Controls blown signage while lifting dark architectural facades.', {
    light: { contrast: 18, highlights: -74, shadows: 58, dynamicRange: 58 },
    colour: { temperature: -8, vibrance: 20 },
    detail: { clarity: 20, luminanceDenoise: 24, colourDenoise: 28 },
  }),
  makePreset('hdr-monolith', 'Monolith Relief', 'HDR-Inspired', 'Sculptural monochrome tonal depth across shadows and bright peaks.', {
    light: { contrast: 26, highlights: -64, shadows: 52, dynamicRange: 56 },
    detail: { clarity: 38, texture: 24, dehaze: 18 },
    effects: { monochrome: 100 },
  }),

  // 14. Event and Stage (10)
  makePreset('evt-stage-balance', 'Stage Balance', 'Event and Stage', 'Tames harsh spotlights while keeping performer skin tones natural.', {
    light: { exposure: 0.15, contrast: 16, highlights: -48, shadows: 34, dynamicRange: 30 },
    colour: { temperature: -6, tint: 6, vibrance: 12 },
    detail: { luminanceDenoise: 24, colourDenoise: 32, sharpening: 20 },
  }),
  makePreset('evt-concert-punch', 'Concert Punch', 'Event and Stage', 'High-energy concert clarity balancing electric stage gels.', {
    light: { contrast: 28, highlights: -36, shadows: 20, blacks: -14 },
    colour: { vibrance: 24, hsl: { purple: { s: 20 }, magenta: { s: 18 }, blue: { s: 18 } } },
    detail: { clarity: 20, luminanceDenoise: 26, colourDenoise: 34 },
    effects: { bloom: 14 },
  }),
  makePreset('evt-purple-haze', 'Purple Stage', 'Event and Stage', 'Cleans skin contrast under intense violet and magenta beams.', {
    light: { contrast: 22, highlights: -40, shadows: 26 },
    colour: { tint: -16, vibrance: 14, hsl: { magenta: { s: -18 }, purple: { s: -12 }, orange: { l: 10 } } },
    detail: { luminanceDenoise: 22, colourDenoise: 30 },
  }),
  makePreset('evt-warm-banquet', 'Warm Banquet', 'Event and Stage', 'Corrects overly amber indoor tungsten event halls cleanly.', {
    light: { exposure: 0.2, contrast: 12, highlights: -24, shadows: 28 },
    colour: { temperature: -24, tint: 4, vibrance: 12 },
    detail: { luminanceDenoise: 18, colourDenoise: 24 },
  }),
  makePreset('evt-conference-clean', 'Keynote Clean', 'Event and Stage', 'Balanced crisp skin and screen legibility for corporate talks.', {
    light: { exposure: 0.15, contrast: 14, highlights: -34, shadows: 26 },
    colour: { temperature: -8, saturation: -4, vibrance: 10 },
    detail: { sharpening: 22, luminanceDenoise: 16, colourDenoise: 22 },
  }),
  makePreset('evt-wedding-reception', 'Reception Glow', 'Event and Stage', 'Romantic fairy-light warmth with clean shadow noise control.', {
    light: { exposure: 0.15, contrast: 10, highlights: -30, shadows: 30 },
    colour: { temperature: 10, tint: 6, vibrance: 14 },
    detail: { luminanceDenoise: 22, colourDenoise: 28 },
    effects: { glow: 14, bloom: 16 },
  }),
  makePreset('evt-stage-mono', 'Spotlight Mono', 'Event and Stage', 'Cuts chaotic mixed stage lighting into pure timeless monochrome.', {
    light: { contrast: 32, highlights: -24, shadows: 14, blacks: -18 },
    detail: { clarity: 22, luminanceDenoise: 22, sharpening: 20 },
    effects: { monochrome: 100, grainAmount: 18, vignetteAmount: -26 },
  }),
  makePreset('evt-festival-crowd', 'Festival Crowd', 'Event and Stage', 'Bright vibrant festival atmosphere retaining sunlit sky detail.', {
    light: { contrast: 18, highlights: -40, shadows: 32 },
    colour: { temperature: 6, vibrance: 26 },
    detail: { clarity: 16, dehaze: 12 },
  }),
  makePreset('evt-club-laser', 'Club Laser', 'Event and Stage', 'Controls neon saturation spikes and cleans dark shadow chroma noise.', {
    light: { contrast: 24, highlights: -34, shadows: 22, blacks: -12 },
    colour: { vibrance: 20, hsl: { aqua: { s: 18 }, magenta: { s: 12 } } },
    detail: { luminanceDenoise: 32, colourDenoise: 42 },
  }),
  makePreset('evt-backstage-raw', 'Backstage Story', 'Event and Stage', 'Intimate documentary low-light balance with soft matte fade.', {
    light: { exposure: 0.1, contrast: 16, highlights: -28, shadows: 24, fade: 14 },
    colour: { temperature: 6, saturation: -14, vibrance: 10 },
    detail: { luminanceDenoise: 20, colourDenoise: 24 },
    effects: { grainAmount: 20 },
  }),
];
