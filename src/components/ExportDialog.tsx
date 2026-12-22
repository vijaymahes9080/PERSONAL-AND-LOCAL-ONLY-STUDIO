import React, { useMemo, useRef, useState } from 'react';
import { Archive, Download, Loader2, X } from 'lucide-react';
import { triggerBlobDownload } from '../codecs/encoder';
import { SOCIAL_TEMPLATES, computeExportDimensions } from '../engine/transforms/geometry';
import { exportBatchAsZip, exportSinglePhoto } from '../features/batch/exportPipeline';
import { findPresetById } from '../features/presets';
import type { ExportFormat, MetadataMode, SocialTemplateId, WatermarkConfig } from '../engine/core/types';
import { useStudioStore } from '../stores/studioStore';
import { formatOutputFilename } from '../utils/filename';
import { SliderControl } from './SliderControl';

export const ExportDialog: React.FC = () => {
  const open = useStudioStore((s) => s.exportOpen);
  const setOpen = useStudioStore((s) => s.setExportOpen);
  const photos = useStudioStore((s) => s.photos);
  const activePhotoId = useStudioStore((s) => s.activePhotoId);
  const selectedPhotoIds = useStudioStore((s) => s.selectedPhotoIds);
  const exportSettings = useStudioStore((s) => s.exportSettings);
  const updateExportSettings = useStudioStore((s) => s.updateExportSettings);
  const capabilities = useStudioStore((s) => s.capabilities);
  const luts = useStudioStore((s) => s.luts);
  const customPresets = useStudioStore((s) => s.customPresets);
  const updatePhotoBatchStatus = useStudioStore((s) => s.updatePhotoBatchStatus);
  const pushToast = useStudioStore((s) => s.pushToast);

  const [scope, setScope] = useState<'active' | 'selected' | 'all'>('active');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number; label: string } | null>(null);
  const [lastSummary, setLastSummary] = useState<{
    message: string;
    sizeBytes: number;
    dimensions?: string;
    notes: string[];
    failedCount?: number;
  } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const activePhoto = photos.find((p) => p.id === activePhotoId) ?? null;

  const targetDims = useMemo(() => {
    if (!activePhoto) return null;
    return computeExportDimensions(
      activePhoto.width,
      activePhoto.height,
      activePhoto.adjustments.transform,
      exportSettings,
    );
  }, [activePhoto, exportSettings]);

  if (!open) return null;

  const formats: Array<{ value: ExportFormat; label: string; supported: boolean; note: string }> = [
    { value: 'image/jpeg', label: 'JPEG (.jpg)', supported: true, note: 'Lossy; supports EXIF keep/strip/GPS-strip' },
    { value: 'image/png', label: 'PNG (.png)', supported: true, note: 'Lossless; preserves transparency; ignores quality slider' },
    {
      value: 'image/webp',
      label: 'WebP (.webp)',
      supported: capabilities?.nativeWebpEncode ?? true,
      note: 'Modern compact format with transparency',
    },
    {
      value: 'image/avif',
      label: 'AVIF (.avif)',
      supported: Boolean(capabilities?.nativeAvifEncode),
      note: capabilities?.nativeAvifEncode
        ? 'Native browser AVIF encoding verified'
        : 'Unavailable on this browser — choose JPEG, WebP, PNG, or TIFF',
    },
    {
      value: 'image/tiff',
      label: 'TIFF (.tiff)',
      supported: true,
      note: 'Uncompressed RGBA TIFF via UTIF.js',
    },
    {
      value: 'image/bmp',
      label: 'BMP (.bmp)',
      supported: true,
      note: 'Uncompressed 32-bit BGRA bitmap (preserves alpha)',
    },
    {
      value: 'image/gif',
      label: 'GIF (.gif)',
      supported: true,
      note: 'Static single-frame GIF89a (256-color LZW)',
    },
    {
      value: 'image/x-icon',
      label: 'ICO (.ico)',
      supported: true,
      note: 'Windows icon container embedding PNG (auto-fits ≤256 px)',
    },
  ];

  const handleWatermarkFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      updateExportSettings({
        watermark: { ...exportSettings.watermark, type: 'image', imageDataUrl: String(reader.result) },
      });
    };
    reader.readAsDataURL(file);
  };

  const runExport = async () => {
    if (photos.length === 0) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true);
    setLastSummary(null);

    try {
      if (scope === 'active' && activePhoto) {
        setProgress({ current: 1, total: 1, label: activePhoto.name });
        const res = await exportSinglePhoto(activePhoto, exportSettings, luts);
        const presetName = findPresetById(activePhoto.activePresetId, customPresets)?.name ?? 'original';
        const outName = formatOutputFilename(exportSettings.filenameTemplate, {
          name: activePhoto.name,
          preset: presetName,
          index: 0,
          width: res.width,
          height: res.height,
          format: exportSettings.format,
        });
        triggerBlobDownload(res.blob, outName);
        updatePhotoBatchStatus(activePhoto.id, 'done', undefined, {
          sizeBytes: res.blob.size,
          width: res.width,
          height: res.height,
        });
        setLastSummary({
          message: `Exported ${outName}`,
          sizeBytes: res.blob.size,
          dimensions: `${res.width}×${res.height}`,
          notes: res.notes,
        });
        pushToast(`Exported ${outName} (${(res.blob.size / 1024).toFixed(1)} KB).`, 'success');
      } else {
        const list =
          scope === 'selected'
            ? photos.filter((p) => selectedPhotoIds.includes(p.id))
            : photos;
        if (list.length === 0) return;

        const summary = await exportBatchAsZip(list, exportSettings, luts, customPresets, {
          signal: controller.signal,
          onItemStatus: (id, status, err, exp) => updatePhotoBatchStatus(id, status, err, exp),
          onProgress: (current, total, label) => setProgress({ current, total, label }),
        });
        if (summary.succeeded > 0) {
          const zipName = `local-studio-batch-${new Date().toISOString().slice(0, 10)}.zip`;
          triggerBlobDownload(summary.zipBlob, zipName);
        }
        setLastSummary({
          message: summary.cancelled
            ? `Batch cancelled (${summary.succeeded}/${summary.total} exported).`
            : `ZIP ready: ${summary.succeeded}/${summary.total} succeeded${summary.failed.length ? `, ${summary.failed.length} failed` : ''}.`,
          sizeBytes: summary.zipBlob.size,
          notes: [...summary.notes, ...summary.failed.map((f) => `${f.name}: ${f.error}`)],
          failedCount: summary.failed.length,
        });
        pushToast(
          summary.cancelled
            ? 'Batch export cancelled.'
            : `Batch ZIP exported (${summary.succeeded}/${summary.total}).`,
          summary.failed.length > 0 ? 'warning' : 'success',
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Export failed.';
      setLastSummary({ message: 'Export failed', sizeBytes: 0, notes: [msg] });
      pushToast(msg, 'error');
    } finally {
      setBusy(false);
      setProgress(null);
      abortRef.current = null;
    }
  };

  const isLossless =
    exportSettings.format === 'image/png' ||
    exportSettings.format === 'image/tiff' ||
    exportSettings.format === 'image/bmp' ||
    exportSettings.format === 'image/gif' ||
    exportSettings.format === 'image/x-icon';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Export photographs"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-panel)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Export Photographs</h2>
            <p className="text-[10.5px] text-[var(--text-muted)]">
              Renders directly from original-resolution local source files (no cloud upload).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close export dialog"
            className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="studio-scroll flex-1 space-y-4 overflow-y-auto px-4 py-4 text-[11.5px]">
          {/* Scope */}
          <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-[var(--bg-root)] p-1">
            {(
              [
                ['active', 'Active Photo (1)'],
                ['selected', `Selected ZIP (${selectedPhotoIds.length})`],
                ['all', `All ZIP (${photos.length})`],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setScope(k)}
                className={`rounded-md py-1.5 text-[11px] font-medium transition ${
                  scope === k ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Mode */}
          <div className="space-y-2">
            <label className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Export Mode
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['original', 'Original Res'],
                  ['social', 'Social Media'],
                  ['target-size', 'Target Size'],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => updateExportSettings({ mode: m })}
                  className={`rounded-lg border py-2 text-[11px] font-medium ${
                    exportSettings.mode === m
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-root)] text-[var(--text-secondary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Mode-specific controls */}
          {exportSettings.mode === 'social' && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(Object.keys(SOCIAL_TEMPLATES) as SocialTemplateId[]).map((tid) => {
                const tpl = SOCIAL_TEMPLATES[tid];
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => updateExportSettings({ socialTemplate: tid })}
                    className={`rounded-md border p-2 text-left text-[10px] ${
                      exportSettings.socialTemplate === tid
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-root)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <div className="font-semibold">{tpl.label}</div>
                    <div className="text-[9.5px] text-[var(--text-muted)]">{tpl.notes}</div>
                  </button>
                );
              })}
            </div>
          )}

          {exportSettings.mode === 'original' && (
            <div className="grid grid-cols-3 gap-2">
              <label className="flex flex-col gap-1 text-[10.5px] text-[var(--text-secondary)]">
                Custom Width (px)
                <input
                  type="number"
                  min={16}
                  max={16000}
                  placeholder="Auto"
                  value={exportSettings.customWidth ?? ''}
                  onChange={(e) =>
                    updateExportSettings({
                      customWidth: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="h-8 rounded border border-[var(--border-subtle)] bg-[var(--bg-root)] px-2 text-[var(--text-primary)]"
                />
              </label>
              <label className="flex flex-col gap-1 text-[10.5px] text-[var(--text-secondary)]">
                Custom Height (px)
                <input
                  type="number"
                  min={16}
                  max={16000}
                  placeholder="Auto"
                  value={exportSettings.customHeight ?? ''}
                  onChange={(e) =>
                    updateExportSettings({
                      customHeight: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="h-8 rounded border border-[var(--border-subtle)] bg-[var(--bg-root)] px-2 text-[var(--text-primary)]"
                />
              </label>
              <label className="mt-5 flex items-center gap-2 text-[10.5px]">
                <input
                  type="checkbox"
                  checked={exportSettings.maintainAspect}
                  onChange={(e) => updateExportSettings({ maintainAspect: e.target.checked })}
                  className="accent-[var(--accent)]"
                />
                Lock Aspect
              </label>
            </div>
          )}

          {exportSettings.mode === 'target-size' && (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-root)]/60 p-3">
              <label className="flex items-center justify-between gap-3 text-[11px]">
                <span>Target Maximum File Size (KB)</span>
                <input
                  type="number"
                  min={10}
                  max={50000}
                  value={exportSettings.targetSizeKB}
                  onChange={(e) =>
                    updateExportSettings({ targetSizeKB: Math.max(10, Number(e.target.value) || 500) })
                  }
                  className="h-8 w-28 rounded border border-[var(--border-strong)] bg-[var(--bg-panel)] px-2 text-right font-mono"
                />
              </label>
              <p className="mt-1.5 text-[10px] text-[var(--text-muted)]">
                Iteratively binary-searches lossy encoder quality (JPEG/WebP/AVIF). Reports honestly if the limit cannot be reached without reducing dimensions.
              </p>
            </div>
          )}

          {/* Format + Quality + Metadata */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-[10.5px] text-[var(--text-secondary)]">
              Output Format
              <select
                value={exportSettings.format}
                onChange={(e) => updateExportSettings({ format: e.target.value as ExportFormat })}
                className="h-8 rounded border border-[var(--border-subtle)] bg-[var(--bg-root)] px-2 text-[var(--text-primary)]"
              >
                {formats.map((f) => (
                  <option key={f.value} value={f.value} disabled={!f.supported}>
                    {f.label} {!f.supported ? '(Unsupported here)' : ''}
                  </option>
                ))}
              </select>
              <span className="text-[9.5px] text-[var(--text-muted)]">
                {formats.find((f) => f.value === exportSettings.format)?.note}
              </span>
            </label>

            <label className="flex flex-col gap-1 text-[10.5px] text-[var(--text-secondary)]">
              Metadata Policy
              <select
                value={exportSettings.metadataMode}
                onChange={(e) => updateExportSettings({ metadataMode: e.target.value as MetadataMode })}
                className="h-8 rounded border border-[var(--border-subtle)] bg-[var(--bg-root)] px-2 text-[var(--text-primary)]"
              >
                <option value="strip-gps">Strip GPS Only (JPEG)</option>
                <option value="strip-all">Strip All Metadata</option>
                <option value="preserve">Preserve Source EXIF (JPEG)</option>
              </select>
            </label>
          </div>

          {!isLossless && exportSettings.mode !== 'target-size' && (
            <SliderControl
              label="Encoder Quality"
              value={exportSettings.quality}
              min={10}
              max={100}
              defaultValue={92}
              unit="%"
              onChange={(v) => updateExportSettings({ quality: Math.round(v) })}
            />
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-[10.5px] text-[var(--text-secondary)]">
              Filename Template
              <input
                type="text"
                value={exportSettings.filenameTemplate}
                onChange={(e) => updateExportSettings({ filenameTemplate: e.target.value })}
                className="h-8 rounded border border-[var(--border-subtle)] bg-[var(--bg-root)] px-2 font-mono text-[11px] text-[var(--text-primary)]"
              />
              <span className="text-[9.5px] text-[var(--text-muted)]">
                Tokens: {'{name}'}, {'{preset}'}, {'{index}'}, {'{w}'}, {'{h}'}, {'{date}'}
              </span>
            </label>

            <div className="flex flex-col gap-1">
              <SliderControl
                label="Output Sharpening"
                value={exportSettings.outputSharpening}
                min={0}
                max={100}
                defaultValue={0}
                unit="%"
                onChange={(v) => updateExportSettings({ outputSharpening: v })}
              />
              {exportSettings.format === 'image/jpeg' && (
                <label className="flex items-center justify-between text-[10.5px] text-[var(--text-secondary)]">
                  <span>Alpha Background Matte</span>
                  <input
                    type="color"
                    value={exportSettings.backgroundColor}
                    onChange={(e) => updateExportSettings({ backgroundColor: e.target.value })}
                  />
                </label>
              )}
            </div>
          </div>

          {/* Watermark */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-root)]/40 p-3">
            <label className="flex items-center justify-between text-[11px] font-medium">
              <span>Watermark</span>
              <input
                type="checkbox"
                checked={exportSettings.watermark.enabled}
                onChange={(e) =>
                  updateExportSettings({ watermark: { ...exportSettings.watermark, enabled: e.target.checked } })
                }
                className="accent-[var(--accent)]"
              />
            </label>
            {exportSettings.watermark.enabled && (
              <div className="mt-2.5 space-y-2">
                <div className="flex gap-2">
                  <select
                    value={exportSettings.watermark.type}
                    onChange={(e) =>
                      updateExportSettings({
                        watermark: { ...exportSettings.watermark, type: e.target.value as 'text' | 'image' },
                      })
                    }
                    className="h-7 rounded border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2 text-[10.5px]"
                  >
                    <option value="text">Text</option>
                    <option value="image">Image</option>
                  </select>
                  <select
                    value={exportSettings.watermark.position}
                    onChange={(e) =>
                      updateExportSettings({
                        watermark: {
                          ...exportSettings.watermark,
                          position: e.target.value as WatermarkConfig['position'],
                        },
                      })
                    }
                    className="h-7 flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2 text-[10.5px]"
                  >
                    <option value="bottom-right">Bottom Right</option>
                    <option value="bottom-center">Bottom Center</option>
                    <option value="bottom-left">Bottom Left</option>
                    <option value="center">Center</option>
                    <option value="top-right">Top Right</option>
                    <option value="top-left">Top Left</option>
                  </select>
                </div>
                {exportSettings.watermark.type === 'text' ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="© Your Name"
                      value={exportSettings.watermark.text}
                      onChange={(e) =>
                        updateExportSettings({ watermark: { ...exportSettings.watermark, text: e.target.value } })
                      }
                      className="h-7 flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2 text-[11px]"
                    />
                    <input
                      type="color"
                      value={exportSettings.watermark.color}
                      onChange={(e) =>
                        updateExportSettings({ watermark: { ...exportSettings.watermark, color: e.target.value } })
                      }
                    />
                  </div>
                ) : (
                  <input type="file" accept="image/png,image/webp,image/jpeg" onChange={handleWatermarkFile} className="text-[10.5px]" />
                )}
                <div className="grid grid-cols-2 gap-3">
                  <SliderControl label="Opacity" value={exportSettings.watermark.opacity} min={5} max={100} unit="%" onChange={(v) => updateExportSettings({ watermark: { ...exportSettings.watermark, opacity: v } })} />
                  <SliderControl label={exportSettings.watermark.type === 'text' ? 'Text Size' : 'Image Scale'} value={exportSettings.watermark.type === 'text' ? exportSettings.watermark.fontSize : exportSettings.watermark.scale} min={exportSettings.watermark.type === 'text' ? 1 : 5} max={exportSettings.watermark.type === 'text' ? 12 : 60} step={0.5} unit="%" onChange={(v) => updateExportSettings({ watermark: exportSettings.watermark.type === 'text' ? { ...exportSettings.watermark, fontSize: v } : { ...exportSettings.watermark, scale: v } })} />
                </div>
              </div>
            )}
          </div>

          {/* Output preview info */}
          {activePhoto && targetDims && (
            <div className="flex items-center justify-between rounded-md bg-[var(--bg-elevated)] px-3 py-2 text-[10.5px]">
              <span className="text-[var(--text-secondary)]">
                Original: <strong className="font-mono text-[var(--text-primary)]">{activePhoto.width}×{activePhoto.height}</strong> ({(activePhoto.fileSize / 1024).toFixed(1)} KB)
              </span>
              <span className="text-[var(--text-secondary)]">
                Target: <strong className="font-mono text-[var(--accent)]">{targetDims.width}×{targetDims.height}</strong>
              </span>
            </div>
          )}

          {lastSummary && (
            <div className={`rounded-md border px-3 py-2 text-[11px] ${lastSummary.failedCount ? 'border-[var(--warning)]/40 bg-[var(--warning)]/10' : 'border-[var(--success)]/40 bg-[var(--success)]/10'}`}>
              <div className="font-medium text-[var(--text-primary)]">
                {lastSummary.message}
                {lastSummary.sizeBytes > 0 ? ` — ${(lastSummary.sizeBytes / 1024).toFixed(1)} KB` : ''}
                {lastSummary.dimensions ? ` (${lastSummary.dimensions})` : ''}
              </div>
              {lastSummary.notes.map((n, i) => (
                <p key={i} className="mt-1 text-[10px] text-[var(--text-secondary)]">
                  • {n}
                </p>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
          {busy && progress ? (
            <div className="flex items-center gap-2 text-[11px] text-[var(--text-secondary)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
              <span>
                {progress.current}/{progress.total}: {progress.label}
              </span>
            </div>
          ) : (
            <span className="text-[10px] text-[var(--text-muted)]">
              Originals are never overwritten.
            </span>
          )}
          <div className="flex items-center gap-2">
            {busy && (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="h-8 rounded-md bg-[var(--danger)]/20 px-3 text-[11px] font-medium text-[var(--danger)]"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => void runExport()}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[var(--accent)] px-4 text-[11px] font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              {scope === 'active' ? <Download className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
              {scope === 'active' ? 'Export Photo' : 'Export ZIP'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
