export type HslChannel =
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'aqua'
  | 'blue'
  | 'purple'
  | 'magenta';

export const HSL_CHANNELS: readonly HslChannel[] = [
  'red',
  'orange',
  'yellow',
  'green',
  'aqua',
  'blue',
  'purple',
  'magenta',
] as const;

export interface HslChannelValue {
  h: number; // -100..+100 (mapped to -30..+30 deg)
  s: number; // -100..+100
  l: number; // -100..+100
}

export interface CurvePoint {
  x: number; // 0..1
  y: number; // 0..1
}

export interface GradeWheel {
  hue: number; // 0..360
  saturation: number; // 0..100
  luminance: number; // -100..+100
}

export type CropAspectRatio =
  | 'free'
  | 'original'
  | '1:1'
  | '4:5'
  | '3:4'
  | '3:2'
  | '4:3'
  | '16:9'
  | '9:16'
  | 'custom';

export interface CropRect {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  w: number; // normalized 0..1
  h: number; // normalized 0..1
}

export interface TransformState {
  crop: CropRect;
  aspectRatio: CropAspectRatio;
  customAspectW: number;
  customAspectH: number;
  rotate90: 0 | 1 | 2 | 3; // multiples of 90 deg clockwise
  angle: number; // arbitrary / straighten angle -45..+45 deg
  flipH: boolean;
  flipV: boolean;
  perspectiveV: number; // -50..+50 vertical keystone
  perspectiveH: number; // -50..+50 horizontal keystone
}

export interface LensParams {
  distortion: number; // -50..+50
  vignetteCorrection: number; // -100..+100
  chromaticAberration: number; // -50..+50
}

export interface LightParams {
  exposure: number; // -5..+5 EV
  brightness: number; // -100..+100
  contrast: number; // -100..+100
  highlights: number; // -100..+100
  shadows: number; // -100..+100
  whites: number; // -100..+100
  blacks: number; // -100..+100
  gamma: number; // 0.2..3.0 (neutral 1.0)
  midtones: number; // -100..+100
  fade: number; // 0..100
  dynamicRange: number; // 0..100 compression
}

export interface ColourParams {
  temperature: number; // -100..+100
  tint: number; // -100..+100
  saturation: number; // -100..+100
  vibrance: number; // -100..+100
  colourBalance: { r: number; g: number; b: number }; // -100..+100
  rgbGain: { r: number; g: number; b: number }; // -100..+100
  hsl: Record<HslChannel, HslChannelValue>;
}

export interface CurvesParams {
  master: CurvePoint[];
  r: CurvePoint[];
  g: CurvePoint[];
  b: CurvePoint[];
}

export interface GradingParams {
  shadows: GradeWheel;
  midtones: GradeWheel;
  highlights: GradeWheel;
  global: GradeWheel;
  balance: number; // -100..+100
  blending: number; // 0..100
  intensity: number; // 0..100
}

export interface LutRef {
  id: string | null;
  intensity: number; // 0..100
}

export interface DetailParams {
  sharpening: number; // 0..100
  sharpeningRadius: number; // 0.5..3.0
  clarity: number; // -100..+100
  texture: number; // -100..+100
  dehaze: number; // -100..+100
  luminanceDenoise: number; // 0..100
  colourDenoise: number; // 0..100
}

export interface EffectsParams {
  gaussianBlur: number; // 0..100
  backgroundBlur: number; // 0..100 (applies outside active blur mask / radial)
  grainAmount: number; // 0..100
  grainSize: number; // 0.5..3.0
  grainSeed: number; // deterministic integer seed
  vignetteAmount: number; // -100..+100
  vignetteMidpoint: number; // 0..100
  vignetteFeather: number; // 0..100
  vignetteRoundness: number; // -100..+100
  glow: number; // 0..100
  bloom: number; // 0..100
  matte: number; // 0..100
  sepia: number; // 0..100
  monochrome: number; // 0..100
  softFocus: number; // 0..100
  duotone: {
    enabled: boolean;
    shadowHex: string;
    highlightHex: string;
    mix: number; // 0..100
  };
  colourIsolation: {
    enabled: boolean;
    targetHue: number; // 0..360
    range: number; // 5..90
    softness: number; // 1..60
  };
  posterize: {
    enabled: boolean;
    levels: number; // 2..24
  };
}

export interface AdjustmentParams {
  version: 1;
  lens: LensParams;
  light: LightParams;
  colour: ColourParams;
  curves: CurvesParams;
  grading: GradingParams;
  lut: LutRef;
  detail: DetailParams;
  effects: EffectsParams;
  transform: TransformState;
  outputSharpening: number; // 0..100
}

export type AdjustmentSection =
  | 'lens'
  | 'light'
  | 'colour'
  | 'curves'
  | 'grading'
  | 'lut'
  | 'detail'
  | 'effects'
  | 'transform'
  | 'outputSharpening';

// Selective Masking
export type MaskType = 'brush' | 'linear' | 'radial' | 'colourRange' | 'luminanceRange';

export interface BrushStroke {
  points: Array<{ x: number; y: number }>; // normalized 0..1
  size: number; // normalized fraction of max dim (0.005..0.3)
  hardness: number; // 0..1
  opacity: number; // 0..1
  flow: number; // 0..1
  erase: boolean;
}

export interface MaskAdjustments {
  exposure: number;
  contrast: number;
  highlights: number;
  shadows: number;
  temperature: number;
  tint: number;
  saturation: number;
  clarity: number;
  sharpening: number;
  blur: number;
}

export interface SelectiveMask {
  id: string;
  name: string;
  type: MaskType;
  visible: boolean;
  inverted: boolean;
  opacity: number; // 0..1
  feather: number; // 0..1
  strokes: BrushStroke[];
  linear: { x0: number; y0: number; x1: number; y1: number };
  radial: { cx: number; cy: number; rx: number; ry: number; rotation: number };
  colourRange: { hue: number; range: number; softness: number; satMin: number };
  luminanceRange: { min: number; max: number; softness: number };
  adjustments: MaskAdjustments;
}

// Presets
export const PRESET_CATEGORIES = [
  'Cinematic',
  'Teal and Orange',
  'Film Emulation',
  'Vintage and Retro',
  'Natural Portrait',
  'Golden Hour',
  'Nature and Landscape',
  'Travel Photography',
  'Urban and Street',
  'Dark and Moody',
  'Bright and Airy',
  'Black and White',
  'HDR-Inspired',
  'Event and Stage',
  'Food Photography',
  'Product Photography',
  'Architecture and Interior',
  'Social Media and Lifestyle',
] as const;

export type PresetCategory = (typeof PRESET_CATEGORIES)[number];

export interface PresetDefinition {
  id: string;
  name: string;
  category: PresetCategory | 'Custom';
  description: string;
  version: '1.0.0';
  defaultIntensity: number; // 0..100
  supportedAdjustments: AdjustmentSection[];
  adjustments: PartialAdjustmentParams;
  isCustom?: boolean;
}

export type PartialAdjustmentParams = {
  lens?: Partial<LensParams>;
  light?: Partial<LightParams>;
  colour?: Partial<Omit<ColourParams, 'hsl' | 'colourBalance' | 'rgbGain'>> & {
    colourBalance?: Partial<ColourParams['colourBalance']>;
    rgbGain?: Partial<ColourParams['rgbGain']>;
    hsl?: Partial<Record<HslChannel, Partial<HslChannelValue>>>;
  };
  curves?: Partial<CurvesParams>;
  grading?: Partial<Omit<GradingParams, 'shadows' | 'midtones' | 'highlights' | 'global'>> & {
    shadows?: Partial<GradeWheel>;
    midtones?: Partial<GradeWheel>;
    highlights?: Partial<GradeWheel>;
    global?: Partial<GradeWheel>;
  };
  lut?: Partial<LutRef>;
  detail?: Partial<DetailParams>;
  effects?: Partial<Omit<EffectsParams, 'duotone' | 'colourIsolation' | 'posterize'>> & {
    duotone?: Partial<EffectsParams['duotone']>;
    colourIsolation?: Partial<EffectsParams['colourIsolation']>;
    posterize?: Partial<EffectsParams['posterize']>;
  };
  outputSharpening?: number;
};

export interface ParsedLut {
  id: string;
  name: string;
  type: '1D' | '3D';
  size: number;
  domainMin: [number, number, number];
  domainMax: [number, number, number];
  data: Float32Array; // RGB triplets
}

// Image Formats & Metadata
export type ImageFormat =
  | 'jpeg'
  | 'png'
  | 'webp'
  | 'avif'
  | 'bmp'
  | 'gif'
  | 'ico'
  | 'ppm'
  | 'pgm'
  | 'heic'
  | 'heif'
  | 'tiff'
  | 'dng'
  | 'cr2'
  | 'cr3'
  | 'nef'
  | 'arw'
  | 'raf'
  | 'orf'
  | 'rw2'
  | 'pef'
  | 'srw'
  | 'unknown';

export type ExportFormat =
  | 'image/jpeg'
  | 'image/png'
  | 'image/webp'
  | 'image/avif'
  | 'image/tiff'
  | 'image/bmp'
  | 'image/gif'
  | 'image/x-icon';

export type MetadataMode = 'strip-all' | 'strip-gps' | 'preserve';

export type ExportMode = 'original' | 'social' | 'target-size';

export type SocialTemplateId =
  | 'ig-square'
  | 'ig-portrait'
  | 'ig-landscape'
  | 'ig-story'
  | 'whatsapp'
  | 'facebook'
  | 'linkedin'
  | 'youtube-thumb';

export interface WatermarkConfig {
  enabled: boolean;
  type: 'text' | 'image';
  text: string;
  fontSize: number; // % of short edge (1..12)
  color: string;
  imageDataUrl: string | null;
  opacity: number; // 0..100
  scale: number; // 5..60 (%)
  position:
    | 'top-left'
    | 'top-center'
    | 'top-right'
    | 'middle-left'
    | 'center'
    | 'middle-right'
    | 'bottom-left'
    | 'bottom-center'
    | 'bottom-right';
  margin: number; // 0..15 (%)
}

export interface ExportSettings {
  mode: ExportMode;
  format: ExportFormat;
  quality: number; // 1..100 (lossy formats only)
  socialTemplate: SocialTemplateId;
  customWidth: number | null;
  customHeight: number | null;
  maintainAspect: boolean;
  targetSizeKB: number;
  metadataMode: MetadataMode;
  backgroundColor: string; // used for non-alpha formats
  filenameTemplate: string;
  outputSharpening: number; // 0..100
  watermark: WatermarkConfig;
}

export interface ExifSummary {
  make?: string;
  model?: string;
  lens?: string;
  iso?: number;
  exposureTime?: number;
  fNumber?: number;
  focalLength?: number;
  dateTimeOriginal?: string;
  orientation?: number;
  colorSpace?: string;
  hasGps: boolean;
  latitude?: number;
  longitude?: number;
  rawTags: Record<string, string>;
}

export interface HistogramData {
  r: Uint32Array; // 256 bins
  g: Uint32Array;
  b: Uint32Array;
  luma: Uint32Array;
  maxCount: number;
}

export interface PhotoItem {
  id: string;
  name: string;
  originalFile: File;
  fileSize: number;
  fileHash: string;
  format: ImageFormat;
  mimeType: string;
  width: number;
  height: number;
  hasAlpha: boolean;
  isAnimatedFirstFrame: boolean;
  exif: ExifSummary;
  warnings: string[];
  thumbnailUrl: string;
  previewData: ImageData; // capped working preview for fast interactive editing
  adjustments: AdjustmentParams;
  masks: SelectiveMask[];
  activePresetId: string | null;
  presetIntensity: number; // 0..100
  historyPast: Array<{
    adjustments: AdjustmentParams;
    masks: SelectiveMask[];
    activePresetId: string | null;
    presetIntensity: number;
    label: string;
  }>;
  historyFuture: Array<{
    adjustments: AdjustmentParams;
    masks: SelectiveMask[];
    activePresetId: string | null;
    presetIntensity: number;
    label: string;
  }>;
  edited: boolean;
  batchStatus?: 'idle' | 'queued' | 'processing' | 'done' | 'failed' | 'skipped' | 'cancelled';
  batchError?: string;
  lastExportSizeBytes?: number;
  lastExportDimensions?: { width: number; height: number };
}

export type CompareMode = 'edited' | 'original' | 'split' | 'side-by-side';

export interface BrowserCapabilities {
  webgl2: boolean;
  webgl2FloatFbo: boolean;
  webgl2MaxTextureSize: number;
  webgpu: boolean;
  offscreenCanvas: boolean;
  crossOriginIsolated: boolean;
  wasmSimd: boolean;
  workers: boolean;
  nativeAvifDecode: boolean;
  nativeAvifEncode: boolean;
  nativeWebpEncode: boolean;
  heicDecoderReady: boolean;
  tiffCodecReady: boolean;
  rawDecoderReady: boolean;
  serviceWorkerSupported: boolean;
  storageQuotaBytes: number | null;
  storageUsageBytes: number | null;
}
