import exifr from 'exifr';
import * as piexif from 'piexifjs';
import type { ExifSummary, MetadataMode } from '../engine/core/types';

function safeString(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return v.toISOString();
  if (typeof v === 'object') {
    try {
      return JSON.stringify(v).slice(0, 120);
    } catch {
      return String(v).slice(0, 120);
    }
  }
  return Array.from(String(v))
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join('')
    .slice(0, 120);
}

export async function parseExifMetadata(file: File | Blob): Promise<ExifSummary> {
  const empty: ExifSummary = {
    hasGps: false,
    rawTags: {},
  };
  try {
    const parsed = (await exifr.parse(file, {
      tiff: true,
      exif: true,
      gps: true,
      ifd0: true,
      translateValues: true,
      reviveValues: true,
    } as Record<string, unknown>)) as Record<string, unknown> | undefined | null;

    if (!parsed || typeof parsed !== 'object') return empty;

    const rawTags: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v !== undefined && v !== null && typeof v !== 'function') {
        const s = safeString(v);
        if (s) rawTags[safeString(k)] = s;
      }
    }

    const lat = typeof parsed.latitude === 'number' && Number.isFinite(parsed.latitude) ? parsed.latitude : undefined;
    const lon = typeof parsed.longitude === 'number' && Number.isFinite(parsed.longitude) ? parsed.longitude : undefined;
    const hasGps =
      lat !== undefined ||
      lon !== undefined ||
      'GPSLatitude' in parsed ||
      'GPSLongitude' in parsed;

    const orientation =
      typeof parsed.Orientation === 'number'
        ? parsed.Orientation
        : undefined;

    return {
      make: typeof parsed.Make === 'string' ? safeString(parsed.Make) : undefined,
      model: typeof parsed.Model === 'string' ? safeString(parsed.Model) : undefined,
      lens: typeof parsed.LensModel === 'string' ? safeString(parsed.LensModel) : undefined,
      iso: typeof parsed.ISO === 'number' ? parsed.ISO : undefined,
      exposureTime: typeof parsed.ExposureTime === 'number' ? parsed.ExposureTime : undefined,
      fNumber: typeof parsed.FNumber === 'number' ? parsed.FNumber : undefined,
      focalLength: typeof parsed.FocalLength === 'number' ? parsed.FocalLength : undefined,
      dateTimeOriginal:
        parsed.DateTimeOriginal !== undefined ? safeString(parsed.DateTimeOriginal) : undefined,
      orientation,
      colorSpace: parsed.ColorSpace !== undefined ? safeString(parsed.ColorSpace) : undefined,
      hasGps,
      latitude: lat,
      longitude: lon,
      rawTags,
    };
  } catch {
    return empty;
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image buffer for EXIF processing.'));
    reader.readAsDataURL(blob);
  });
}

function dataUrlToBlob(dataUrl: string, fallbackMime: string): Blob {
  const parts = dataUrl.split(',');
  const header = parts[0] ?? '';
  const base64 = parts[1] ?? '';
  const mimeMatch = header.match(/data:([^;]+)/);
  const mime = mimeMatch?.[1] ?? fallbackMime;
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

/**
 * Apply metadata preservation or GPS stripping to exported JPEG blobs.
 * Note: Pixels are already orientation-normalized during decode, so Orientation tag is set to 1.
 */
export async function applyJpegMetadataPolicy(
  originalFile: File,
  exportedJpeg: Blob,
  mode: MetadataMode,
): Promise<{ blob: Blob; note?: string }> {
  if (mode === 'strip-all') {
    return { blob: exportedJpeg };
  }
  if (!originalFile.type.includes('jpeg') && !/\.jpe?g$/i.test(originalFile.name)) {
    return {
      blob: exportedJpeg,
      note: 'Metadata copy is supported only from JPEG sources to JPEG exports; exported without source EXIF.',
    };
  }
  try {
    const origUrl = await blobToDataUrl(originalFile);
    const exifObj = piexif.load(origUrl);
    if (!exifObj || (!exifObj['0th'] && !exifObj.Exif)) {
      return { blob: exportedJpeg };
    }
    // Reset orientation to normal (1) since output pixels are already upright
    if (!exifObj['0th']) exifObj['0th'] = {};
    const orientationTag = piexif.TagValues.ImageIFD.Orientation ?? 274;
    exifObj['0th'][orientationTag] = 1;
    // Remove stale embedded thumbnail
    exifObj.thumbnail = null;
    exifObj['1st'] = {};

    if (mode === 'strip-gps') {
      exifObj.GPS = {};
    }

    const exifBytes = piexif.dump(exifObj);
    const outUrl = await blobToDataUrl(exportedJpeg);
    const mergedUrl = piexif.insert(exifBytes, outUrl);
    return { blob: dataUrlToBlob(mergedUrl, 'image/jpeg') };
  } catch {
    return {
      blob: exportedJpeg,
      note: 'Source EXIF could not be safely re-injected; exported with metadata stripped.',
    };
  }
}

export function formatExposureTime(seconds?: number): string {
  if (!seconds || seconds <= 0) return '—';
  if (seconds >= 1) return `${seconds.toFixed(1)}s`;
  return `1/${Math.round(1 / seconds)}s`;
}
