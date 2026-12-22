import React, { useRef, useState } from 'react';
import { Check, Cpu, Shield, Trash2, Upload, X } from 'lucide-react';
import { deleteCachedModel } from '../ai/modelRegistry';
import { loadLocalOnnxFile } from '../ai/onnxRuntime';
import { useStudioStore } from '../stores/studioStore';

export const SettingsDialog: React.FC = () => {
  const open = useStudioStore((s) => s.settingsOpen);
  const setOpen = useStudioStore((s) => s.setSettingsOpen);
  const capabilities = useStudioStore((s) => s.capabilities);
  const theme = useStudioStore((s) => s.theme);
  const setTheme = useStudioStore((s) => s.setTheme);
  const previewMaxEdge = useStudioStore((s) => s.previewMaxEdge);
  const setPreviewMaxEdge = useStudioStore((s) => s.setPreviewMaxEdge);
  const aiSession = useStudioStore((s) => s.aiSession);
  const setAiSession = useStudioStore((s) => s.setAiSession);
  const companionEnabled = useStudioStore((s) => s.companionEnabled);
  const companionUrl = useStudioStore((s) => s.companionUrl);
  const setCompanionConfig = useStudioStore((s) => s.setCompanionConfig);
  const pushToast = useStudioStore((s) => s.pushToast);

  const [tab, setTab] = useState<'general' | 'capabilities' | 'ai' | 'privacy' | 'shortcuts'>('general');
  const [aiLoading, setAiLoading] = useState(false);
  const [companionStatus, setCompanionStatus] = useState<string>('Not checked');
  const onnxInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const handleLoadOnnx = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAiLoading(true);
    try {
      const session = await loadLocalOnnxFile(file);
      setAiSession(session);
      pushToast(`Loaded local model "${session.modelName}" via ${session.provider.toUpperCase()}.`, 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to load ONNX model.', 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const checkCompanion = async () => {
    if (!companionEnabled) return;
    setCompanionStatus('Checking localhost…');
    try {
      const res = await fetch(`${companionUrl.replace(/\/$/, '')}/health`, { method: 'GET' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { status?: string; version?: string };
      setCompanionStatus(`Connected (${json.status ?? 'ok'} v${json.version ?? '1'})`);
    } catch {
      setCompanionStatus('Unavailable — browser app remains fully operational.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Studio settings"
    >
      <div className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-panel)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Studio Settings</h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close settings"
            className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex border-b border-[var(--border-subtle)] bg-[var(--bg-root)]/40 text-[11px]">
          {(
            [
              ['general', 'General'],
              ['capabilities', 'Capabilities'],
              ['ai', 'AI Models'],
              ['privacy', 'Privacy & Notices'],
              ['shortcuts', 'Shortcuts'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`px-3 py-2 font-medium ${
                tab === k
                  ? 'border-b-2 border-[var(--accent)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="studio-scroll flex-1 space-y-4 overflow-y-auto p-4 text-[11.5px]">
          {tab === 'general' && (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-[var(--text-primary)]">Appearance Theme</div>
                  <div className="text-[10px] text-[var(--text-muted)]">Session-only (not written to persistent storage).</div>
                </div>
                <div className="flex gap-1 rounded bg-[var(--bg-root)] p-0.5">
                  <button type="button" onClick={() => setTheme('dark')} className={`rounded px-3 py-1 text-[11px] ${theme === 'dark' ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)]'}`}>Dark</button>
                  <button type="button" onClick={() => setTheme('light')} className={`rounded px-3 py-1 text-[11px] ${theme === 'light' ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)]'}`}>Light</button>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                <div>
                  <div className="font-medium text-[var(--text-primary)]">Preview Resolution Cap</div>
                  <div className="text-[10px] text-[var(--text-muted)]">Applies to future imports; full-res export always uses original file.</div>
                </div>
                <select
                  value={previewMaxEdge}
                  onChange={(e) => setPreviewMaxEdge(Number(e.target.value) as 1280 | 1600 | 2048)}
                  className="h-8 rounded border border-[var(--border-subtle)] bg-[var(--bg-root)] px-2 text-[11px]"
                >
                  <option value={1280}>1280 px (Fastest)</option>
                  <option value={1600}>1600 px (Balanced)</option>
                  <option value={2048}>2048 px (High Detail)</option>
                </select>
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-3">
                <label className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-[var(--text-primary)]">Optional Localhost Python Companion</div>
                    <div className="text-[10px] text-[var(--text-muted)]">
                      Disabled by default. Never required for GitHub Pages editing or export.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={companionEnabled}
                    onChange={(e) => setCompanionConfig(e.target.checked)}
                    className="accent-[var(--accent)]"
                  />
                </label>
                {companionEnabled && (
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={companionUrl}
                      onChange={(e) => setCompanionConfig(true, e.target.value)}
                      className="h-8 flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-root)] px-2 font-mono text-[11px]"
                    />
                    <button type="button" onClick={() => void checkCompanion()} className="h-8 rounded bg-[var(--bg-elevated)] px-3 text-[11px]">
                      Ping
                    </button>
                  </div>
                )}
                {companionEnabled && (
                  <p className="mt-1 text-[10px] text-[var(--text-muted)]">Status: {companionStatus}</p>
                )}
              </div>
            </>
          )}

          {tab === 'capabilities' && (
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              {capabilities
                ? (
                    [
                      ['WebGL2 Renderer', capabilities.webgl2 ? `Yes (max ${capabilities.webgl2MaxTextureSize}px)` : 'Fallback CPU'],
                      ['Half-Float FBO', capabilities.webgl2FloatFbo ? 'Supported' : 'RGBA8 fallback'],
                      ['WebGPU (AI)', capabilities.webgpu ? 'Available' : 'WASM 1-thread fallback'],
                      ['Cross-Origin Isolated', capabilities.crossOriginIsolated ? 'Yes' : 'No (1-thread WASM safe)'],
                      ['WASM SIMD', capabilities.wasmSimd ? 'Supported' : 'Scalar WASM'],
                      ['OffscreenCanvas', capabilities.offscreenCanvas ? 'Supported' : 'DOM Canvas'],
                      ['Native WebP Encode', capabilities.nativeWebpEncode ? 'Verified' : 'Unavailable'],
                      ['Native AVIF Encode', capabilities.nativeAvifEncode ? 'Verified' : 'Unavailable on this browser'],
                      ['HEIC / HEIF Decoder', 'Lazy libheif-js WASM'],
                      ['TIFF Codec', 'UTIF.js (uncompressed encode)'],
                      ['RAW Decoder', 'Lazy @wasmedia/wlibraw (subset)'],
                      ['Service Worker (PWA)', capabilities.serviceWorkerSupported ? 'Supported' : 'Unavailable'],
                    ] as Array<[string, string]>
                  ).map(([k, v]) => (
                    <div key={k} className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-root)] p-2">
                      <div className="text-[10px] text-[var(--text-muted)]">{k}</div>
                      <div className="mt-0.5 font-medium text-[var(--text-primary)]">{v}</div>
                    </div>
                  ))
                : <p>Probing capabilities…</p>}
            </div>
          )}

          {tab === 'ai' && (
            <div className="space-y-3">
              <input ref={onnxInputRef} type="file" accept=".onnx" className="hidden" onChange={handleLoadOnnx} />
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-root)] p-3">
                <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                  <Cpu className="h-4 w-4 text-[var(--accent)]" />
                  ONNX Runtime Web (Local Only)
                </div>
                <p className="mt-1.5 text-[10.5px] leading-relaxed text-[var(--text-secondary)]">
                  Load any permissively licensed local <code>.onnx</code> image-to-image model (e.g., MIT-licensed SCI low-light enhancement or DnCNN denoising) matching input/output tensor shape <code>float32 [1, 3, H, W]</code> in range <code>[0, 1]</code>. Runs via WebGPU where supported or single-threaded WASM fallback with cosine-blended tiling.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={() => onnxInputRef.current?.click()}
                    className="inline-flex h-8 items-center gap-1.5 rounded bg-[var(--accent)] px-3 text-[11px] font-medium text-white disabled:opacity-50"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {aiLoading ? 'Loading model…' : 'Load Local .onnx File'}
                  </button>
                  {aiSession && (
                    <button
                      type="button"
                      onClick={() => setAiSession(null)}
                      className="inline-flex h-8 items-center gap-1 rounded bg-[var(--danger)]/15 px-3 text-[11px] text-[var(--danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Unload Session
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      void deleteCachedModel();
                      pushToast('Cleared any cached offline AI model storage.', 'info');
                    }}
                    className="inline-flex h-8 items-center gap-1 rounded border border-[var(--border-subtle)] px-3 text-[11px] text-[var(--text-secondary)]"
                  >
                    Clear Model Cache
                  </button>
                </div>
              </div>

              {aiSession && (
                <div className="rounded-md border border-[var(--success)]/40 bg-[var(--success)]/10 p-3 text-[10.5px]">
                  <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                    <Check className="h-3.5 w-3.5 text-[var(--success)]" /> Active: {aiSession.modelName}
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-[var(--text-secondary)]">
                    Provider: {aiSession.provider.toUpperCase()} · Size: {(aiSession.sizeBytes / 1048576).toFixed(2)} MB · In/Out: {aiSession.inputName} → {aiSession.outputName}
                  </div>
                  <div className="mt-0.5 font-mono text-[9.5px] text-[var(--text-muted)] truncate">
                    SHA-256: {aiSession.sha256}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'privacy' && (
            <div className="space-y-3 text-[11px] leading-relaxed text-[var(--text-secondary)]">
              <div className="flex items-start gap-2 rounded-lg border border-[var(--success)]/35 bg-[var(--success)]/10 p-3 text-[var(--text-primary)]">
                <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" />
                <div>
                  <strong>Privacy-First Guarantee:</strong> Photographs stay strictly in temporary browser RAM. There is no account, no analytics, no telemetry, no remote upload, and no automatic IndexedDB/localStorage persistence of photos or edits.
                </div>
              </div>
              <div>
                <h3 className="font-semibold text-[var(--text-primary)]">Third-Party Codec Licenses</h3>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-[10.5px]">
                  <li>React, Vite, Tailwind CSS, Zustand, Zod, exifr, piexifjs, UTIF.js, ONNX Runtime Web, vite-plugin-pwa — <strong>MIT</strong></li>
                  <li>JSZip — <strong>MIT</strong> (dual-licensed MIT OR GPL-3.0)</li>
                  <li>libheif-js — <strong>LGPL-3.0</strong> (dynamically loaded separate chunk for HEIC/HEIF decoding)</li>
                  <li>@wasmedia/wlibraw — <strong>LGPL-2.1-only</strong> (dynamically loaded single-thread WASM worker for supported RAW formats)</li>
                  <li>TypeScript — <strong>Apache-2.0</strong>; Lucide Icons — <strong>ISC</strong></li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'shortcuts' && (
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              {[
                ['Ctrl / Cmd + Z', 'Undo edit'],
                ['Ctrl / Cmd + Y', 'Redo edit'],
                ['Ctrl / Cmd + Shift + Z', 'Redo edit'],
                ['Ctrl / Cmd + E', 'Open Export dialog'],
                ['Ctrl / Cmd + V', 'Paste image from clipboard'],
                ['Hold \\', 'Preview original photo'],
                ['← / →', 'Previous / Next photo'],
                ['Double-click slider', 'Reset control to default'],
                ['Esc', 'Close active dialog'],
              ].map(([key, desc]) => (
                <div key={key} className="flex items-center justify-between rounded border border-[var(--border-subtle)] bg-[var(--bg-root)] px-2.5 py-1.5">
                  <kbd className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-primary)]">
                    {key}
                  </kbd>
                  <span className="text-[10.5px] text-[var(--text-secondary)]">{desc}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
