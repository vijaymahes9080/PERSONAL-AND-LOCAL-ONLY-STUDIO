import React, { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { detectBrowserCapabilities } from '../codecs/capabilities';
import { EditorCanvas } from '../components/EditorCanvas';
import { ExportDialog } from '../components/ExportDialog';
import { Filmstrip } from '../components/Filmstrip';
import { LeftSidebar } from '../components/LeftSidebar';
import { RightSidebar } from '../components/RightSidebar';
import { SettingsDialog } from '../components/SettingsDialog';
import { TopToolbar } from '../components/TopToolbar';
import { useStudioStore } from '../stores/studioStore';

export const App: React.FC = () => {
  const [mobilePanel, setMobilePanel] = useState<'none' | 'presets' | 'edit'>('none');
  const fullscreen = useStudioStore((s) => s.fullscreen);
  const toasts = useStudioStore((s) => s.toasts);
  const dismissToast = useStudioStore((s) => s.dismissToast);
  const setCapabilities = useStudioStore((s) => s.setCapabilities);
  const setOfflineReady = useStudioStore((s) => s.setOfflineReady);
  const setUpdateAvailable = useStudioStore((s) => s.setUpdateAvailable);
  const updateAvailable = useStudioStore((s) => s.updateAvailable);

  const {
    updateServiceWorker,
  } = useRegisterSW({
    onOfflineReady() {
      setOfflineReady(true);
    },
    onNeedRefresh() {
      setUpdateAvailable(true);
    },
    onRegisterError() {
      setOfflineReady(false);
    },
  });

  // Detect real browser capabilities once on boot
  useEffect(() => {
    void detectBrowserCapabilities().then((caps) => setCapabilities(caps));
  }, [setCapabilities]);

  // Warn user before leaving if unsaved in-memory edits exist
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (useStudioStore.getState().hasUnsavedEdits()) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  // Clipboard image paste (Ctrl+V) + global keyboard shortcuts
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const files: File[] = [];
      for (const item of Array.from(items)) {
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) files.push(f);
        }
      }
      if (files.length > 0) {
        void useStudioStore.getState().importFiles(files);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        Boolean(target?.isContentEditable);

      if (e.key === 'Escape') {
        useStudioStore.getState().setExportOpen(false);
        useStudioStore.getState().setSettingsOpen(false);
        setMobilePanel('none');
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !isInput) {
        e.preventDefault();
        if (e.shiftKey) useStudioStore.getState().redo();
        else useStudioStore.getState().undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !isInput) {
        e.preventDefault();
        useStudioStore.getState().redo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        if (useStudioStore.getState().photos.length > 0) {
          useStudioStore.getState().setExportOpen(true);
        }
        return;
      }
      if (!isInput && !e.ctrlKey && !e.metaKey && !e.altKey && e.shiftKey && e.key.toLowerCase() === 'a') {
        if (useStudioStore.getState().activePhotoId) {
          e.preventDefault();
          useStudioStore.getState().runAiProEdit();
        }
        return;
      }
      if (!isInput && e.key === '\\') {
        useStudioStore.getState().setHoldingOriginal(true);
      }
      if (!isInput && e.key === 'ArrowLeft') {
        useStudioStore.getState().stepPhoto(-1);
      }
      if (!isInput && e.key === 'ArrowRight') {
        useStudioStore.getState().stepPhoto(1);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === '\\') useStudioStore.getState().setHoldingOriginal(false);
    };

    window.addEventListener('paste', onPaste);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('paste', onPaste);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[var(--bg-root)] text-[var(--text-primary)]">
      {!fullscreen && (
        <TopToolbar
          onToggleLeft={() => setMobilePanel((p) => (p === 'presets' ? 'none' : 'presets'))}
          onToggleRight={() => setMobilePanel((p) => (p === 'edit' ? 'none' : 'edit'))}
        />
      )}

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Desktop Left Sidebar */}
        {!fullscreen && (
          <div className="hidden h-full lg:flex">
            <LeftSidebar />
          </div>
        )}

        {/* Central Canvas Viewport */}
        <EditorCanvas />

        {/* Desktop Right Sidebar */}
        {!fullscreen && (
          <div className="hidden h-full lg:flex">
            <RightSidebar />
          </div>
        )}

        {/* Mobile / Tablet Collapsible Bottom/Side Sheets */}
        {mobilePanel !== 'none' && !fullscreen && (
          <div className="fixed inset-x-0 bottom-0 top-12 z-40 flex flex-col bg-[var(--bg-surface)] lg:hidden">
            {mobilePanel === 'presets' ? (
              <LeftSidebar onCloseMobile={() => setMobilePanel('none')} />
            ) : (
              <RightSidebar onCloseMobile={() => setMobilePanel('none')} />
            )}
          </div>
        )}
      </div>

      {!fullscreen && <Filmstrip />}

      <ExportDialog />
      <SettingsDialog />

      {/* PWA Update Available Banner */}
      {updateAvailable && (
        <div className="fixed bottom-4 left-4 z-50 flex items-center gap-3 rounded-lg border border-[var(--accent)] bg-[var(--bg-panel)] px-3 py-2 text-[11px] shadow-xl">
          <span>A new version of Local Studio is ready.</span>
          <button
            type="button"
            onClick={() => void updateServiceWorker(true)}
            className="inline-flex items-center gap-1 rounded bg-[var(--accent)] px-2.5 py-1 font-semibold text-white"
          >
            <RefreshCw className="h-3 w-3" /> Reload
          </button>
          <button type="button" onClick={() => setUpdateAvailable(false)} aria-label="Dismiss update notification">
            <X className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          </button>
        </div>
      )}

      {/* Toast Notifications */}
      <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex max-w-sm items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[11px] shadow-lg backdrop-blur ${
              t.tone === 'error'
                ? 'border-[var(--danger)]/60 bg-[var(--bg-panel)] text-[var(--danger)]'
                : t.tone === 'warning'
                  ? 'border-[var(--warning)]/60 bg-[var(--bg-panel)] text-[var(--warning)]'
                  : t.tone === 'success'
                    ? 'border-[var(--success)]/60 bg-[var(--bg-panel)] text-[var(--text-primary)]'
                    : 'border-[var(--border-strong)] bg-[var(--bg-panel)] text-[var(--text-primary)]'
            }`}
          >
            <span>{t.text}</span>
            <button type="button" onClick={() => dismissToast(t.id)} aria-label="Dismiss message">
              <X className="h-3 w-3 opacity-60 hover:opacity-100" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
