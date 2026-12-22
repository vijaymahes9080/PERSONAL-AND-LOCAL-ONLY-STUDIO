import type {
  CropAspectRatio,
  CropRect,
  ExportSettings,
  SocialTemplateId,
  TransformState,
} from '../core/types';
import { clamp } from '../../utils/colorMath';

export const SOCIAL_TEMPLATES: Record<
  SocialTemplateId,
  { label: string; width: number; height: number; aspect: string; notes: string }
> = {
  'ig-square': {
    label: 'Instagram Square',
    width: 1080,
    height: 1080,
    aspect: '1:1',
    notes: '1080×1080 feed post',
  },
  'ig-portrait': {
    label: 'Instagram Portrait',
    width: 1080,
    height: 1350,
    aspect: '4:5',
    notes: '1080×1350 optimal feed height',
  },
  'ig-landscape': {
    label: 'Instagram Landscape',
    width: 1080,
    height: 566,
    aspect: '1.91:1',
    notes: '1080×566 wide feed post',
  },
  'ig-story': {
    label: 'Instagram Story / Reel',
    width: 1080,
    height: 1920,
    aspect: '9:16',
    notes: '1080×1920 full vertical',
  },
  whatsapp: {
    label: 'WhatsApp Share',
    width: 1600,
    height: 1600,
    aspect: 'fit',
    notes: 'Longest edge 1600 px (keeps aspect)',
  },
  facebook: {
    label: 'Facebook Post',
    width: 2048,
    height: 2048,
    aspect: 'fit',
    notes: 'Longest edge 2048 px (keeps aspect)',
  },
  linkedin: {
    label: 'LinkedIn Share',
    width: 1200,
    height: 627,
    aspect: '1.91:1',
    notes: '1200×627 link/feed image',
  },
  'youtube-thumb': {
    label: 'YouTube Thumbnail',
    width: 1280,
    height: 720,
    aspect: '16:9',
    notes: '1280×720 HD thumbnail',
  },
};

export function getOrientedDimensions(
  srcW: number,
  srcH: number,
  rotate90: 0 | 1 | 2 | 3,
): { width: number; height: number } {
  return rotate90 === 1 || rotate90 === 3
    ? { width: srcH, height: srcW }
    : { width: srcW, height: srcH };
}

export function getAspectRatioNumeric(
  aspect: CropAspectRatio,
  orientedW: number,
  orientedH: number,
  customW = 4,
  customH = 5,
): number | null {
  switch (aspect) {
    case 'free':
      return null;
    case 'original':
      return orientedW / Math.max(1, orientedH);
    case '1:1':
      return 1;
    case '4:5':
      return 4 / 5;
    case '3:4':
      return 3 / 4;
    case '3:2':
      return 3 / 2;
    case '4:3':
      return 4 / 3;
    case '16:9':
      return 16 / 9;
    case '9:16':
      return 9 / 16;
    case 'custom':
      return Math.max(0.1, customW) / Math.max(0.1, customH);
  }
}

export function computeCenteredCrop(
  orientedW: number,
  orientedH: number,
  targetRatio: number,
): CropRect {
  const srcRatio = orientedW / Math.max(1, orientedH);
  if (targetRatio > srcRatio) {
    const h = clamp(srcRatio / targetRatio, 0.05, 1);
    return { x: 0, y: (1 - h) * 0.5, w: 1, h };
  }
  const w = clamp(targetRatio / srcRatio, 0.05, 1);
  return { x: (1 - w) * 0.5, y: 0, w, h: 1 };
}

export function clampCropRect(crop: CropRect): CropRect {
  const w = clamp(crop.w, 0.05, 1);
  const h = clamp(crop.h, 0.05, 1);
  const x = clamp(crop.x, 0, 1 - w);
  const y = clamp(crop.y, 0, 1 - h);
  return { x, y, w, h };
}

export function computeCroppedDimensions(
  srcW: number,
  srcH: number,
  transform: TransformState,
): { width: number; height: number } {
  const oriented = getOrientedDimensions(srcW, srcH, transform.rotate90);
  const c = clampCropRect(transform.crop);
  return {
    width: Math.max(1, Math.round(oriented.width * c.w)),
    height: Math.max(1, Math.round(oriented.height * c.h)),
  };
}

export function computeExportDimensions(
  srcW: number,
  srcH: number,
  transform: TransformState,
  settings: Pick<
    ExportSettings,
    'mode' | 'socialTemplate' | 'customWidth' | 'customHeight' | 'maintainAspect'
  >,
): { width: number; height: number; fitMode: 'crop' | 'contain-max' | 'stretch' } {
  const cropped = computeCroppedDimensions(srcW, srcH, transform);

  if (settings.mode === 'social') {
    const tpl = SOCIAL_TEMPLATES[settings.socialTemplate];
    if (tpl.aspect === 'fit') {
      const longEdge = Math.max(cropped.width, cropped.height);
      const scale = Math.min(1, tpl.width / Math.max(1, longEdge));
      return {
        width: Math.max(1, Math.round(cropped.width * scale)),
        height: Math.max(1, Math.round(cropped.height * scale)),
        fitMode: 'contain-max',
      };
    }
    return { width: tpl.width, height: tpl.height, fitMode: 'crop' };
  }

  const reqW = settings.customWidth && settings.customWidth > 0 ? Math.round(settings.customWidth) : null;
  const reqH = settings.customHeight && settings.customHeight > 0 ? Math.round(settings.customHeight) : null;

  if (!reqW && !reqH) {
    return { width: cropped.width, height: cropped.height, fitMode: 'contain-max' };
  }

  const ratio = cropped.width / Math.max(1, cropped.height);
  if (settings.maintainAspect) {
    if (reqW && !reqH) return { width: reqW, height: Math.max(1, Math.round(reqW / ratio)), fitMode: 'contain-max' };
    if (!reqW && reqH) return { width: Math.max(1, Math.round(reqH * ratio)), height: reqH, fitMode: 'contain-max' };
    if (reqW && reqH) {
      const scale = Math.min(reqW / cropped.width, reqH / cropped.height);
      return {
        width: Math.max(1, Math.round(cropped.width * scale)),
        height: Math.max(1, Math.round(cropped.height * scale)),
        fitMode: 'contain-max',
      };
    }
  }

  return {
    width: reqW ?? cropped.width,
    height: reqH ?? cropped.height,
    fitMode: 'stretch',
  };
}

/**
 * Inverse sample mapping from normalized destination crop coordinates (u, v in 0..1)
 * back to normalized source image coordinates (su, sv in 0..1), applying:
 * crop -> perspective keystone -> flip -> arbitrary angle -> rotate90.
 */
export function mapDestToSourceUV(
  u: number,
  v: number,
  srcW: number,
  srcH: number,
  transform: TransformState,
): [number, number] {
  const c = clampCropRect(transform.crop);
  // Step 1: inside oriented image [0..1]
  let ox = c.x + u * c.w;
  let oy = c.y + v * c.h;

  // Step 2: Perspective keystone warp (smooth projective transform around center)
  const pv = clamp(transform.perspectiveV, -50, 50) / 100;
  const ph = clamp(transform.perspectiveH, -50, 50) / 100;
  if (Math.abs(pv) > 1e-4 || Math.abs(ph) > 1e-4) {
    const cx = ox - 0.5;
    const cy = oy - 0.5;
    const denom = 1 + cy * pv * 0.85 + cx * ph * 0.85;
    const invD = Math.abs(denom) < 0.2 ? (denom < 0 ? -5 : 5) : 1 / denom;
    ox = 0.5 + cx * invD;
    oy = 0.5 + cy * invD;
  }

  // Step 3: Flips in oriented space
  if (transform.flipH) ox = 1 - ox;
  if (transform.flipV) oy = 1 - oy;

  // Step 4: Arbitrary / straighten angle in oriented aspect space
  const angleRad = (transform.angle * Math.PI) / 180;
  if (Math.abs(angleRad) > 1e-5) {
    const oriented = getOrientedDimensions(srcW, srcH, transform.rotate90);
    const aspect = oriented.width / Math.max(1, oriented.height);
    const dx = (ox - 0.5) * aspect;
    const dy = oy - 0.5;
    const cos = Math.cos(-angleRad);
    const sin = Math.sin(-angleRad);
    const rx = dx * cos - dy * sin;
    const ry = dx * sin + dy * cos;
    ox = rx / aspect + 0.5;
    oy = ry + 0.5;
  }

  // Step 5: Inverse 90-degree clockwise rotations
  let su = ox;
  let sv = oy;
  switch (transform.rotate90) {
    case 1:
      su = oy;
      sv = 1 - ox;
      break;
    case 2:
      su = 1 - ox;
      sv = 1 - oy;
      break;
    case 3:
      su = 1 - oy;
      sv = ox;
      break;
    default:
      break;
  }
  return [su, sv];
}

export function isIdentityTransform(t: TransformState): boolean {
  return (
    Math.abs(t.crop.x) < 1e-4 &&
    Math.abs(t.crop.y) < 1e-4 &&
    Math.abs(t.crop.w - 1) < 1e-4 &&
    Math.abs(t.crop.h - 1) < 1e-4 &&
    t.rotate90 === 0 &&
    Math.abs(t.angle) < 1e-4 &&
    !t.flipH &&
    !t.flipV &&
    Math.abs(t.perspectiveV) < 1e-4 &&
    Math.abs(t.perspectiveH) < 1e-4
  );
}
