import React, { useEffect, useRef, useState } from 'react';
import {
  Eye,
  FolderOpen,
  ImagePlus,
  Maximize2,
  Minimize2,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { computeHistogram } from '../engine/core/histogram';
import { buildMaskBuffer, renderMaskOverlayRgba } from '../engine/masks/maskEngine';
import { WebGLPhotoRenderer } from '../engine/webgl/renderer';
import { processImageCpu } from '../engine/core/cpuPipeline';
import { findPresetById } from '../features/presets';
import { useStudioStore } from '../stores/studioStore';
import { wbFromNeutralSample } from '../utils/colorMath';

export const EditorCanvas: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const editedCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const origCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<WebGLPhotoRenderer | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  const [dragOver, setDragOver] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [isDrawingStroke, setIsDrawingStroke] = useState(false);
  const panStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const renderRafRef = useRef<number | null>(null);

  const photos = useStudioStore((s) => s.photos);
  const activePhotoId = useStudioStore((s) => s.activePhotoId);
  const activePhoto = photos.find((p) => p.id === activePhotoId) ?? null;
  const luts = useStudioStore((s) => s.luts);
  const customPresets = useStudioStore((s) => s.customPresets);
  const compareMode = useStudioStore((s) => s.compareMode);
  const splitPosition = useStudioStore((s) => s.splitPosition);
  const holdingOriginal = useStudioStore((s) => s.holdingOriginal);
  const zoom = useStudioStore((s) => s.zoom);
  const panX = useStudioStore((s) => s.panX);
  const panY = useStudioStore((s) => s.panY);
  const activeTool = useStudioStore((s) => s.activeTool);
  const activeMaskId = useStudioStore((s) => s.activeMaskId);
  const showMaskOverlay = useStudioStore((s) => s.showMaskOverlay);
  const brushSettings = useStudioStore((s) => s.brushSettings);
  const fullscreen = useStudioStore((s) => s.fullscreen);
  const importing = useStudioStore((s) => s.importing);
  const importProgress = useStudioStore((s) => s.importProgress);

  const importFiles = useStudioStore((s) => s.importFiles);
  const loadSampleReferencePhoto = useStudioStore((s) => s.loadSampleReferencePhoto);
  const cancelImport = useStudioStore((s) => s.cancelImport);
  const setSplitPosition = useStudioStore((s) => s.setSplitPosition);
  const setHoldingOriginal = useStudioStore((s) => s.setHoldingOriginal);
  const setZoom = useStudioStore((s) => s.setZoom);
  const setPan = useStudioStore((s) => s.setPan);
  const setFullscreen = useStudioStore((s) => s.setFullscreen);
  const setHistogram = useStudioStore((s) => s.setHistogram);
  const setRenderStats = useStudioStore((s) => s.setRenderStats);
  const setActiveTool = useStudioStore((s) => s.setActiveTool);
  const updateAdjustments = useStudioStore((s) => s.updateAdjustments);
  const updateMask = useStudioStore((s) => s.updateMask);
  const pushToast = useStudioStore((s) => s.pushToast);

  // Dispose WebGL2 context cleanly on unmount
  useEffect(() => {
    return () => {
      if (renderRafRef.current !== null) cancelAnimationFrame(renderRafRef.current);
      rendererRef.current?.dispose();
      rendererRef.current = null;
    };
  }, []);

  // Draw Original comparison canvas whenever active photo or compareMode changes
  useEffect(() => {
    const oc = origCanvasRef.current;
    if (!oc || !activePhoto) return;
    oc.width = activePhoto.previewData.width;
    oc.height = activePhoto.previewData.height;
    const ctx = oc.getContext('2d');
    if (!ctx) return;
    ctx.putImageData(activePhoto.previewData, 0, 0);
  }, [activePhoto, compareMode]);

  // Main real-time GPU / CPU fallback render pipeline (zero CSS filters!)
  useEffect(() => {
    if (!activePhoto || !editedCanvasRef.current) return;
    if (renderRafRef.current !== null) cancelAnimationFrame(renderRafRef.current);

    renderRafRef.current = requestAnimationFrame(() => {
      const targetCanvas = editedCanvasRef.current;
      if (!targetCanvas) return;

      const t0 = performance.now();
      setRendering(true);

      try {
        if (
          !rendererRef.current ||
          rendererRef.current.isLost ||
          rendererRef.current.canvas !== targetCanvas
        ) {
          rendererRef.current?.dispose();
          try {
            rendererRef.current = new WebGLPhotoRenderer(targetCanvas);
          } catch {
            rendererRef.current = null;
          }
        }

        const activeLut = activePhoto.adjustments.lut.id
          ? luts.find((l) => l.id === activePhoto.adjustments.lut.id) ?? null
          : null;

        let backend: 'webgl2' | 'cpu' = 'cpu';
        if (rendererRef.current) {
          const res = rendererRef.current.render(
            {
              data: activePhoto.previewData.data,
              width: activePhoto.previewData.width,
              height: activePhoto.previewData.height,
            },
            activePhoto.adjustments,
            {
              masks: activePhoto.masks,
              lut: activeLut,
              readPixels: false,
            },
          );
          backend = res.backend;
        } else {
          // Pure CPU fallback onto 2D canvas if WebGL2 unavailable
          const cpu = processImageCpu(
            {
              data: activePhoto.previewData.data,
              width: activePhoto.previewData.width,
              height: activePhoto.previewData.height,
            },
            activePhoto.adjustments,
            { masks: activePhoto.masks, lut: activeLut },
          );
          targetCanvas.width = cpu.width;
          targetCanvas.height = cpu.height;
          const ctx = targetCanvas.getContext('2d');
          if (ctx) {
            const clamped = new Uint8ClampedArray(cpu.data.byteLength);
            clamped.set(cpu.data);
            ctx.putImageData(new ImageData(clamped, cpu.width, cpu.height), 0, 0);
          }
          backend = 'cpu';
        }

        const elapsed = performance.now() - t0;
        setRenderStats(elapsed, backend);

        // Compute live RGB histogram from actual rendered canvas buffer (downsampled for speed)
        const hCanvas = document.createElement('canvas');
        const hs = Math.min(1, 200 / Math.max(targetCanvas.width, targetCanvas.height, 1));
        hCanvas.width = Math.max(1, Math.round(targetCanvas.width * hs));
        hCanvas.height = Math.max(1, Math.round(targetCanvas.height * hs));
        const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });
        if (hCtx) {
          hCtx.drawImage(targetCanvas, 0, 0, hCanvas.width, hCanvas.height);
          const snap = hCtx.getImageData(0, 0, hCanvas.width, hCanvas.height);
          setHistogram(computeHistogram(snap.data, 1));
        }

        // Update optional mask overlay visualization
        const ov = overlayCanvasRef.current;
        if (ov) {
          const activeMask = showMaskOverlay
            ? activePhoto.masks.find((m) => m.id === activeMaskId && m.visible)
            : null;
          if (activeMask) {
            const mw = Math.min(320, targetCanvas.width);
            const mh = Math.min(320, targetCanvas.height);
            ov.width = mw;
            ov.height = mh;
            const oCtx = ov.getContext('2d');
            if (oCtx) {
              const maskBuf = buildMaskBuffer(activeMask, mw, mh, activePhoto.previewData.data);
              const overlay = renderMaskOverlayRgba(maskBuf, mw, mh);
              oCtx.putImageData(overlay, 0, 0);
            }
          } else {
            ov.width = 1;
            ov.height = 1;
          }
        }
      } catch (err) {
        console.error('Render error:', err);
      } finally {
        setRendering(false);
      }
    });
  }, [
    activePhoto,
    luts,
    compareMode,
    showMaskOverlay,
    activeMaskId,
    setHistogram,
    setRenderStats,
  ]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) void importFiles(files);
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (!activePhoto) return;
    if (e.ctrlKey || e.metaKey || zoom > 0) {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.15 : 0.87;
      setZoom((zoom || 1) * factor);
    }
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activePhoto || !editedCanvasRef.current) return;
    const rect = editedCanvasRef.current.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));

    if (activeTool === 'eyedropper') {
      // Sample actual source preview pixel under pointer for White Balance neutralization
      const px = Math.min(activePhoto.previewData.width - 1, Math.floor(nx * activePhoto.previewData.width));
      const py = Math.min(activePhoto.previewData.height - 1, Math.floor(ny * activePhoto.previewData.height));
      const idx = (py * activePhoto.previewData.width + px) * 4;
      const est = wbFromNeutralSample(
        activePhoto.previewData.data[idx]! / 255,
        activePhoto.previewData.data[idx + 1]! / 255,
        activePhoto.previewData.data[idx + 2]! / 255,
      );
      updateAdjustments(
        (prev) => ({
          ...prev,
          colour: { ...prev.colour, temperature: est.temperature, tint: est.tint },
        }),
        { recordHistory: true, label: 'WB Eyedropper' },
      );
      setActiveTool('edit');
      pushToast(`White balance sampled (${est.temperature > 0 ? '+' : ''}${est.temperature} / ${est.tint > 0 ? '+' : ''}${est.tint}).`, 'success');
      return;
    }

    if (activeTool === 'mask' && activeMaskId) {
      const mask = activePhoto.masks.find((m) => m.id === activeMaskId);
      if (mask?.type === 'brush') {
        setIsDrawingStroke(true);
        e.currentTarget.setPointerCapture(e.pointerId);
        updateMask(
          activeMaskId,
          (prev) => ({
            ...prev,
            strokes: [
              ...prev.strokes,
              {
                points: [{ x: nx, y: ny }],
                size: brushSettings.size,
                hardness: brushSettings.hardness,
                opacity: brushSettings.opacity,
                flow: brushSettings.flow,
                erase: brushSettings.erase,
              },
            ],
          }),
          true,
        );
        return;
      }
    }

    if (zoom > 0) {
      setIsPanning(true);
      panStartRef.current = { x: e.clientX, y: e.clientY, ox: panX, oy: panY };
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!editedCanvasRef.current) return;
    if (isDrawingStroke && activeMaskId) {
      const rect = editedCanvasRef.current.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
      updateMask(activeMaskId, (prev) => {
        if (prev.strokes.length === 0) return prev;
        const nextStrokes = [...prev.strokes];
        const last = nextStrokes[nextStrokes.length - 1]!;
        nextStrokes[nextStrokes.length - 1] = {
          ...last,
          points: [...last.points, { x: nx, y: ny }],
        };
        return { ...prev, strokes: nextStrokes };
      });
      return;
    }

    if (isPanning && panStartRef.current) {
      setPan(
        panStartRef.current.ox + (e.clientX - panStartRef.current.x),
        panStartRef.current.oy + (e.clientY - panStartRef.current.y),
      );
    }
  };

  const handleCanvasPointerUp = () => {
    setIsPanning(false);
    setIsDrawingStroke(false);
    panStartRef.current = null;
  };

  const activePreset = findPresetById(activePhoto?.activePresetId, customPresets);
  const showingOriginal = holdingOriginal || compareMode === 'original';

  return (
    <main
      ref={containerRef}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      onWheel={handleWheel}
      className={`pro-canvas-stage relative flex min-h-0 flex-1 flex-col overflow-hidden ${
        dragOver ? 'ring-2 ring-inset ring-[var(--accent)]' : ''
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,.avif,.bmp,.gif,.ico,.ppm,.pgm,.heic,.heif,.tif,.tiff,.dng,.cr2,.cr3,.nef,.nrw,.arw,.srf,.sr2,.raf,.orf,.rw2,.pef,.srw,image/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) void importFiles(Array.from(e.target.files));
          e.target.value = '';
        }}
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        {...({ webkitdirectory: '', directory: '' } as any)}
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) void importFiles(Array.from(e.target.files));
          e.target.value = '';
        }}
      />

      {/* Import progress overlay */}
      {importing && importProgress && (
        <div className="absolute left-1/2 top-3 z-30 flex -translate-x-1/2 items-center gap-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-panel)] px-3 py-2 text-[11px] shadow-xl">
          <span className="max-w-[260px] truncate text-[var(--text-primary)]">
            [{importProgress.current}/{importProgress.total}] {importProgress.label}
          </span>
          <button
            type="button"
            onClick={cancelImport}
            className="rounded bg-[var(--danger)]/20 px-2 py-0.5 text-[10px] font-medium text-[var(--danger)]"
          >
            Cancel
          </button>
        </div>
      )}

      {!activePhoto ? (
        /* Pro Max Empty Studio Dropzone */
        <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
          <div className="pro-empty-card ai-enter flex max-w-lg flex-col items-center gap-5 rounded-3xl px-9 py-11">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#5b7bff] to-[#8358ff] text-white shadow-[0_10px_30px_var(--ai-glow)] ring-1 ring-white/25">
              <Upload className="h-7 w-7" />
            </div>
            <div>
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
                Pro Max Workstation · 100% Local
              </div>
              <h1 className="text-[22px] font-bold tracking-tight text-[var(--text-primary)]">
                Personal and Local Only Studio
              </h1>
              <p className="mt-2 max-w-sm text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                Drop RAW, HEIC, TIFF, or JPEG photos here, paste (<kbd className="pro-kbd">Ctrl+V</kbd>), or open local folders. Zero uploads — everything runs privately on your GPU.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="pro-export-btn inline-flex h-10 items-center gap-2 rounded-xl px-5 text-[12.5px] font-semibold"
              >
                <ImagePlus className="h-4 w-4" /> Open Photos
              </button>
              <button
                type="button"
                onClick={() => folderInputRef.current?.click()}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-[12.5px] font-medium text-[var(--text-primary)] shadow-[var(--shadow-sm)] hover:bg-[var(--bg-hover)]"
              >
                <FolderOpen className="h-4 w-4" /> Open Folder
              </button>
              <button
                type="button"
                onClick={() => void loadSampleReferencePhoto()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 text-[12px] font-medium text-[var(--accent)] hover:opacity-90"
                title="Load the built-in local reference photo to preview presets full-screen"
              >
                Try Sample Photo
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--success)]" /> Zero uploads
              </span>
              <span>·</span>
              <span>JPEG · PNG · WebP · AVIF · BMP · GIF · ICO · TIFF · HEIC · PNM · RAW*</span>
            </div>
          </div>
        </div>
      ) : (
        /* Active Canvas Viewport */
        <div className="relative flex flex-1 items-center justify-center overflow-hidden p-3 sm:p-5">
          {compareMode === 'side-by-side' ? (
            <div className="grid h-full w-full grid-cols-2 gap-2">
              <div className="relative flex flex-col items-center justify-center overflow-hidden rounded border border-[var(--border-subtle)] bg-[var(--bg-root)]/40">
                <span className="absolute left-2 top-2 z-10 rounded bg-black/65 px-2 py-0.5 text-[10px] font-medium text-white">
                  Original
                </span>
                <canvas
                  ref={origCanvasRef}
                  className="max-h-full max-w-full object-contain"
                  style={zoom > 0 ? { transform: `translate(${panX}px, ${panY}px) scale(${zoom})` } : undefined}
                />
              </div>
              <div className="relative flex flex-col items-center justify-center overflow-hidden rounded border border-[var(--border-subtle)] bg-[var(--bg-root)]/40">
                <span className="absolute left-2 top-2 z-10 rounded bg-[var(--accent)] px-2 py-0.5 text-[10px] font-medium text-white">
                  Edited
                </span>
                <canvas
                  ref={editedCanvasRef}
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  className="max-h-full max-w-full object-contain"
                  style={zoom > 0 ? { transform: `translate(${panX}px, ${panY}px) scale(${zoom})` } : undefined}
                />
              </div>
            </div>
          ) : (
            <div
              className="relative flex max-h-full max-w-full items-center justify-center"
              style={zoom > 0 ? { transform: `translate(${panX}px, ${panY}px) scale(${zoom})` } : undefined}
            >
              {/* Edited real WebGL2 / CPU canvas */}
              <canvas
                ref={editedCanvasRef}
                data-testid="studio-canvas"
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerUp}
                className={`checker-bg block max-h-[calc(100vh-148px)] max-w-full touch-none rounded shadow-2xl ${
                  activeTool === 'eyedropper'
                    ? 'cursor-crosshair'
                    : activeTool === 'mask'
                      ? 'cursor-cell'
                      : zoom > 0
                        ? 'cursor-grab active:cursor-grabbing'
                        : 'cursor-default'
                }`}
                style={showingOriginal ? { visibility: 'hidden' } : undefined}
              />

              {/* Original reference canvas (used for Hold Original & Split compare) */}
              <canvas
                ref={origCanvasRef}
                className={`pointer-events-none absolute inset-0 h-full w-full rounded object-contain ${
                  compareMode === 'split' || showingOriginal ? 'block' : 'hidden'
                }`}
                style={
                  compareMode === 'split' && !showingOriginal
                    ? { clipPath: `inset(0 ${(1 - splitPosition) * 100}% 0 0)` }
                    : undefined
                }
              />

              {/* Mask overlay canvas */}
              <canvas
                ref={overlayCanvasRef}
                className={`pointer-events-none absolute inset-0 h-full w-full rounded ${
                  showMaskOverlay && activeMaskId ? 'block' : 'hidden'
                }`}
              />

              {/* Crop rule-of-thirds overlay */}
              {activeTool === 'crop' && (
                <div className="pointer-events-none absolute inset-0 border-2 border-[var(--accent)]">
                  <div className="absolute inset-0 grid grid-cols-3 grid-rows-3">
                    {Array.from({ length: 9 }).map((_, i) => (
                      <div key={i} className="border border-white/35" />
                    ))}
                  </div>
                </div>
              )}

              {/* Interactive split divider */}
              {compareMode === 'split' && !showingOriginal && (
                <div
                  className="absolute inset-y-0 z-20 flex w-6 -translate-x-1/2 cursor-ew-resize items-center justify-center"
                  style={{ left: `${splitPosition * 100}%` }}
                  role="slider"
                  tabIndex={0}
                  aria-label="Before and after comparison split position"
                  aria-valuemin={2}
                  aria-valuemax={98}
                  aria-valuenow={Math.round(splitPosition * 100)}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    if (e.buttons !== 1 || !editedCanvasRef.current) return;
                    const rect = editedCanvasRef.current.getBoundingClientRect();
                    setSplitPosition((e.clientX - rect.left) / Math.max(1, rect.width));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowLeft') setSplitPosition(splitPosition - 0.04);
                    if (e.key === 'ArrowRight') setSplitPosition(splitPosition + 0.04);
                  }}
                >
                  <div className="h-full w-0.5 bg-white shadow" />
                  <div className="absolute flex h-7 w-7 items-center justify-center rounded-full border border-white/80 bg-black/75 text-[10px] font-bold text-white shadow">
                    ⇄
                  </div>
                </div>
              )}

              {showingOriginal && (
                <span className="pointer-events-none absolute left-2 top-2 rounded bg-black/70 px-2 py-0.5 text-[10px] font-medium text-white">
                  Original
                </span>
              )}
            </div>
          )}

          {/* Floating quick canvas buttons */}
          <div className="absolute right-3 top-3 z-20 flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-panel)]/90 p-1 backdrop-blur">
            <button
              type="button"
              onPointerDown={() => setHoldingOriginal(true)}
              onPointerUp={() => setHoldingOriginal(false)}
              onPointerLeave={() => setHoldingOriginal(false)}
              aria-label="Hold to preview original"
              title="Press & hold to view original (\)"
              className={`inline-flex h-7 items-center gap-1 rounded px-2 text-[10.5px] ${
                holdingOriginal
                  ? 'bg-[var(--accent)] text-white'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Original</span>
            </button>
            <button
              type="button"
              onClick={() => setFullscreen(!fullscreen)}
              aria-label={fullscreen ? 'Exit full screen' : 'Enter full screen'}
              title={fullscreen ? 'Exit full screen' : 'Full-screen preview'}
              className="inline-flex h-7 w-7 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      )}

      {/* Status bar */}
      {activePhoto && (
        <div className="flex h-7 shrink-0 items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[10px] text-[var(--text-muted)]">
          <div className="flex min-w-0 items-center gap-2 truncate">
            <span className="truncate font-medium text-[var(--text-primary)]">{activePhoto.name}</span>
            <span>·</span>
            <span className="font-mono">
              {activePhoto.width}×{activePhoto.height}
            </span>
            <span className="hidden sm:inline">·</span>
            <span className="hidden uppercase sm:inline">{activePhoto.format}</span>
            <span className="hidden md:inline">·</span>
            <span className="hidden md:inline">
              {(activePhoto.fileSize / 1024).toFixed(activePhoto.fileSize > 1048576 ? 0 : 1)} KB
            </span>
            {activePhoto.isAnimatedFirstFrame && (
              <span className="rounded bg-[var(--warning)]/20 px-1.5 text-[var(--warning)]">
                GIF Frame 1
              </span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {activePreset && (
              <span className="hidden truncate text-[var(--accent)] sm:inline">
                {activePreset.name} ({Math.round(activePhoto.presetIntensity)}%)
              </span>
            )}
            <span>{activePhoto.edited ? 'Edited' : 'Original'}</span>
            <span>·</span>
            <span className="font-mono">{zoom === 0 ? 'Fit' : `${Math.round(zoom * 100)}%`}</span>
            {rendering && <span className="text-[var(--accent)]">Rendering…</span>}
          </div>
        </div>
      )}
    </main>
  );
};
