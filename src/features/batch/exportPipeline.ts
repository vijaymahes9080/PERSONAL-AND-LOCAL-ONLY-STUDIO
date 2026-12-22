import JSZip from 'jszip';
import { decodeFullResolution } from '../../codecs/decoder';
import { encodeImageDataToBlob, type EncodeResult } from '../../codecs/encoder';
import { processImageCpu } from '../../engine/core/cpuPipeline';
import type { ExportSettings, ParsedLut, PhotoItem } from '../../engine/core/types';
import { computeExportDimensions } from '../../engine/transforms/geometry';
import { WebGLPhotoRenderer } from '../../engine/webgl/renderer';
import { ensureUniqueFilename, formatOutputFilename } from '../../utils/filename';
import { findPresetById } from '../presets';
import type { PresetDefinition } from '../../engine/core/types';

function resizeWithCoverOrFit(
  src: ImageData,
  targetW: number,
  targetH: number,
  fitMode: 'crop' | 'contain-max' | 'stretch',
): ImageData {
  if (src.width === targetW && src.height === targetH) return src;
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = src.width;
  srcCanvas.height = src.height;
  const sctx = srcCanvas.getContext('2d');
  if (!sctx) throw new Error('Canvas 2D unavailable for export scaling.');
  sctx.putImageData(src, 0, 0);

  const dst = document.createElement('canvas');
  dst.width = targetW;
  dst.height = targetH;
  const dctx = dst.getContext('2d', { willReadFrequently: true });
  if (!dctx) throw new Error('Canvas 2D unavailable for export scaling.');
  dctx.imageSmoothingEnabled = true;
  dctx.imageSmoothingQuality = 'high';

  if (fitMode === 'crop') {
    const srcRatio = src.width / src.height;
    const dstRatio = targetW / targetH;
    let sx = 0;
    let sy = 0;
    let sw = src.width;
    let sh = src.height;
    if (srcRatio > dstRatio) {
      sw = src.height * dstRatio;
      sx = (src.width - sw) * 0.5;
    } else {
      sh = src.width / dstRatio;
      sy = (src.height - sh) * 0.5;
    }
    dctx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, targetW, targetH);
  } else {
    dctx.drawImage(srcCanvas, 0, 0, src.width, src.height, 0, 0, targetW, targetH);
  }
  return dctx.getImageData(0, 0, targetW, targetH);
}

/**
 * Full-resolution non-destructive export of a single photograph.
 * Uses the exact same processing mathematics as interactive preview,
 * rendering from the ORIGINAL-resolution source file.
 */
export async function exportSinglePhoto(
  photo: PhotoItem,
  settings: ExportSettings,
  luts: readonly ParsedLut[],
  renderer?: WebGLPhotoRenderer | null,
): Promise<EncodeResult> {
  const fullSource = await decodeFullResolution(photo.originalFile, photo.format);
  const activeLut = photo.adjustments.lut.id
    ? luts.find((l) => l.id === photo.adjustments.lut.id) ?? null
    : null;
  const effectiveParams =
    settings.outputSharpening > 0
      ? { ...photo.adjustments, outputSharpening: settings.outputSharpening }
      : photo.adjustments;

  let rendered: ImageData;
  const renderOpts = {
    masks: photo.masks,
    lut: activeLut,
    includeOutputSharpening: settings.outputSharpening > 0,
    readPixels: true,
  };

  if (renderer && !renderer.isLost) {
    const res = renderer.render(
      { data: fullSource.data, width: fullSource.width, height: fullSource.height },
      effectiveParams,
      renderOpts,
    );
    rendered = res.imageData!;
  } else {
    const cpu = processImageCpu(
      { data: fullSource.data, width: fullSource.width, height: fullSource.height },
      effectiveParams,
      renderOpts,
    );
    const clamped = new Uint8ClampedArray(cpu.data.byteLength);
    clamped.set(cpu.data);
    rendered = new ImageData(clamped, cpu.width, cpu.height);
  }

  const target = computeExportDimensions(
    fullSource.width,
    fullSource.height,
    photo.adjustments.transform,
    settings,
  );
  const scaled = resizeWithCoverOrFit(rendered, target.width, target.height, target.fitMode);
  return encodeImageDataToBlob(scaled, settings, photo.originalFile);
}

export interface BatchExportSummary {
  zipBlob: Blob;
  total: number;
  succeeded: number;
  failed: Array<{ id: string; name: string; error: string }>;
  cancelled: boolean;
  notes: string[];
}

export async function exportBatchAsZip(
  photos: PhotoItem[],
  settings: ExportSettings,
  luts: readonly ParsedLut[],
  customPresets: readonly PresetDefinition[],
  options: {
    signal?: AbortSignal;
    onItemStatus?: (
      id: string,
      status: PhotoItem['batchStatus'],
      error?: string,
      exported?: { sizeBytes: number; width: number; height: number },
    ) => void;
    onProgress?: (current: number, total: number, filename: string) => void;
  } = {},
): Promise<BatchExportSummary> {
  const zip = new JSZip();
  const usedNames = new Set<string>();
  const failed: BatchExportSummary['failed'] = [];
  const notesSet = new Set<string>();
  let succeeded = 0;
  let cancelled = false;

  // Reuse a single temporary WebGL2 renderer across the entire batch and always dispose!
  let batchRenderer: WebGLPhotoRenderer | null = null;
  try {
    batchRenderer = new WebGLPhotoRenderer();
  } catch {
    batchRenderer = null;
  }

  try {
    for (let i = 0; i < photos.length; i++) {
      const photo = photos[i]!;
      if (options.signal?.aborted) {
        cancelled = true;
        options.onItemStatus?.(photo.id, 'cancelled');
        continue;
      }

      options.onItemStatus?.(photo.id, 'processing');
      options.onProgress?.(i + 1, photos.length, photo.name);

      try {
        const res = await exportSinglePhoto(photo, settings, luts, batchRenderer);
        const presetName = findPresetById(photo.activePresetId, customPresets)?.name ?? 'original';
        const rawName = formatOutputFilename(settings.filenameTemplate, {
          name: photo.name,
          preset: presetName,
          index: i,
          width: res.width,
          height: res.height,
          format: settings.format,
        });
        const uniqueName = ensureUniqueFilename(rawName, usedNames);
        zip.file(uniqueName, res.blob);
        for (const n of res.notes) notesSet.add(n);
        succeeded++;
        options.onItemStatus?.(photo.id, 'done', undefined, {
          sizeBytes: res.blob.size,
          width: res.width,
          height: res.height,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        failed.push({ id: photo.id, name: photo.name, error: msg });
        options.onItemStatus?.(photo.id, 'failed', msg);
      }

      // Yield to browser event loop between images to prevent UI freezing
      await new Promise((r) => setTimeout(r, 0));
    }
  } finally {
    batchRenderer?.dispose();
  }

  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'STORE', // Images are already compressed (JPEG/WebP/PNG); STORE avoids wasting CPU/RAM
  });

  return {
    zipBlob,
    total: photos.length,
    succeeded,
    failed,
    cancelled,
    notes: Array.from(notesSet),
  };
}
