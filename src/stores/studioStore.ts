import { create } from 'zustand';
import { applyPresetWithIntensity, blendAdjustments, syncAdjustmentSections } from '../engine/core/blend';
import {
  cloneAdjustments,
  cloneMasks,
  createDefaultAdjustments,
  createDefaultMask,
  isEqualToBaseline,
  resetAdjustmentSection,
} from '../engine/core/defaults';
import type {
  AdjustmentParams,
  AdjustmentSection,
  BrowserCapabilities,
  CompareMode,
  ExportSettings,
  HistogramData,
  ParsedLut,
  PhotoItem,
  PresetDefinition,
  SelectiveMask,
} from '../engine/core/types';
import { decodeFullResolution, importPhotoFile } from '../codecs/decoder';
import { findPresetById } from '../features/presets';
import { presetThumbnailQueue, type PresetPreviewMode } from '../features/presets/thumbnailQueue';
import type { LoadedAiSession } from '../ai/onnxRuntime';
import {
  generateAiProEditPlan,
  getAiStyleMeta,
  type AiProEditPlan,
  type AiStyleId,
} from '../features/enhancement/aiProEditor';

export interface PhotoAiPlanState {
  plan: AiProEditPlan;
  baseAdjustments: AdjustmentParams;
  intensity: number; // 0..100
  style: AiStyleId;
  modified: boolean;
}

const MAX_HISTORY = 50;

export interface ToastMessage {
  id: string;
  tone: 'info' | 'success' | 'warning' | 'error';
  text: string;
}

export interface StudioState {
  // Temporary session photo library (in-memory only!)
  photos: PhotoItem[];
  activePhotoId: string | null;
  selectedPhotoIds: string[];

  // Import tracking
  importing: boolean;
  importProgress: { current: number; total: number; label: string } | null;
  importAbort: AbortController | null;

  // Presets & LUTs (session-only in memory!)
  customPresets: PresetDefinition[];
  favouritePresetIds: string[];
  recentPresetIds: string[];
  luts: ParsedLut[];
  presetPreviewMode: PresetPreviewMode;

  // Clipboard for copy/paste adjustments
  copiedAdjustments: {
    adjustments: AdjustmentParams;
    activePresetId: string | null;
    presetIntensity: number;
  } | null;

  // Viewport & UI state
  theme: 'dark' | 'light';
  compareMode: CompareMode;
  splitPosition: number; // 0..1
  holdingOriginal: boolean;
  zoom: number; // 0 = fit, >0 = factor (1 = 100%)
  panX: number;
  panY: number;
  activeTool: 'edit' | 'crop' | 'mask' | 'eyedropper';
  activeMaskId: string | null;
  showMaskOverlay: boolean;
  brushSettings: { size: number; hardness: number; opacity: number; flow: number; erase: boolean };
  fullscreen: boolean;
  previewMaxEdge: 1280 | 1600 | 2048;

  // Dialogs & live info
  exportOpen: boolean;
  settingsOpen: boolean;
  histogram: HistogramData | null;
  lastRenderMs: number | null;
  lastBackend: 'webgl2' | 'cpu' | null;
  capabilities: BrowserCapabilities | null;
  offlineReady: boolean;
  updateAvailable: boolean;
  toasts: ToastMessage[];

  // Optional local AI session & companion opt-in
  aiSession: LoadedAiSession | null;
  aiPlansByPhotoId: Record<string, PhotoAiPlanState>;
  aiBatchProgress: { current: number; total: number } | null;
  companionEnabled: boolean;
  companionUrl: string;

  // Export settings
  exportSettings: ExportSettings;

  // Actions
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  setCapabilities: (caps: BrowserCapabilities) => void;
  setOfflineReady: (ready: boolean) => void;
  setUpdateAvailable: (available: boolean) => void;
  setTheme: (theme: 'dark' | 'light') => void;
  setPreviewMaxEdge: (edge: 1280 | 1600 | 2048) => void;

  // Photo import & selection
  importFiles: (files: File[]) => Promise<void>;
  loadSampleReferencePhoto: () => Promise<void>;
  cancelImport: () => void;
  selectPhoto: (id: string) => void;
  toggleSelectPhoto: (id: string, multi?: boolean) => void;
  selectAllPhotos: () => void;
  clearSelection: () => void;
  stepPhoto: (delta: -1 | 1) => void;
  removePhoto: (id: string) => void;
  replacePhotoPreview: (id: string, newPreview: ImageData) => void;

  // Editing & non-destructive history
  updateAdjustments: (
    updater: (prev: AdjustmentParams) => AdjustmentParams,
    options?: { recordHistory?: boolean; label?: string },
  ) => void;
  commitHistorySnapshot: (label?: string) => void;
  undo: () => void;
  redo: () => void;
  resetSection: (section: AdjustmentSection) => void;
  resetActivePhoto: () => void;
  resetSelectedPhotos: () => void;

  // Presets & LUTs
  setPresetPreviewMode: (mode: PresetPreviewMode) => void;
  applyPreset: (presetId: string, intensity?: number) => void;
  setPresetIntensity: (intensity: number) => void;
  applyPresetToSelected: (presetId: string, intensity?: number) => void;
  toggleFavouritePreset: (presetId: string) => void;
  saveCustomPreset: (preset: PresetDefinition) => void;
  renameCustomPreset: (id: string, name: string) => void;
  duplicateCustomPreset: (id: string) => void;
  deleteCustomPreset: (id: string) => void;
  importCustomPresets: (presets: PresetDefinition[]) => void;
  addLut: (lut: ParsedLut) => void;
  removeLut: (id: string) => void;

  // Copy / Paste / Sync
  copyAdjustments: () => void;
  pasteAdjustments: (toSelected?: boolean) => void;
  syncSelectedAdjustments: (sections: AdjustmentSection[]) => void;

  // Selective Masks
  addMask: (type: SelectiveMask['type']) => void;
  duplicateMask: (id: string) => void;
  deleteMask: (id: string) => void;
  updateMask: (id: string, updater: (prev: SelectiveMask) => SelectiveMask, recordHistory?: boolean) => void;
  setActiveMaskId: (id: string | null) => void;
  setShowMaskOverlay: (show: boolean) => void;
  setBrushSettings: (patch: Partial<StudioState['brushSettings']>) => void;

  // Viewport & UI actions
  setCompareMode: (mode: CompareMode) => void;
  setSplitPosition: (pos: number) => void;
  setHoldingOriginal: (hold: boolean) => void;
  setZoom: (zoom: number) => void;
  setPan: (x: number, y: number) => void;
  resetView: () => void;
  setActiveTool: (tool: StudioState['activeTool']) => void;
  setFullscreen: (fs: boolean) => void;
  setExportOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setHistogram: (h: HistogramData | null) => void;
  setRenderStats: (ms: number, backend: 'webgl2' | 'cpu') => void;
  updateExportSettings: (patch: Partial<ExportSettings>) => void;
  updatePhotoBatchStatus: (
    id: string,
    status: PhotoItem['batchStatus'],
    error?: string,
    exported?: { sizeBytes: number; width: number; height: number },
  ) => void;

  // AI & Companion
  setAiSession: (session: LoadedAiSession | null) => void;
  runAiProEdit: (style?: AiStyleId) => void;
  setAiProStyle: (style: AiStyleId) => void;
  setAiProIntensity: (intensity: number) => void;
  applyAiProEditToSelected: (style?: AiStyleId) => Promise<void>;
  setCompanionConfig: (enabled: boolean, url?: string) => void;

  // Privacy session wipe
  clearSession: () => Promise<void>;

  // Helper
  hasUnsavedEdits: () => boolean;
}

const DEFAULT_EXPORT_SETTINGS: ExportSettings = {
  mode: 'original',
  format: 'image/jpeg',
  quality: 92,
  socialTemplate: 'ig-square',
  customWidth: null,
  customHeight: null,
  maintainAspect: true,
  targetSizeKB: 500,
  metadataMode: 'strip-gps',
  backgroundColor: '#ffffff',
  filenameTemplate: '{name}_{preset}',
  outputSharpening: 0,
  watermark: {
    enabled: false,
    type: 'text',
    text: '',
    fontSize: 3.2,
    color: '#ffffff',
    imageDataUrl: null,
    opacity: 65,
    scale: 18,
    position: 'bottom-right',
    margin: 4,
  },
};

function makeSnapshot(photo: PhotoItem, label: string) {
  return {
    adjustments: cloneAdjustments(photo.adjustments),
    masks: cloneMasks(photo.masks),
    activePresetId: photo.activePresetId,
    presetIntensity: photo.presetIntensity,
    label,
  };
}

export const useStudioStore = create<StudioState>((set, get) => ({
  photos: [],
  activePhotoId: null,
  selectedPhotoIds: [],
  importing: false,
  importProgress: null,
  importAbort: null,
  customPresets: [],
  favouritePresetIds: [],
  recentPresetIds: [],
  luts: [],
  presetPreviewMode: 'reference',
  copiedAdjustments: null,
  theme: 'dark',
  compareMode: 'edited',
  splitPosition: 0.5,
  holdingOriginal: false,
  zoom: 0,
  panX: 0,
  panY: 0,
  activeTool: 'edit',
  activeMaskId: null,
  showMaskOverlay: false,
  brushSettings: { size: 0.06, hardness: 0.45, opacity: 0.9, flow: 0.85, erase: false },
  fullscreen: false,
  previewMaxEdge: 1600,
  exportOpen: false,
  settingsOpen: false,
  histogram: null,
  lastRenderMs: null,
  lastBackend: null,
  capabilities: null,
  offlineReady: false,
  updateAvailable: false,
  toasts: [],
  aiSession: null,
  aiPlansByPhotoId: {},
  aiBatchProgress: null,
  companionEnabled: false,
  companionUrl: 'http://127.0.0.1:8765',
  exportSettings: structuredClone(DEFAULT_EXPORT_SETTINGS),

  pushToast: (text, tone = 'info') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-4), { id, tone, text }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, tone === 'error' ? 7000 : 4200);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  setCapabilities: (capabilities) => set({ capabilities }),
  setOfflineReady: (offlineReady) => set({ offlineReady }),
  setUpdateAvailable: (updateAvailable) => set({ updateAvailable }),
  setTheme: (theme) => {
    if (typeof document !== 'undefined') document.documentElement.dataset.theme = theme;
    set({ theme });
  },
  setPreviewMaxEdge: (previewMaxEdge) => set({ previewMaxEdge }),

  importFiles: async (files) => {
    if (!files.length) return;
    const prevAbort = get().importAbort;
    prevAbort?.abort();
    const controller = new AbortController();
    set({
      importing: true,
      importAbort: controller,
      importProgress: { current: 0, total: files.length, label: 'Starting import…' },
    });

    const existingHashes = new Set(get().photos.map((p) => p.fileHash));
    const added: PhotoItem[] = [];
    let skippedDupes = 0;
    let failedCount = 0;
    const previewMaxEdge = get().previewMaxEdge;

    for (let i = 0; i < files.length; i++) {
      if (controller.signal.aborted) break;
      const file = files[i]!;
      set({
        importProgress: { current: i + 1, total: files.length, label: `Importing ${file.name}…` },
      });
      try {
        const decoded = await importPhotoFile(file, {
          previewMaxEdge,
          signal: controller.signal,
          onProgress: (stage) => {
            set({
              importProgress: { current: i + 1, total: files.length, label: `${file.name}: ${stage}` },
            });
          },
        });
        if (existingHashes.has(decoded.fileHash)) {
          skippedDupes++;
          if (decoded.thumbnailUrl) URL.revokeObjectURL(decoded.thumbnailUrl);
          continue;
        }
        existingHashes.add(decoded.fileHash);
        const id = `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        added.push({
          id,
          name: decoded.name,
          originalFile: decoded.file,
          fileSize: decoded.fileSize,
          fileHash: decoded.fileHash,
          format: decoded.format,
          mimeType: decoded.mimeType,
          width: decoded.width,
          height: decoded.height,
          hasAlpha: decoded.hasAlpha,
          isAnimatedFirstFrame: decoded.isAnimatedFirstFrame,
          exif: decoded.exif,
          warnings: decoded.warnings,
          thumbnailUrl: decoded.thumbnailUrl,
          previewData: decoded.previewData,
          adjustments: createDefaultAdjustments(),
          masks: [],
          activePresetId: null,
          presetIntensity: 100,
          historyPast: [],
          historyFuture: [],
          edited: false,
          batchStatus: 'idle',
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') break;
        failedCount++;
        get().pushToast(err instanceof Error ? err.message : `Failed to import ${file.name}`, 'error');
      }
    }

    set((s) => {
      const photos = [...s.photos, ...added];
      const nextActive = s.activePhotoId ?? added[0]?.id ?? null;
      const nextSelected = s.selectedPhotoIds.length > 0 ? s.selectedPhotoIds : nextActive ? [nextActive] : [];
      return {
        photos,
        activePhotoId: nextActive,
        selectedPhotoIds: nextSelected,
        importing: false,
        importProgress: null,
        importAbort: null,
      };
    });

    if (added.length > 0) {
      const warnCount = added.filter((a) => a.warnings.length > 0).length;
      get().pushToast(
        `Loaded ${added.length} photo${added.length > 1 ? 's' : ''}${skippedDupes ? ` (${skippedDupes} duplicate skipped)` : ''}${warnCount ? ` — ${warnCount} with advisory note` : ''}.`,
        'success',
      );
      if (added[0]!.warnings[0]) {
        get().pushToast(added[0]!.warnings[0], 'warning');
      }
    } else if (skippedDupes > 0 && failedCount === 0) {
      get().pushToast(`Skipped ${skippedDupes} duplicate image${skippedDupes > 1 ? 's' : ''}.`, 'warning');
    }
  },

  loadSampleReferencePhoto: async () => {
    try {
      const res = await fetch('./assets/preset-reference.jpg');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const file = new File([blob], 'studio-reference-sample.jpg', {
        type: blob.type || 'image/jpeg',
      });
      await get().importFiles([file]);
    } catch (err) {
      get().pushToast(
        err instanceof Error ? `Could not load sample photo: ${err.message}` : 'Could not load sample photo.',
        'error',
      );
    }
  },

  setPresetPreviewMode: (presetPreviewMode) => set({ presetPreviewMode }),

  cancelImport: () => {
    get().importAbort?.abort();
    set({ importing: false, importProgress: null, importAbort: null });
    get().pushToast('Import cancelled.', 'info');
  },

  selectPhoto: (id) =>
    set((s) => ({
      activePhotoId: id,
      selectedPhotoIds: [id],
      activeMaskId: s.photos.find((p) => p.id === id)?.masks[0]?.id ?? null,
      zoom: 0,
      panX: 0,
      panY: 0,
    })),

  toggleSelectPhoto: (id, multi = true) =>
    set((s) => {
      if (!multi) return { activePhotoId: id, selectedPhotoIds: [id] };
      const exists = s.selectedPhotoIds.includes(id);
      const next = exists
        ? s.selectedPhotoIds.filter((x) => x !== id)
        : [...s.selectedPhotoIds, id];
      return {
        activePhotoId: id,
        selectedPhotoIds: next.length > 0 ? next : [id],
      };
    }),

  selectAllPhotos: () => set((s) => ({ selectedPhotoIds: s.photos.map((p) => p.id) })),
  clearSelection: () =>
    set((s) => ({ selectedPhotoIds: s.activePhotoId ? [s.activePhotoId] : [] })),

  stepPhoto: (delta) => {
    const s = get();
    if (!s.photos.length) return;
    const idx = s.photos.findIndex((p) => p.id === s.activePhotoId);
    const nextIdx = (idx + delta + s.photos.length) % s.photos.length;
    get().selectPhoto(s.photos[nextIdx]!.id);
  },

  removePhoto: (id) =>
    set((s) => {
      const target = s.photos.find((p) => p.id === id);
      if (target?.thumbnailUrl) URL.revokeObjectURL(target.thumbnailUrl);
      const photos = s.photos.filter((p) => p.id !== id);
      const selectedPhotoIds = s.selectedPhotoIds.filter((x) => x !== id);
      const activePhotoId =
        s.activePhotoId === id ? photos[0]?.id ?? null : s.activePhotoId;
      if (!activePhotoId) presetThumbnailQueue.clearPhotoSource();
      const nextAiPlans = { ...s.aiPlansByPhotoId };
      delete nextAiPlans[id];
      return {
        photos,
        activePhotoId,
        selectedPhotoIds: selectedPhotoIds.length ? selectedPhotoIds : activePhotoId ? [activePhotoId] : [],
        histogram: activePhotoId ? s.histogram : null,
        aiPlansByPhotoId: nextAiPlans,
      };
    }),

  replacePhotoPreview: (id, newPreview) =>
    set((s) => ({
      photos: s.photos.map((p) => (p.id === id ? { ...p, previewData: newPreview, edited: true } : p)),
    })),

  updateAdjustments: (updater, options = {}) =>
    set((s) => {
      const { recordHistory = false, label = 'Adjustment' } = options;
      const photos = s.photos.map((p) => {
        if (p.id !== s.activePhotoId) return p;
        const nextAdj = updater(p.adjustments);
        const past = recordHistory
          ? [...p.historyPast.slice(-(MAX_HISTORY - 1)), makeSnapshot(p, label)]
          : p.historyPast;
        return {
          ...p,
          adjustments: nextAdj,
          historyPast: past,
          historyFuture: recordHistory ? [] : p.historyFuture,
          edited: !isEqualToBaseline(nextAdj) || p.masks.length > 0,
        };
      });
      const existingPlan = s.activePhotoId ? s.aiPlansByPhotoId[s.activePhotoId] : undefined;
      if (existingPlan && !existingPlan.modified && s.activePhotoId) {
        return {
          photos,
          aiPlansByPhotoId: {
            ...s.aiPlansByPhotoId,
            [s.activePhotoId]: { ...existingPlan, modified: true },
          },
        };
      }
      return { photos };
    }),

  commitHistorySnapshot: (label = 'Edit') =>
    set((s) => ({
      photos: s.photos.map((p) =>
        p.id === s.activePhotoId
          ? {
              ...p,
              historyPast: [...p.historyPast.slice(-(MAX_HISTORY - 1)), makeSnapshot(p, label)],
              historyFuture: [],
            }
          : p,
      ),
    })),

  undo: () =>
    set((s) => {
      const nextAiPlans = { ...s.aiPlansByPhotoId };
      if (s.activePhotoId) delete nextAiPlans[s.activePhotoId];
      return {
        aiPlansByPhotoId: nextAiPlans,
        photos: s.photos.map((p) => {
          if (p.id !== s.activePhotoId || p.historyPast.length === 0) return p;
          const prev = p.historyPast[p.historyPast.length - 1]!;
          const past = p.historyPast.slice(0, -1);
          const future = [makeSnapshot(p, prev.label), ...p.historyFuture].slice(0, MAX_HISTORY);
          return {
            ...p,
            adjustments: prev.adjustments,
            masks: prev.masks,
            activePresetId: prev.activePresetId,
            presetIntensity: prev.presetIntensity,
            historyPast: past,
            historyFuture: future,
            edited: !isEqualToBaseline(prev.adjustments) || prev.masks.length > 0,
          };
        }),
      };
    }),

  redo: () =>
    set((s) => {
      const nextAiPlans = { ...s.aiPlansByPhotoId };
      if (s.activePhotoId) delete nextAiPlans[s.activePhotoId];
      return {
        aiPlansByPhotoId: nextAiPlans,
        photos: s.photos.map((p) => {
          if (p.id !== s.activePhotoId || p.historyFuture.length === 0) return p;
          const next = p.historyFuture[0]!;
          const future = p.historyFuture.slice(1);
          const past = [...p.historyPast, makeSnapshot(p, next.label)].slice(-MAX_HISTORY);
          return {
            ...p,
            adjustments: next.adjustments,
            masks: next.masks,
            activePresetId: next.activePresetId,
            presetIntensity: next.presetIntensity,
            historyPast: past,
            historyFuture: future,
            edited: !isEqualToBaseline(next.adjustments) || next.masks.length > 0,
          };
        }),
      };
    }),

  resetSection: (section) => {
    get().updateAdjustments((prev) => resetAdjustmentSection(prev, section), {
      recordHistory: true,
      label: `Reset ${section}`,
    });
  },

  resetActivePhoto: () =>
    set((s) => {
      const nextAiPlans = { ...s.aiPlansByPhotoId };
      if (s.activePhotoId) delete nextAiPlans[s.activePhotoId];
      return {
        aiPlansByPhotoId: nextAiPlans,
        photos: s.photos.map((p) => {
          if (p.id !== s.activePhotoId) return p;
          return {
            ...p,
            historyPast: [...p.historyPast.slice(-(MAX_HISTORY - 1)), makeSnapshot(p, 'Reset All')],
            historyFuture: [],
            adjustments: createDefaultAdjustments(),
            masks: [],
            activePresetId: null,
            presetIntensity: 100,
            edited: false,
          };
        }),
        activeMaskId: null,
      };
    }),

  resetSelectedPhotos: () =>
    set((s) => {
      const nextAiPlans = { ...s.aiPlansByPhotoId };
      for (const id of s.selectedPhotoIds) delete nextAiPlans[id];
      return {
        aiPlansByPhotoId: nextAiPlans,
        photos: s.photos.map((p) => {
          if (!s.selectedPhotoIds.includes(p.id)) return p;
          return {
            ...p,
            historyPast: [...p.historyPast.slice(-(MAX_HISTORY - 1)), makeSnapshot(p, 'Batch Reset')],
            historyFuture: [],
            adjustments: createDefaultAdjustments(),
            masks: [],
            activePresetId: null,
            presetIntensity: 100,
            edited: false,
          };
        }),
      };
    }),

  applyPreset: (presetId, intensity) => {
    const s = get();
    const preset = findPresetById(presetId, s.customPresets);
    if (!preset || !s.activePhotoId) return;
    const effIntensity = intensity ?? preset.defaultIntensity;
    set((prev) => {
      const nextAiPlans = { ...prev.aiPlansByPhotoId };
      if (prev.activePhotoId) delete nextAiPlans[prev.activePhotoId];
      return {
        aiPlansByPhotoId: nextAiPlans,
        recentPresetIds: [presetId, ...prev.recentPresetIds.filter((id) => id !== presetId)].slice(0, 16),
        photos: prev.photos.map((p) => {
          if (p.id !== prev.activePhotoId) return p;
          const nextAdj = applyPresetWithIntensity(p.adjustments, preset.adjustments, effIntensity);
          return {
            ...p,
            historyPast: [...p.historyPast.slice(-(MAX_HISTORY - 1)), makeSnapshot(p, `Preset: ${preset.name}`)],
            historyFuture: [],
            adjustments: nextAdj,
            activePresetId: presetId,
            presetIntensity: effIntensity,
            edited: !isEqualToBaseline(nextAdj) || p.masks.length > 0,
          };
        }),
      };
    });
  },

  setPresetIntensity: (intensity) => {
    const s = get();
    const active = s.photos.find((p) => p.id === s.activePhotoId);
    if (!active?.activePresetId) return;
    const preset = findPresetById(active.activePresetId, s.customPresets);
    if (!preset) return;
    const clamped = Math.max(0, Math.min(100, intensity));
    set((prev) => ({
      photos: prev.photos.map((p) => {
        if (p.id !== prev.activePhotoId) return p;
        const nextAdj = applyPresetWithIntensity(p.adjustments, preset.adjustments, clamped);
        return {
          ...p,
          adjustments: nextAdj,
          presetIntensity: clamped,
          edited: !isEqualToBaseline(nextAdj) || p.masks.length > 0,
        };
      }),
    }));
  },

  applyPresetToSelected: (presetId, intensity) => {
    const s = get();
    const preset = findPresetById(presetId, s.customPresets);
    if (!preset || s.selectedPhotoIds.length === 0) return;
    const effIntensity = intensity ?? preset.defaultIntensity;
    set((prev) => ({
      photos: prev.photos.map((p) => {
        if (!prev.selectedPhotoIds.includes(p.id)) return p;
        const nextAdj = applyPresetWithIntensity(p.adjustments, preset.adjustments, effIntensity);
        return {
          ...p,
          historyPast: [...p.historyPast.slice(-(MAX_HISTORY - 1)), makeSnapshot(p, `Batch: ${preset.name}`)],
          historyFuture: [],
          adjustments: nextAdj,
          activePresetId: presetId,
          presetIntensity: effIntensity,
          edited: !isEqualToBaseline(nextAdj) || p.masks.length > 0,
        };
      }),
    }));
    get().pushToast(
      `Applied "${preset.name}" to ${s.selectedPhotoIds.length} photo${s.selectedPhotoIds.length > 1 ? 's' : ''}.`,
      'success',
    );
  },

  toggleFavouritePreset: (presetId) =>
    set((s) => ({
      favouritePresetIds: s.favouritePresetIds.includes(presetId)
        ? s.favouritePresetIds.filter((id) => id !== presetId)
        : [...s.favouritePresetIds, presetId],
    })),

  saveCustomPreset: (preset) => {
    set((s) => ({ customPresets: [{ ...preset, isCustom: true }, ...s.customPresets] }));
    get().pushToast(`Saved custom preset "${preset.name}" for this session.`, 'success');
  },

  renameCustomPreset: (id, name) =>
    set((s) => ({
      customPresets: s.customPresets.map((p) => (p.id === id ? { ...p, name: name.trim() || p.name } : p)),
    })),

  duplicateCustomPreset: (id) =>
    set((s) => {
      const target = s.customPresets.find((p) => p.id === id);
      if (!target) return s;
      const copy: PresetDefinition = {
        ...structuredClone(target),
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: `${target.name} Copy`,
        isCustom: true,
      };
      return { customPresets: [copy, ...s.customPresets] };
    }),

  deleteCustomPreset: (id) =>
    set((s) => ({
      customPresets: s.customPresets.filter((p) => p.id !== id),
      favouritePresetIds: s.favouritePresetIds.filter((x) => x !== id),
    })),

  importCustomPresets: (presets) => {
    set((s) => ({ customPresets: [...presets.map((p) => ({ ...p, isCustom: true })), ...s.customPresets] }));
    get().pushToast(`Imported ${presets.length} custom preset${presets.length > 1 ? 's' : ''}.`, 'success');
  },

  addLut: (lut) => {
    set((s) => ({ luts: [lut, ...s.luts] }));
    get().pushToast(`Loaded ${lut.type} LUT "${lut.name}" (${lut.size}${lut.type === '3D' ? `³` : ''}).`, 'success');
  },

  removeLut: (id) =>
    set((s) => ({
      luts: s.luts.filter((l) => l.id !== id),
      photos: s.photos.map((p) =>
        p.adjustments.lut.id === id
          ? { ...p, adjustments: { ...p.adjustments, lut: { id: null, intensity: 100 } } }
          : p,
      ),
    })),

  copyAdjustments: () => {
    const active = get().photos.find((p) => p.id === get().activePhotoId);
    if (!active) return;
    set({
      copiedAdjustments: {
        adjustments: cloneAdjustments(active.adjustments),
        activePresetId: active.activePresetId,
        presetIntensity: active.presetIntensity,
      },
    });
    get().pushToast('Copied edit adjustments.', 'info');
  },

  pasteAdjustments: (toSelected = false) => {
    const s = get();
    if (!s.copiedAdjustments) {
      get().pushToast('No copied adjustments yet.', 'warning');
      return;
    }
    const targetIds = toSelected ? s.selectedPhotoIds : s.activePhotoId ? [s.activePhotoId] : [];
    set((prev) => {
      const nextAiPlans = { ...prev.aiPlansByPhotoId };
      for (const id of targetIds) delete nextAiPlans[id];
      return {
        aiPlansByPhotoId: nextAiPlans,
        photos: prev.photos.map((p) => {
          if (!targetIds.includes(p.id)) return p;
          const pasted = cloneAdjustments(prev.copiedAdjustments!.adjustments);
          // Preserve each target photo's non-destructive crop/geometry
          pasted.transform = structuredClone(p.adjustments.transform);
          return {
            ...p,
            historyPast: [...p.historyPast.slice(-(MAX_HISTORY - 1)), makeSnapshot(p, 'Paste Adjustments')],
            historyFuture: [],
            adjustments: pasted,
            activePresetId: prev.copiedAdjustments!.activePresetId,
            presetIntensity: prev.copiedAdjustments!.presetIntensity,
            edited: !isEqualToBaseline(pasted) || p.masks.length > 0,
          };
        }),
      };
    });
    get().pushToast(`Pasted adjustments to ${targetIds.length} photo${targetIds.length > 1 ? 's' : ''}.`, 'success');
  },

  syncSelectedAdjustments: (sections) => {
    const s = get();
    const active = s.photos.find((p) => p.id === s.activePhotoId);
    if (!active || s.selectedPhotoIds.length < 2) return;
    set((prev) => ({
      photos: prev.photos.map((p) => {
        if (p.id === active.id || !prev.selectedPhotoIds.includes(p.id)) return p;
        const synced = syncAdjustmentSections(active.adjustments, p.adjustments, sections);
        return {
          ...p,
          historyPast: [...p.historyPast.slice(-(MAX_HISTORY - 1)), makeSnapshot(p, 'Sync Adjustments')],
          historyFuture: [],
          adjustments: synced,
          edited: !isEqualToBaseline(synced) || p.masks.length > 0,
        };
      }),
    }));
    get().pushToast(`Synchronized selected adjustments across ${s.selectedPhotoIds.length} photos.`, 'success');
  },

  addMask: (type) =>
    set((s) => {
      const id = `mask-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const labelMap: Record<SelectiveMask['type'], string> = {
        brush: 'Brush Mask',
        linear: 'Linear Gradient',
        radial: 'Radial Gradient',
        colourRange: 'Colour Range',
        luminanceRange: 'Luminance Range',
      };
      const photos = s.photos.map((p) => {
        if (p.id !== s.activePhotoId) return p;
        const mask = createDefaultMask(id, type, `${labelMap[type]} ${p.masks.length + 1}`);
        return {
          ...p,
          historyPast: [...p.historyPast.slice(-(MAX_HISTORY - 1)), makeSnapshot(p, `Add ${labelMap[type]}`)],
          historyFuture: [],
          masks: [...p.masks, mask],
          edited: true,
        };
      });
      return { photos, activeMaskId: id, showMaskOverlay: true, activeTool: type === 'brush' ? 'mask' : s.activeTool };
    }),

  duplicateMask: (id) =>
    set((s) => {
      let newId: string | null = null;
      const photos = s.photos.map((p) => {
        if (p.id !== s.activePhotoId) return p;
        const src = p.masks.find((m) => m.id === id);
        if (!src) return p;
        newId = `mask-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const copy: SelectiveMask = { ...structuredClone(src), id: newId, name: `${src.name} Copy` };
        return {
          ...p,
          historyPast: [...p.historyPast.slice(-(MAX_HISTORY - 1)), makeSnapshot(p, 'Duplicate Mask')],
          historyFuture: [],
          masks: [...p.masks, copy],
        };
      });
      return { photos, activeMaskId: newId ?? s.activeMaskId };
    }),

  deleteMask: (id) =>
    set((s) => ({
      photos: s.photos.map((p) =>
        p.id === s.activePhotoId
          ? {
              ...p,
              historyPast: [...p.historyPast.slice(-(MAX_HISTORY - 1)), makeSnapshot(p, 'Delete Mask')],
              historyFuture: [],
              masks: p.masks.filter((m) => m.id !== id),
            }
          : p,
      ),
      activeMaskId: s.activeMaskId === id ? null : s.activeMaskId,
    })),

  updateMask: (id, updater, recordHistory = false) =>
    set((s) => ({
      photos: s.photos.map((p) => {
        if (p.id !== s.activePhotoId) return p;
        return {
          ...p,
          historyPast: recordHistory
            ? [...p.historyPast.slice(-(MAX_HISTORY - 1)), makeSnapshot(p, 'Edit Mask')]
            : p.historyPast,
          masks: p.masks.map((m) => (m.id === id ? updater(m) : m)),
          edited: true,
        };
      }),
    })),

  setActiveMaskId: (activeMaskId) => set({ activeMaskId }),
  setShowMaskOverlay: (showMaskOverlay) => set({ showMaskOverlay }),
  setBrushSettings: (patch) => set((s) => ({ brushSettings: { ...s.brushSettings, ...patch } })),

  setCompareMode: (compareMode) => set({ compareMode }),
  setSplitPosition: (splitPosition) => set({ splitPosition: Math.max(0.02, Math.min(0.98, splitPosition)) }),
  setHoldingOriginal: (holdingOriginal) => set({ holdingOriginal }),
  setZoom: (zoom) => set({ zoom: zoom === 0 ? 0 : Math.max(0.1, Math.min(8, zoom)) }),
  setPan: (panX, panY) => set({ panX, panY }),
  resetView: () => set({ zoom: 0, panX: 0, panY: 0 }),
  setActiveTool: (activeTool) => set({ activeTool }),
  setFullscreen: (fullscreen) => set({ fullscreen }),
  setExportOpen: (exportOpen) => set({ exportOpen }),
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
  setHistogram: (histogram) => set({ histogram }),
  setRenderStats: (lastRenderMs, lastBackend) => set({ lastRenderMs, lastBackend }),
  updateExportSettings: (patch) =>
    set((s) => ({
      exportSettings: {
        ...s.exportSettings,
        ...patch,
        watermark: patch.watermark ? { ...s.exportSettings.watermark, ...patch.watermark } : s.exportSettings.watermark,
      },
    })),

  updatePhotoBatchStatus: (id, batchStatus, batchError, exported) =>
    set((s) => ({
      photos: s.photos.map((p) =>
        p.id === id
          ? {
              ...p,
              batchStatus,
              batchError,
              lastExportSizeBytes: exported?.sizeBytes ?? p.lastExportSizeBytes,
              lastExportDimensions: exported
                ? { width: exported.width, height: exported.height }
                : p.lastExportDimensions,
            }
          : p,
      ),
    })),

  setAiSession: (aiSession) => {
    const prev = get().aiSession;
    if (prev && prev !== aiSession) {
      void prev.dispose();
    }
    set({ aiSession });
  },

  runAiProEdit: (style = 'natural-pro') => {
    const s = get();
    const active = s.photos.find((p) => p.id === s.activePhotoId);
    if (!active) return;

    const existing = s.aiPlansByPhotoId[active.id];
    const baseAdjustments = existing
      ? cloneAdjustments(existing.baseAdjustments)
      : cloneAdjustments(active.adjustments);
    const plan = generateAiProEditPlan(active.previewData, baseAdjustments, style);
    const styleMeta = getAiStyleMeta(style);
    const blended = blendAdjustments(baseAdjustments, plan.targetAdjustments, styleMeta.defaultIntensity / 100);

    set((prev) => ({
      aiPlansByPhotoId: {
        ...prev.aiPlansByPhotoId,
        [active.id]: {
          plan,
          baseAdjustments,
          intensity: styleMeta.defaultIntensity,
          style,
          modified: false,
        },
      },
      photos: prev.photos.map((p) =>
        p.id === active.id
          ? {
              ...p,
              historyPast: [
                ...p.historyPast.slice(-(MAX_HISTORY - 1)),
                makeSnapshot(p, `AI Pro Edit (${styleMeta.label})`),
              ],
              historyFuture: [],
              adjustments: blended,
              activePresetId: null,
              edited: !isEqualToBaseline(blended) || p.masks.length > 0,
            }
          : p,
      ),
    }));

    get().pushToast(
      `AI Pro Edit (${plan.sceneLabel} · ${styleMeta.label}): ${plan.deltaPills.slice(0, 3).join(', ') || 'balanced'}.`,
      'success',
    );
  },

  setAiProStyle: (style) => {
    const s = get();
    const active = s.photos.find((p) => p.id === s.activePhotoId);
    if (!active) return;
    const existing = s.aiPlansByPhotoId[active.id];
    if (!existing) {
      get().runAiProEdit(style);
      return;
    }

    const baseAdjustments = cloneAdjustments(existing.baseAdjustments);
    const plan = generateAiProEditPlan(active.previewData, baseAdjustments, style);
    const styleMeta = getAiStyleMeta(style);
    const blended = blendAdjustments(baseAdjustments, plan.targetAdjustments, styleMeta.defaultIntensity / 100);

    set((prev) => ({
      aiPlansByPhotoId: {
        ...prev.aiPlansByPhotoId,
        [active.id]: {
          plan,
          baseAdjustments,
          intensity: styleMeta.defaultIntensity,
          style,
          modified: false,
        },
      },
      photos: prev.photos.map((p) =>
        p.id === active.id
          ? {
              ...p,
              historyPast: [
                ...p.historyPast.slice(-(MAX_HISTORY - 1)),
                makeSnapshot(p, `AI Style: ${styleMeta.label}`),
              ],
              historyFuture: [],
              adjustments: blended,
              activePresetId: null,
              edited: !isEqualToBaseline(blended) || p.masks.length > 0,
            }
          : p,
      ),
    }));
  },

  setAiProIntensity: (intensity) => {
    const s = get();
    const activeId = s.activePhotoId;
    if (!activeId) return;
    const existing = s.aiPlansByPhotoId[activeId];
    if (!existing) return;
    const clamped = Math.max(0, Math.min(100, intensity));
    const blended = blendAdjustments(existing.baseAdjustments, existing.plan.targetAdjustments, clamped / 100);

    set((prev) => ({
      aiPlansByPhotoId: {
        ...prev.aiPlansByPhotoId,
        [activeId]: { ...existing, intensity: clamped, modified: false },
      },
      photos: prev.photos.map((p) =>
        p.id === activeId
          ? {
              ...p,
              adjustments: blended,
              edited: !isEqualToBaseline(blended) || p.masks.length > 0,
            }
          : p,
      ),
    }));
  },

  applyAiProEditToSelected: async (style = 'natural-pro') => {
    const s = get();
    const targetIds = s.selectedPhotoIds.filter((id) => s.photos.some((p) => p.id === id));
    if (targetIds.length === 0) return;
    const styleMeta = getAiStyleMeta(style);

    set({ aiBatchProgress: { current: 0, total: targetIds.length } });
    const updates = new Map<string, { planState: PhotoAiPlanState; blended: AdjustmentParams }>();

    for (let i = 0; i < targetIds.length; i++) {
      const id = targetIds[i]!;
      const photo = get().photos.find((p) => p.id === id);
      if (!photo) continue;

      const existing = get().aiPlansByPhotoId[id];
      const baseAdjustments = existing
        ? cloneAdjustments(existing.baseAdjustments)
        : cloneAdjustments(photo.adjustments);
      const plan = generateAiProEditPlan(photo.previewData, baseAdjustments, style);
      const blended = blendAdjustments(baseAdjustments, plan.targetAdjustments, styleMeta.defaultIntensity / 100);

      updates.set(id, {
        planState: {
          plan,
          baseAdjustments,
          intensity: styleMeta.defaultIntensity,
          style,
          modified: false,
        },
        blended,
      });

      set({ aiBatchProgress: { current: i + 1, total: targetIds.length } });
      // Yield every 4 photos so large batch selections never freeze the UI thread
      if ((i + 1) % 4 === 0 && i < targetIds.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }

    set((prev) => {
      const nextAiPlans = { ...prev.aiPlansByPhotoId };
      for (const [id, entry] of updates.entries()) {
        nextAiPlans[id] = entry.planState;
      }
      return {
        aiPlansByPhotoId: nextAiPlans,
        aiBatchProgress: null,
        photos: prev.photos.map((p) => {
          const entry = updates.get(p.id);
          if (!entry) return p;
          return {
            ...p,
            historyPast: [
              ...p.historyPast.slice(-(MAX_HISTORY - 1)),
              makeSnapshot(p, `Batch AI Pro (${styleMeta.label})`),
            ],
            historyFuture: [],
            adjustments: entry.blended,
            activePresetId: null,
            edited: !isEqualToBaseline(entry.blended) || p.masks.length > 0,
          };
        }),
      };
    });

    get().pushToast(
      `Applied tailored AI Pro Edit (${styleMeta.label}) to ${updates.size} photo${updates.size > 1 ? 's' : ''}.`,
      'success',
    );
  },

  setCompanionConfig: (companionEnabled, companionUrl) =>
    set((s) => ({
      companionEnabled,
      companionUrl: companionUrl ?? s.companionUrl,
    })),

  clearSession: async () => {
    const s = get();
    s.importAbort?.abort();
    for (const p of s.photos) {
      if (p.thumbnailUrl) URL.revokeObjectURL(p.thumbnailUrl);
    }
    presetThumbnailQueue.clearPhotoSource();
    if (s.aiSession) {
      try {
        await s.aiSession.dispose();
      } catch {
        // ignore
      }
    }
    set({
      photos: [],
      activePhotoId: null,
      selectedPhotoIds: [],
      importing: false,
      importProgress: null,
      importAbort: null,
      customPresets: [],
      favouritePresetIds: [],
      recentPresetIds: [],
      luts: [],
      copiedAdjustments: null,
      activeMaskId: null,
      showMaskOverlay: false,
      histogram: null,
      aiSession: null,
      aiPlansByPhotoId: {},
      aiBatchProgress: null,
      zoom: 0,
      panX: 0,
      panY: 0,
      compareMode: 'edited',
      activeTool: 'edit',
    });
    get().pushToast('Session cleared — all in-memory photos, URLs, and AI sessions released.', 'success');
  },

  hasUnsavedEdits: () => get().photos.some((p) => p.edited),
}));

// Expose decodeFullResolution helper for export pipeline consumers
export { decodeFullResolution };
