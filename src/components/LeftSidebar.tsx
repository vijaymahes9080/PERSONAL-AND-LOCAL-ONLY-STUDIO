import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  Heart,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ALL_PRESET_CATEGORIES,
  BEST_OF_BEST_PRESETS,
  BUILT_IN_PRESETS,
  PRESET_COLLECTIONS,
  findPresetById,
  getPresetCollectionCode,
} from '../features/presets';
import {
  exportPresetCollectionJson,
  exportSinglePresetJson,
  extractPartialFromAdjustments,
  importPresetsFromFile,
} from '../features/presets/presetIO';
import { presetThumbnailQueue, type PresetPreviewMode } from '../features/presets/thumbnailQueue';
import type { PresetDefinition } from '../engine/core/types';
import { parseCubeLut } from '../utils/lutParser';
import { useStudioStore } from '../stores/studioStore';
import { SliderControl } from './SliderControl';

const PresetTile: React.FC<{
  preset: PresetDefinition;
  collectionBadge: string;
  isActive: boolean;
  isFav: boolean;
  previewMode: PresetPreviewMode;
  refReady: boolean;
  hasPhoto: boolean;
  sourceKey: string;
  onApply: () => void;
  onFav: () => void;
  customActions?: React.ReactNode;
}> = ({
  preset,
  collectionBadge,
  isActive,
  isFav,
  previewMode,
  refReady,
  hasPhoto,
  sourceKey,
  onApply,
  onFav,
  customActions,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [thumbEntry, setThumbEntry] = useState<{ key: string; url: string } | null>(null);
  const canRender = previewMode === 'reference' ? refReady : hasPhoto;
  const cacheKey = `${previewMode}::${previewMode === 'reference' ? 'ref' : sourceKey}::${preset.id}`;
  const thumb = canRender
    ? presetThumbnailQueue.getCached(previewMode, preset.id) ??
      (thumbEntry?.key === cacheKey ? thumbEntry.url : null)
    : null;

  useEffect(() => {
    if (!canRender) return;
    if (presetThumbnailQueue.getCached(previewMode, preset.id)) return;
    const el = ref.current;
    if (!el) return;

    let cancelled = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          presetThumbnailQueue.request(previewMode, preset, (url) => {
            if (!cancelled) setThumbEntry({ key: cacheKey, url });
          });
        }
      },
      { rootMargin: '160px' },
    );
    observer.observe(el);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [preset, previewMode, canRender, cacheKey]);

  return (
    <div
      ref={ref}
      className={`group relative overflow-hidden rounded-lg border shadow-[var(--shadow-sm)] transition duration-150 ${
        isActive
          ? 'border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]/35'
          : 'border-[var(--border-subtle)] bg-[var(--bg-panel)] hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-md)]'
      }`}
    >
      <button
        type="button"
        onClick={onApply}
        className="block w-full text-left"
        title={preset.description}
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--bg-elevated)]">
          {thumb ? (
            <img
              src={thumb}
              alt={`${preset.name} preset preview`}
              className="h-full w-full object-cover transition duration-200 group-hover:scale-[1.04]"
              draggable={false}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center px-1 text-center text-[9px] text-[var(--text-muted)]">
              {canRender ? 'Rendering…' : 'Loading…'}
            </div>
          )}
          <span className="pointer-events-none absolute left-1 top-1 rounded bg-black/60 px-1 py-0.25 text-[8px] font-semibold tracking-wider text-white/90 opacity-0 transition group-hover:opacity-100">
            {collectionBadge}
          </span>
        </div>
        <div className="flex items-center justify-between gap-1 px-1.5 py-1">
          <span className="truncate text-[10.5px] font-medium text-[var(--text-primary)]">
            {preset.name}
          </span>
        </div>
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onFav();
        }}
        aria-label={isFav ? `Remove ${preset.name} from favourites` : `Favourite ${preset.name}`}
        className={`absolute right-1 top-1 rounded-full bg-black/55 p-1 transition ${
          isFav ? 'text-[#f87171] opacity-100' : 'text-white/80 opacity-0 group-hover:opacity-100'
        }`}
      >
        <Heart className="h-2.5 w-2.5" fill={isFav ? 'currentColor' : 'none'} />
      </button>

      {customActions ? (
        <div className="flex items-center justify-end gap-0.5 border-t border-[var(--border-subtle)] px-1 py-0.5">
          {customActions}
        </div>
      ) : null}
    </div>
  );
};

export const LeftSidebar: React.FC<{ onCloseMobile?: () => void }> = ({ onCloseMobile }) => {
  const [tab, setTab] = useState<'best' | 'presets' | 'favs' | 'recent' | 'custom' | 'luts'>('best');
  const [collection, setCollection] = useState<string>('All');
  const [category, setCategory] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [saveName, setSaveName] = useState('');
  const [showSaveBox, setShowSaveBox] = useState(false);
  const [refReady, setRefReady] = useState(() => presetThumbnailQueue.isReferenceReady());

  const importPresetRef = useRef<HTMLInputElement | null>(null);
  const importLutRef = useRef<HTMLInputElement | null>(null);

  const photos = useStudioStore((s) => s.photos);
  const activePhotoId = useStudioStore((s) => s.activePhotoId);
  const activePhoto = photos.find((p) => p.id === activePhotoId) ?? null;
  const customPresets = useStudioStore((s) => s.customPresets);
  const favouritePresetIds = useStudioStore((s) => s.favouritePresetIds);
  const recentPresetIds = useStudioStore((s) => s.recentPresetIds);
  const luts = useStudioStore((s) => s.luts);
  const presetPreviewMode = useStudioStore((s) => s.presetPreviewMode);
  const setPresetPreviewMode = useStudioStore((s) => s.setPresetPreviewMode);

  const applyPreset = useStudioStore((s) => s.applyPreset);
  const setPresetIntensity = useStudioStore((s) => s.setPresetIntensity);
  const toggleFavouritePreset = useStudioStore((s) => s.toggleFavouritePreset);
  const saveCustomPreset = useStudioStore((s) => s.saveCustomPreset);
  const renameCustomPreset = useStudioStore((s) => s.renameCustomPreset);
  const duplicateCustomPreset = useStudioStore((s) => s.duplicateCustomPreset);
  const deleteCustomPreset = useStudioStore((s) => s.deleteCustomPreset);
  const importCustomPresets = useStudioStore((s) => s.importCustomPresets);
  const addLut = useStudioStore((s) => s.addLut);
  const removeLut = useStudioStore((s) => s.removeLut);
  const updateAdjustments = useStudioStore((s) => s.updateAdjustments);
  const pushToast = useStudioStore((s) => s.pushToast);

  useEffect(() => {
    let active = true;
    void presetThumbnailQueue.loadReferenceSource().then((ok) => {
      if (active && ok) setRefReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (activePhoto) {
      presetThumbnailQueue.setPhotoSource(activePhoto.id, activePhoto.previewData);
    }
  }, [activePhoto]);

  const effectivePreviewMode: PresetPreviewMode =
    presetPreviewMode === 'photo' && activePhoto ? 'photo' : 'reference';

  const activePresetObj = findPresetById(activePhoto?.activePresetId, customPresets);

  const filteredPresets = useMemo(() => {
    const q = search.trim().toLowerCase();
    let pool: readonly PresetDefinition[] = [];
    if (tab === 'best') pool = BEST_OF_BEST_PRESETS;
    else if (tab === 'presets') pool = [...customPresets, ...BUILT_IN_PRESETS];
    else if (tab === 'favs') {
      pool = favouritePresetIds
        .map((id) => findPresetById(id, customPresets))
        .filter((p): p is PresetDefinition => Boolean(p));
    } else if (tab === 'recent') {
      pool = recentPresetIds
        .map((id) => findPresetById(id, customPresets))
        .filter((p): p is PresetDefinition => Boolean(p));
    } else if (tab === 'custom') {
      pool = customPresets;
    }

    return pool.filter((p) => {
      if (tab === 'presets' && collection !== 'All') {
        if (getPresetCollectionCode(p) !== collection) return false;
      }
      if (tab === 'presets' && category !== 'All' && p.category !== category) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.category.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [tab, collection, category, search, customPresets, favouritePresetIds, recentPresetIds]);

  const handleSavePreset = () => {
    if (!activePhoto) return;
    const trimmed = saveName.trim();
    if (!trimmed) return;
    const partial = extractPartialFromAdjustments(activePhoto.adjustments);
    const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    saveCustomPreset({
      id,
      name: trimmed.slice(0, 60),
      category: 'Custom',
      description: 'Session custom preset.',
      version: '1.0.0',
      defaultIntensity: 100,
      supportedAdjustments: Object.keys(partial).length > 0 ? (Object.keys(partial) as PresetDefinition['supportedAdjustments']) : ['light'],
      adjustments: partial,
      isCustom: true,
    });
    setSaveName('');
    setShowSaveBox(false);
  };

  const handleImportPreset = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = await importPresetsFromFile(file);
    if (!res.ok) {
      pushToast(`Preset import failed: ${res.error}`, 'error');
      return;
    }
    importCustomPresets(res.presets);
    setTab('custom');
  };

  const handleImportLut = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const res = parseCubeLut(text, file.name);
    if (!res.ok) {
      pushToast(`LUT import failed: ${res.error}`, 'error');
      return;
    }
    addLut(res.lut);
    if (activePhoto) {
      updateAdjustments((prev) => ({ ...prev, lut: { id: res.lut.id, intensity: 100 } }), {
        recordHistory: true,
        label: `LUT: ${res.lut.name}`,
      });
    }
  };

  return (
    <aside className="pro-glass flex h-full w-full flex-col border-r border-[var(--border-subtle)] lg:w-[280px] lg:shrink-0">
      <input ref={importPresetRef} type="file" accept=".json,application/json" className="hidden" onChange={handleImportPreset} aria-label="Import preset JSON" />
      <input ref={importLutRef} type="file" accept=".cube,.txt" className="hidden" onChange={handleImportLut} aria-label="Import .cube LUT file" />

      {/* Header + tabs */}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3 py-2">
        <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
          Presets ({BUILT_IN_PRESETS.length + customPresets.length})
        </span>
        {onCloseMobile && (
          <button type="button" onClick={onCloseMobile} className="text-[11px] text-[var(--accent)] lg:hidden">
            Done
          </button>
        )}
      </div>

      <div className="grid grid-cols-6 border-b border-[var(--border-subtle)] bg-[var(--bg-root)]/40 text-[9.5px]">
        {(
          [
            ['best', 'Best'],
            ['presets', 'All'],
            ['favs', 'Favs'],
            ['recent', 'Recent'],
            ['custom', 'Custom'],
            ['luts', 'LUTs'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`py-2 font-medium transition ${
              tab === key
                ? 'border-b-2 border-[var(--accent)] font-semibold text-[var(--text-primary)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Active Preset Intensity Slider */}
      {activePresetObj && activePhoto && (
        <div className="border-b border-[var(--border-subtle)] bg-[var(--accent-soft)]/50 px-3 py-2">
          <div className="mb-1 flex items-center justify-between">
            <span className="truncate text-[11px] font-semibold text-[var(--text-primary)]">
              {activePresetObj.name}
            </span>
            <button
              type="button"
              onClick={() => setPresetIntensity(0)}
              className="inline-flex items-center gap-1 text-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              title="Reset preset intensity to 0% (baseline)"
            >
              <RotateCcw className="h-2.5 w-2.5" /> 0%
            </button>
          </div>
          <SliderControl
            label="Intensity"
            value={activePhoto.presetIntensity}
            min={0}
            max={100}
            defaultValue={100}
            unit="%"
            onChange={(val) => setPresetIntensity(val)}
          />
        </div>
      )}

      {tab === 'luts' ? (
        <div className="studio-scroll flex flex-1 flex-col gap-2 overflow-y-auto p-3">
          <button
            type="button"
            onClick={() => importLutRef.current?.click()}
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <Upload className="h-3.5 w-3.5" /> Import .cube LUT
          </button>
          <p className="text-[10px] text-[var(--text-muted)]">
            Supports validated 1D (2–4096) and 3D (2³–65³) Adobe/Resolve .cube files with strict domain and bounds checking.
          </p>

          {luts.length === 0 ? (
            <div className="mt-4 rounded-md border border-[var(--border-subtle)] p-4 text-center text-[11px] text-[var(--text-muted)]">
              No LUTs loaded this session.
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {luts.map((lut) => {
                const isSelected = activePhoto?.adjustments.lut.id === lut.id;
                return (
                  <div
                    key={lut.id}
                    className={`flex items-center justify-between rounded-md border px-2.5 py-2 text-[11px] ${
                      isSelected ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border-subtle)] bg-[var(--bg-root)]'
                    }`}
                  >
                    <button
                      type="button"
                      className="flex min-w-0 flex-1 flex-col text-left"
                      onClick={() =>
                        activePhoto &&
                        updateAdjustments(
                          (prev) => ({ ...prev, lut: { id: isSelected ? null : lut.id, intensity: 100 } }),
                          { recordHistory: true, label: isSelected ? 'Clear LUT' : `LUT: ${lut.name}` },
                        )
                      }
                    >
                      <span className="truncate font-medium text-[var(--text-primary)]">{lut.name}</span>
                      <span className="text-[9.5px] text-[var(--text-muted)]">
                        {lut.type} · {lut.size}
                        {lut.type === '3D' ? '³' : ''}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete LUT ${lut.name}`}
                      onClick={() => removeLut(lut.id)}
                      className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {activePhoto?.adjustments.lut.id && (
            <div className="mt-2 border-t border-[var(--border-subtle)] pt-2">
              <SliderControl
                label="LUT Intensity"
                value={activePhoto.adjustments.lut.intensity}
                min={0}
                max={100}
                defaultValue={100}
                unit="%"
                onChange={(v) =>
                  updateAdjustments((prev) => ({ ...prev, lut: { ...prev.lut, intensity: v } }))
                }
              />
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Search + Preview Source Toggle + Category + Custom Actions */}
          <div className="flex flex-col gap-2 border-b border-[var(--border-subtle)] p-2.5">
            <div
              className="grid grid-cols-2 gap-1 rounded-md bg-[var(--bg-root)] p-0.5 text-[10px]"
              role="group"
              aria-label="Preset thumbnail preview source"
            >
              <button
                type="button"
                onClick={() => setPresetPreviewMode('reference')}
                className={`rounded py-1 font-medium transition ${
                  effectivePreviewMode === 'reference'
                    ? 'bg-[var(--accent)] text-white shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                title="Show all 326 presets applied to the built-in reference photo"
              >
                Ref Preview
              </button>
              <button
                type="button"
                disabled={!activePhoto}
                onClick={() => setPresetPreviewMode('photo')}
                className={`rounded py-1 font-medium transition disabled:opacity-40 ${
                  effectivePreviewMode === 'photo'
                    ? 'bg-[var(--accent)] text-white shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                title={
                  activePhoto
                    ? 'Preview presets on your uploaded photograph'
                    : 'Upload a photograph first to preview presets on your photo'
                }
              >
                My Photo
              </button>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search presets…"
                aria-label="Search presets"
                className="h-7 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-root)] pl-7 pr-2 text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </div>

            {tab === 'presets' && (
              <>
                <select
                  value={collection}
                  onChange={(e) => {
                    setCollection(e.target.value);
                    setCategory('All');
                  }}
                  aria-label="Filter preset collection folder"
                  className="h-7 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-root)] px-2 text-[11px] font-medium text-[var(--text-primary)]"
                >
                  <option value="All">All Collections (14 · {BUILT_IN_PRESETS.length})</option>
                  {PRESET_COLLECTIONS.map((col) => (
                    <option key={col.code} value={col.code}>
                      {col.num} {col.code} — {col.name}
                    </option>
                  ))}
                  <option value="CUSTOM">Custom ({customPresets.length})</option>
                </select>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  aria-label="Filter preset category"
                  className="h-7 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-root)] px-2 text-[11px] text-[var(--text-primary)]"
                >
                  <option value="All">All Categories (18)</option>
                  <option value="Custom">Custom ({customPresets.length})</option>
                  {ALL_PRESET_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <div className="flex items-center justify-between text-[9.5px] text-[var(--text-muted)]">
                  <span>
                    Showing <strong className="text-[var(--text-secondary)]">{filteredPresets.length}</strong>{' '}
                    preset{filteredPresets.length === 1 ? '' : 's'}
                  </span>
                  {(collection !== 'All' || category !== 'All' || search.trim() !== '') && (
                    <button
                      type="button"
                      onClick={() => {
                        setCollection('All');
                        setCategory('All');
                        setSearch('');
                      }}
                      className="font-medium text-[var(--accent)] hover:underline"
                    >
                      Clear filter
                    </button>
                  )}
                </div>
              </>
            )}

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={!activePhoto}
                onClick={() => setShowSaveBox((v) => !v)}
                className="inline-flex h-7 flex-1 items-center justify-center gap-1 rounded bg-[var(--bg-elevated)] text-[10.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-40"
              >
                <Plus className="h-3 w-3" /> Save
              </button>
              <button
                type="button"
                onClick={() => importPresetRef.current?.click()}
                className="inline-flex h-7 flex-1 items-center justify-center gap-1 rounded bg-[var(--bg-elevated)] text-[10.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              >
                <Upload className="h-3 w-3" /> Import
              </button>
              {customPresets.length > 0 && (
                <button
                  type="button"
                  onClick={() => exportPresetCollectionJson(customPresets)}
                  className="inline-flex h-7 items-center justify-center rounded bg-[var(--bg-elevated)] px-2 text-[10.5px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  title="Export all custom presets as JSON collection"
                  aria-label="Export preset collection"
                >
                  <Download className="h-3 w-3" />
                </button>
              )}
            </div>

            {showSaveBox && (
              <div className="flex gap-1">
                <input
                  type="text"
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  placeholder="Preset name…"
                  aria-label="New custom preset name"
                  className="h-7 flex-1 rounded border border-[var(--border-strong)] bg-[var(--bg-root)] px-2 text-[11px] text-[var(--text-primary)]"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSavePreset();
                  }}
                />
                <button
                  type="button"
                  onClick={handleSavePreset}
                  className="h-7 rounded bg-[var(--accent)] px-2.5 text-[10.5px] font-semibold text-white"
                >
                  Add
                </button>
              </div>
            )}
          </div>

          {/* Preset Grid */}
          <div className="studio-scroll flex-1 overflow-y-auto p-2.5">
            {filteredPresets.length === 0 ? (
              <div className="rounded-md border border-[var(--border-subtle)] p-4 text-center text-[11px] text-[var(--text-muted)]">
                {tab === 'custom'
                  ? 'No custom presets yet. Adjust a photo and click Save, or import a preset JSON.'
                  : tab === 'favs'
                    ? 'No favourite presets yet.'
                    : tab === 'recent'
                      ? 'No recently applied presets yet.'
                      : 'No matching presets.'}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {filteredPresets.map((preset) => (
                  <PresetTile
                    key={preset.id}
                    preset={preset}
                    collectionBadge={
                      preset.isCustom ? 'USR' : String(getPresetCollectionCode(preset))
                    }
                    isActive={activePhoto?.activePresetId === preset.id}
                    isFav={favouritePresetIds.includes(preset.id)}
                    previewMode={effectivePreviewMode}
                    refReady={refReady}
                    hasPhoto={Boolean(activePhoto)}
                    sourceKey={activePhoto?.id ?? ''}
                    onApply={() => {
                      if (!activePhoto) {
                        pushToast('Upload a photograph first to apply presets.', 'info');
                        return;
                      }
                      applyPreset(preset.id);
                    }}
                    onFav={() => toggleFavouritePreset(preset.id)}
                    customActions={
                      preset.isCustom ? (
                        <>
                          <button
                            type="button"
                            title="Rename preset"
                            aria-label={`Rename ${preset.name}`}
                            onClick={() => {
                              const next = window.prompt('Rename custom preset:', preset.name);
                              if (next?.trim()) renameCustomPreset(preset.id, next);
                            }}
                            className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          >
                            <Pencil className="h-2.5 w-2.5" />
                          </button>
                          <button
                            type="button"
                            title="Duplicate preset"
                            aria-label={`Duplicate ${preset.name}`}
                            onClick={() => duplicateCustomPreset(preset.id)}
                            className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          >
                            <Copy className="h-2.5 w-2.5" />
                          </button>
                          <button
                            type="button"
                            title="Export preset JSON"
                            aria-label={`Export ${preset.name}`}
                            onClick={() => exportSinglePresetJson(preset)}
                            className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          >
                            <Download className="h-2.5 w-2.5" />
                          </button>
                          <button
                            type="button"
                            title="Delete preset"
                            aria-label={`Delete ${preset.name}`}
                            onClick={() => deleteCustomPreset(preset.id)}
                            className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--danger)]"
                          >
                            <Trash2 className="h-2.5 w-2.5" />
                          </button>
                        </>
                      ) : undefined
                    }
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </aside>
  );
};
