import React, { useRef } from 'react';
import {
  Camera,
  Columns2,
  Download,
  FolderOpen,
  ImagePlus,
  Moon,
  Redo2,
  RotateCcw,
  Settings,
  Sparkles,
  SplitSquareHorizontal,
  Sun,
  Trash2,
  Undo2,
  Wifi,
  WifiOff,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useStudioStore } from '../stores/studioStore';

interface TopToolbarProps {
  onToggleLeft?: () => void;
  onToggleRight?: () => void;
}

const ACCEPTED_TYPES =
  '.jpg,.jpeg,.png,.webp,.avif,.bmp,.gif,.ico,.ppm,.pgm,.heic,.heif,.tif,.tiff,.dng,.cr2,.cr3,.nef,.nrw,.arw,.srf,.sr2,.raf,.orf,.rw2,.pef,.srw,image/*';

export const TopToolbar: React.FC<TopToolbarProps> = ({ onToggleLeft, onToggleRight }) => {
  const singleRef = useRef<HTMLInputElement | null>(null);
  const multiRef = useRef<HTMLInputElement | null>(null);
  const folderRef = useRef<HTMLInputElement | null>(null);

  const photos = useStudioStore((s) => s.photos);
  const activePhotoId = useStudioStore((s) => s.activePhotoId);
  const activePhoto = photos.find((p) => p.id === activePhotoId) ?? null;
  const compareMode = useStudioStore((s) => s.compareMode);
  const zoom = useStudioStore((s) => s.zoom);
  const theme = useStudioStore((s) => s.theme);
  const offlineReady = useStudioStore((s) => s.offlineReady);
  const hasAiPlan = useStudioStore((s) =>
    Boolean(s.activePhotoId && s.aiPlansByPhotoId[s.activePhotoId]),
  );

  const importFiles = useStudioStore((s) => s.importFiles);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);
  const resetActivePhoto = useStudioStore((s) => s.resetActivePhoto);
  const runAiProEdit = useStudioStore((s) => s.runAiProEdit);
  const setCompareMode = useStudioStore((s) => s.setCompareMode);
  const setZoom = useStudioStore((s) => s.setZoom);
  const resetView = useStudioStore((s) => s.resetView);
  const setExportOpen = useStudioStore((s) => s.setExportOpen);
  const setSettingsOpen = useStudioStore((s) => s.setSettingsOpen);
  const setTheme = useStudioStore((s) => s.setTheme);
  const clearSession = useStudioStore((s) => s.clearSession);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files;
    if (list && list.length > 0) {
      void importFiles(Array.from(list));
    }
    e.target.value = '';
  };

  const canUndo = (activePhoto?.historyPast.length ?? 0) > 0;
  const canRedo = (activePhoto?.historyFuture.length ?? 0) > 0;

  return (
    <header className="pro-glass z-20 flex h-[54px] shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-3 shadow-[var(--shadow-sm)] sm:px-3.5">
      {/* Hidden file inputs */}
      <input ref={singleRef} type="file" accept={ACCEPTED_TYPES} className="hidden" onChange={handleFilePick} aria-label="Open photo file input" />
      <input ref={multiRef} type="file" accept={ACCEPTED_TYPES} multiple className="hidden" onChange={handleFilePick} aria-label="Open multiple photos file input" />
      <input
        ref={folderRef}
        type="file"
        multiple
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        {...({ webkitdirectory: '', directory: '' } as any)}
        className="hidden"
        onChange={handleFilePick}
        aria-label="Open folder file input"
      />

      {/* Brand + Open Controls */}
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex items-center gap-2.5 pr-1">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#5b7bff] to-[#8358ff] text-white shadow-[0_4px_14px_var(--ai-glow)] ring-1 ring-white/20">
            <Camera className="h-4 w-4" />
          </div>
          <div className="hidden min-w-0 flex-col leading-tight sm:flex">
            <span className="truncate text-[12.5px] font-semibold tracking-tight text-[var(--text-primary)]">
              Personal and Local Only Studio
            </span>
            <span className="text-[9.5px] font-medium text-[var(--text-muted)]">
              Pro Max · Zero uploads · Offline PWA
            </span>
          </div>
        </div>

        <div className="mx-1 hidden h-5 w-px bg-[var(--border-subtle)] md:block" />

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => singleRef.current?.click()}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[var(--bg-elevated)] px-2.5 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            title="Open local photograph (Ctrl+O)"
          >
            <ImagePlus className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span className="hidden md:inline">Open</span>
          </button>
          <button
            type="button"
            onClick={() => multiRef.current?.click()}
            className="hidden h-8 items-center gap-1 rounded-md px-2 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] lg:inline-flex"
            title="Open multiple photographs"
          >
            Multi
          </button>
          <button
            type="button"
            onClick={() => folderRef.current?.click()}
            className="hidden h-8 items-center gap-1 rounded-md px-2 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] lg:inline-flex"
            title="Open entire folder"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            Folder
          </button>
        </div>
      </div>

      {/* Center editing actions */}
      <div className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel)]/75 p-1 shadow-[var(--shadow-sm)]">
        <button
          type="button"
          onClick={undo}
          disabled={!canUndo}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-35"
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
        >
          <Undo2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={!canRedo}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-35"
          title="Redo (Ctrl+Y)"
          aria-label="Redo"
        >
          <Redo2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={resetActivePhoto}
          disabled={!activePhoto}
          className="hidden h-8 items-center gap-1 rounded-md px-2 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-35 sm:inline-flex"
          title="Reset all adjustments on active photo"
          aria-label="Reset photo"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Reset</span>
        </button>

        <button
          type="button"
          onClick={() => runAiProEdit()}
          disabled={!activePhoto}
          className="ai-pill-btn relative inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-semibold tracking-tight disabled:opacity-40"
          title="AI Pro Edit — local smart analysis (heuristic, not neural AI) · Shift+A"
          aria-label="AI Pro Edit"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>AI Pro</span>
          {hasAiPlan && (
            <span
              className="h-1.5 w-1.5 rounded-full bg-emerald-300 ring-1 ring-white/40"
              aria-hidden="true"
            />
          )}
        </button>

        <div className="mx-1 hidden h-5 w-px bg-[var(--border-subtle)] sm:block" />

        {/* Compare modes */}
        <div className="hidden items-center rounded-md bg-[var(--bg-root)] p-0.5 sm:flex" role="group" aria-label="Comparison view mode">
          <button
            type="button"
            onClick={() => setCompareMode(compareMode === 'split' ? 'edited' : 'split')}
            className={`inline-flex h-7 items-center gap-1 rounded px-2 text-[11px] ${
              compareMode === 'split' ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
            title="Split comparison slider"
            aria-label="Split compare"
          >
            <SplitSquareHorizontal className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Split</span>
          </button>
          <button
            type="button"
            onClick={() => setCompareMode(compareMode === 'side-by-side' ? 'edited' : 'side-by-side')}
            className={`inline-flex h-7 items-center gap-1 rounded px-2 text-[11px] ${
              compareMode === 'side-by-side' ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
            title="Side-by-side comparison"
            aria-label="Side by side compare"
          >
            <Columns2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Zoom controls */}
        <div className="hidden items-center gap-0.5 md:flex">
          <button
            type="button"
            onClick={() => setZoom((zoom || 1) * 0.8)}
            disabled={!activePhoto}
            className="inline-flex h-7 w-7 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:opacity-35"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => (zoom === 0 ? setZoom(1) : resetView())}
            disabled={!activePhoto}
            className="h-7 min-w-[44px] rounded px-1.5 font-mono text-[10.5px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:opacity-35"
            title="Toggle Fit / 100%"
          >
            {zoom === 0 ? 'Fit' : `${Math.round(zoom * 100)}%`}
          </button>
          <button
            type="button"
            onClick={() => setZoom((zoom || 1) * 1.25)}
            disabled={!activePhoto}
            className="inline-flex h-7 w-7 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:opacity-35"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-1">
        {onToggleLeft && (
          <button
            type="button"
            onClick={onToggleLeft}
            className="inline-flex h-8 items-center rounded-md px-2 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] lg:hidden"
          >
            Presets
          </button>
        )}
        {onToggleRight && (
          <button
            type="button"
            onClick={onToggleRight}
            className="inline-flex h-8 items-center rounded-md px-2 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] lg:hidden"
          >
            Edit
          </button>
        )}

        <span
          className={`hidden items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium xl:inline-flex ${
            offlineReady
              ? 'bg-[var(--success)]/15 text-[var(--success)]'
              : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
          }`}
          title={offlineReady ? 'Essential app shell cached for offline use' : 'Service worker caching in progress or unavailable'}
        >
          {offlineReady ? <WifiOff className="h-3 w-3" /> : <Wifi className="h-3 w-3" />}
          {offlineReady ? 'Offline Ready' : 'Local Mode'}
        </span>

        <button
          type="button"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={() => {
            if (photos.length > 0 && !window.confirm('Clear session? All loaded photos, edits, and session presets will be removed from memory.')) {
              return;
            }
            void clearSession();
          }}
          disabled={photos.length === 0}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--danger)]/15 hover:text-[var(--danger)] disabled:opacity-35"
          title="Clear session (release all photos, URLs, and GPU memory)"
          aria-label="Clear session"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          title="Settings, capabilities, AI models & privacy"
          aria-label="Settings"
        >
          <Settings className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => setExportOpen(true)}
          disabled={photos.length === 0}
          className="pro-export-btn inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-[11px] font-semibold disabled:opacity-40"
          title="Export edited photograph(s) (Ctrl+E)"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Export</span>
        </button>
      </div>
    </header>
  );
};
