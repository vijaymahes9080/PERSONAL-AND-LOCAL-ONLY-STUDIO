import React from 'react';
import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Copy,
  ClipboardPaste,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { useStudioStore } from '../stores/studioStore';

export const Filmstrip: React.FC = () => {
  const photos = useStudioStore((s) => s.photos);
  const activePhotoId = useStudioStore((s) => s.activePhotoId);
  const selectedPhotoIds = useStudioStore((s) => s.selectedPhotoIds);
  const copiedAdjustments = useStudioStore((s) => s.copiedAdjustments);
  const selectPhoto = useStudioStore((s) => s.selectPhoto);
  const toggleSelectPhoto = useStudioStore((s) => s.toggleSelectPhoto);
  const selectAllPhotos = useStudioStore((s) => s.selectAllPhotos);
  const stepPhoto = useStudioStore((s) => s.stepPhoto);
  const removePhoto = useStudioStore((s) => s.removePhoto);
  const copyAdjustments = useStudioStore((s) => s.copyAdjustments);
  const pasteAdjustments = useStudioStore((s) => s.pasteAdjustments);
  const resetSelectedPhotos = useStudioStore((s) => s.resetSelectedPhotos);
  const applyPresetToSelected = useStudioStore((s) => s.applyPresetToSelected);
  const activePhoto = photos.find((p) => p.id === activePhotoId);

  if (photos.length === 0) return null;

  return (
    <footer className="pro-glass z-10 flex shrink-0 flex-col border-t border-[var(--border-subtle)] shadow-[var(--shadow-md)]">
      {/* Batch action bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-3 py-1 text-[10.5px]">
        <div className="flex items-center gap-2 text-[var(--text-secondary)]">
          <span className="font-medium text-[var(--text-primary)]">
            {photos.length} photo{photos.length > 1 ? 's' : ''}
          </span>
          <span>·</span>
          <span>{selectedPhotoIds.length} selected</span>
          <button
            type="button"
            onClick={selectAllPhotos}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <CheckSquare className="h-3 w-3" /> All
          </button>
          <button
            type="button"
            onClick={() => stepPhoto(-1)}
            aria-label="Previous photo"
            className="rounded p-0.5 hover:bg-[var(--bg-hover)]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => stepPhoto(1)}
            aria-label="Next photo"
            className="rounded p-0.5 hover:bg-[var(--bg-hover)]"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={copyAdjustments}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <Copy className="h-3 w-3" /> Copy
          </button>
          <button
            type="button"
            onClick={() => pasteAdjustments(true)}
            disabled={!copiedAdjustments}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-35"
          >
            <ClipboardPaste className="h-3 w-3" /> Paste ({selectedPhotoIds.length})
          </button>
          {activePhoto?.activePresetId && selectedPhotoIds.length > 1 && (
            <button
              type="button"
              onClick={() =>
                applyPresetToSelected(activePhoto.activePresetId!, activePhoto.presetIntensity)
              }
              className="inline-flex items-center gap-1 rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[var(--accent)] hover:opacity-90"
            >
              <Sparkles className="h-3 w-3" /> Apply Preset to Selected
            </button>
          )}
          <button
            type="button"
            onClick={resetSelectedPhotos}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="h-3 w-3" /> Reset Sel
          </button>
        </div>
      </div>

      {/* Horizontal thumbnail strip */}
      <div className="studio-scroll flex items-center gap-2 overflow-x-auto px-3 py-2">
        {photos.map((photo) => {
          const isActive = photo.id === activePhotoId;
          const isSel = selectedPhotoIds.includes(photo.id);
          return (
            <div
              key={photo.id}
              onClick={(e) => {
                if (e.shiftKey || e.ctrlKey || e.metaKey) {
                  toggleSelectPhoto(photo.id, true);
                } else {
                  selectPhoto(photo.id);
                }
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  selectPhoto(photo.id);
                }
              }}
              aria-label={`Select photo ${photo.name}`}
              className={`group relative h-[60px] w-[86px] shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 shadow-[var(--shadow-sm)] transition duration-150 ${
                isActive
                  ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/30'
                  : isSel
                    ? 'border-[var(--accent-violet)]/85'
                    : 'border-transparent hover:-translate-y-0.5 hover:border-[var(--border-strong)]'
              }`}
            >
              {photo.thumbnailUrl ? (
                <img
                  src={photo.thumbnailUrl}
                  alt={photo.name}
                  className="h-full w-full object-cover"
                  draggable={false}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[var(--bg-elevated)] text-[9px] text-[var(--text-muted)]">
                  {photo.format.toUpperCase()}
                </div>
              )}

              {/* Edited indicator dot */}
              {photo.edited && (
                <span
                  title="Edited"
                  className="absolute bottom-1 left-1 h-2 w-2 rounded-full bg-[var(--accent)] ring-1 ring-black/60"
                />
              )}

              {/* Multi-select checkbox */}
              <input
                type="checkbox"
                checked={isSel}
                aria-label={`Include ${photo.name} in batch selection`}
                onClick={(e) => e.stopPropagation()}
                onChange={() => toggleSelectPhoto(photo.id, true)}
                className="absolute left-1 top-1 h-3 w-3 accent-[var(--accent)] opacity-80 group-hover:opacity-100"
              />

              {/* Remove button */}
              <button
                type="button"
                aria-label={`Remove ${photo.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  removePhoto(photo.id);
                }}
                className="absolute right-0.5 top-0.5 hidden h-4 w-4 items-center justify-center rounded-full bg-black/70 text-white hover:bg-[var(--danger)] group-hover:flex"
              >
                <X className="h-2.5 w-2.5" />
              </button>

              {/* Format badge */}
              <span className="absolute bottom-0.5 right-1 rounded bg-black/65 px-1 text-[8px] font-medium uppercase text-white/90">
                {photo.format}
              </span>
            </div>
          );
        })}
      </div>
    </footer>
  );
};
