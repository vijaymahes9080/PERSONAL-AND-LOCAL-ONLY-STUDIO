import { applyPresetWithIntensity } from '../../engine/core/blend';
import { processImageCpu, type PixelBuffer } from '../../engine/core/cpuPipeline';
import { createDefaultAdjustments } from '../../engine/core/defaults';
import type { ParsedLut, PresetDefinition } from '../../engine/core/types';

export type PresetPreviewMode = 'reference' | 'photo';

const REFERENCE_ASSET_URL = './assets/preset-reference.jpg';
const THUMB_MAX_EDGE = 156;

function downscaleToSmallBuffer(source: HTMLImageElement | ImageData): PixelBuffer | null {
  const srcW = source.width;
  const srcH = source.height;
  if (!srcW || !srcH) return null;
  const scale = Math.min(1, THUMB_MAX_EDGE / Math.max(srcW, srcH, 1));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  if (source instanceof ImageData) {
    const tmp = document.createElement('canvas');
    tmp.width = srcW;
    tmp.height = srcH;
    const tmpCtx = tmp.getContext('2d');
    if (!tmpCtx) return null;
    tmpCtx.putImageData(source, 0, 0);
    ctx.drawImage(tmp, 0, 0, w, h);
  } else {
    ctx.drawImage(source, 0, 0, w, h);
  }

  const small = ctx.getImageData(0, 0, w, h);
  return { data: small.data, width: w, height: h };
}

/**
 * Dual-source lazy LRU queue for generating real pixel-accurate preset previews.
 * - 'reference' mode renders all 326 presets against the single bundled local calibration photo.
 * - 'photo' mode renders all 326 presets against the user's active uploaded photograph.
 * Both caches stay isolated so toggling Ref Preview <-> My Photo is instantaneous.
 */
class PresetThumbnailQueue {
  private refSmall: PixelBuffer | null = null;
  private refLoadPromise: Promise<boolean> | null = null;
  private refCache = new Map<string, string>(); // key = presetId -> dataURL

  private photoKey = '';
  private photoSmall: PixelBuffer | null = null;
  private photoCache = new Map<string, string>(); // key = `${photoKey}::${presetId}` -> dataURL

  private pending = new Map<string, Array<(url: string) => void>>();
  private queue: Array<{
    mode: PresetPreviewMode;
    cacheKey: string;
    sourceKey: string;
    preset: PresetDefinition;
    lut?: ParsedLut | null;
  }> = [];
  private running = false;
  private readonly maxCache = 360;

  public loadReferenceSource(): Promise<boolean> {
    if (this.refSmall) return Promise.resolve(true);
    if (this.refLoadPromise) return this.refLoadPromise;

    this.refLoadPromise = new Promise<boolean>((resolve) => {
      if (typeof Image === 'undefined') {
        resolve(false);
        return;
      }
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        const small = downscaleToSmallBuffer(img);
        this.refSmall = small;
        this.refLoadPromise = small ? this.refLoadPromise : null;
        resolve(Boolean(small));
      };
      img.onerror = () => {
        this.refLoadPromise = null;
        resolve(false);
      };
      img.src = REFERENCE_ASSET_URL;
    });

    return this.refLoadPromise;
  }

  public isReferenceReady(): boolean {
    return Boolean(this.refSmall);
  }

  public setPhotoSource(sourceId: string, previewData: ImageData): void {
    if (this.photoKey === sourceId && this.photoSmall) return;
    this.photoKey = sourceId;
    this.photoCache.clear();
    // Clear stale queued jobs for old photos while preserving reference jobs
    this.queue = this.queue.filter((j) => j.mode === 'reference');
    this.photoSmall = downscaleToSmallBuffer(previewData);
  }

  public clearPhotoSource(): void {
    this.photoKey = '';
    this.photoSmall = null;
    this.photoCache.clear();
    this.queue = this.queue.filter((j) => j.mode === 'reference');
  }

  public getCached(mode: PresetPreviewMode, presetId: string): string | undefined {
    if (mode === 'reference') {
      return this.refCache.get(presetId);
    }
    if (!this.photoKey) return undefined;
    return this.photoCache.get(`${this.photoKey}::${presetId}`);
  }

  public request(
    mode: PresetPreviewMode,
    preset: PresetDefinition,
    onReady: (dataUrl: string) => void,
    lut?: ParsedLut | null,
  ): void {
    const activeSmall = mode === 'reference' ? this.refSmall : this.photoSmall;
    if (!activeSmall) {
      if (mode === 'reference') {
        void this.loadReferenceSource().then((ok) => {
          if (ok) this.request(mode, preset, onReady, lut);
        });
      }
      return;
    }

    const sourceKey = mode === 'reference' ? 'ref' : this.photoKey;
    const cacheKey = mode === 'reference' ? preset.id : `${this.photoKey}::${preset.id}`;
    const cacheMap = mode === 'reference' ? this.refCache : this.photoCache;
    const hit = cacheMap.get(cacheKey);
    if (hit) {
      onReady(hit);
      return;
    }

    const pendingKey = `${mode}::${cacheKey}`;
    const existing = this.pending.get(pendingKey);
    if (existing) {
      existing.push(onReady);
      return;
    }
    this.pending.set(pendingKey, [onReady]);
    this.queue.push({ mode, cacheKey, sourceKey, preset, lut });
    this.scheduleNext();
  }

  private scheduleNext(): void {
    if (this.running || this.queue.length === 0) return;
    this.running = true;

    const runBatch = () => {
      if (this.queue.length === 0) {
        this.running = false;
        return;
      }

      // Process 4 small (~156px) thumbnails per idle slice for fast visual population
      const batch = this.queue.splice(0, 4);
      for (const job of batch) {
        const src = job.mode === 'reference' ? this.refSmall : this.photoSmall;
        if (!src) continue;
        if (job.mode === 'photo' && job.sourceKey !== this.photoKey) continue;

        const params = applyPresetWithIntensity(
          createDefaultAdjustments(),
          job.preset.adjustments,
          job.preset.defaultIntensity,
        );
        const out = processImageCpu(src, params, {
          skipTransform: true,
          lut: job.lut,
        });
        const c = document.createElement('canvas');
        c.width = out.width;
        c.height = out.height;
        const ctx = c.getContext('2d');
        if (!ctx) continue;
        const imgData = new Uint8ClampedArray(out.data.byteLength);
        imgData.set(out.data);
        ctx.putImageData(new ImageData(imgData, out.width, out.height), 0, 0);
        const url = c.toDataURL('image/webp', 0.74);

        const cacheMap = job.mode === 'reference' ? this.refCache : this.photoCache;
        if (cacheMap.size >= this.maxCache) {
          const oldest = cacheMap.keys().next().value;
          if (oldest) cacheMap.delete(oldest);
        }
        cacheMap.set(job.cacheKey, url);

        const pendingKey = `${job.mode}::${job.cacheKey}`;
        const cbs = this.pending.get(pendingKey) ?? [];
        this.pending.delete(pendingKey);
        for (const cb of cbs) cb(url);
      }

      this.running = false;
      if (this.queue.length > 0) {
        if (typeof requestIdleCallback === 'function') {
          requestIdleCallback(runBatch, { timeout: 50 });
        } else {
          setTimeout(runBatch, 10);
        }
      }
    };

    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(runBatch, { timeout: 50 });
    } else {
      setTimeout(runBatch, 8);
    }
  }
}

export const presetThumbnailQueue = new PresetThumbnailQueue();
