import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Info,
  Layers,
  Moon,
  Mountain,
  Sparkles,
  Sun,
  Sunset,
  User,
  Wand2,
} from 'lucide-react';
import {
  AI_STYLE_META,
  getAiStyleMeta,
  type AiStyleId,
} from '../features/enhancement/aiProEditor';
import {
  computeAutoColorAndLight,
  computeAutoEnhanceAndDenoise,
} from '../features/enhancement/autoEnhance';
import type { SceneIssue, SceneType } from '../features/enhancement/sceneAnalyzer';
import {
  findPresetById,
  getPresetCollectionCode,
  PRESET_COLLECTIONS,
} from '../features/presets';
import type { PhotoItem } from '../engine/core/types';
import { useStudioStore } from '../stores/studioStore';
import { SliderControl } from './SliderControl';

interface AiAssistantPanelProps {
  photo: PhotoItem;
}

const SCENE_ICONS: Record<SceneType, React.FC<{ className?: string }>> = {
  portrait: User,
  'golden-hour': Sunset,
  landscape: Mountain,
  'night-low-light': Moon,
  'bright-high-key': Sun,
  monochrome: Layers,
  general: Sparkles,
};

function formatPresetBadge(presetId: string): { name: string; code: string } | null {
  const preset = findPresetById(presetId);
  if (!preset) return null;
  const colCode = getPresetCollectionCode(preset);
  const col = PRESET_COLLECTIONS.find((c) => c.code === colCode);
  return {
    name: preset.name,
    code: col ? `${col.num} ${col.code}` : colCode,
  };
}

const IssueChip: React.FC<{ issue: SceneIssue }> = ({ issue }) => {
  const toneClass =
    issue.tone === 'warning'
      ? 'border-[var(--warning)]/35 bg-[var(--warning)]/10 text-[var(--warning)]'
      : issue.tone === 'success'
        ? 'border-[var(--success)]/35 bg-[var(--success)]/10 text-[var(--success)]'
        : 'border-[var(--accent)]/35 bg-[var(--accent)]/10 text-[var(--accent)]';

  const Icon =
    issue.tone === 'warning'
      ? AlertTriangle
      : issue.tone === 'success'
        ? CheckCircle2
        : Info;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9.5px] font-medium leading-none ${toneClass}`}
    >
      <Icon className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
      <span>{issue.label}</span>
    </span>
  );
};

export const AiAssistantPanel: React.FC<AiAssistantPanelProps> = ({ photo }) => {
  const [showDeltas, setShowDeltas] = useState(true);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiProgress, setAiProgress] = useState(0);
  const [aiBlend, setAiBlend] = useState(85);

  const selectedPhotoIds = useStudioStore((s) => s.selectedPhotoIds);
  const aiSession = useStudioStore((s) => s.aiSession);
  const aiPlanState = useStudioStore((s) => s.aiPlansByPhotoId[photo.id] ?? null);
  const aiBatchProgress = useStudioStore((s) => s.aiBatchProgress);

  const runAiProEdit = useStudioStore((s) => s.runAiProEdit);
  const setAiProStyle = useStudioStore((s) => s.setAiProStyle);
  const setAiProIntensity = useStudioStore((s) => s.setAiProIntensity);
  const applyAiProEditToSelected = useStudioStore((s) => s.applyAiProEditToSelected);
  const applyPreset = useStudioStore((s) => s.applyPreset);
  const updateAdjustments = useStudioStore((s) => s.updateAdjustments);
  const commitHistorySnapshot = useStudioStore((s) => s.commitHistorySnapshot);
  const replacePhotoPreview = useStudioStore((s) => s.replacePhotoPreview);
  const setSettingsOpen = useStudioStore((s) => s.setSettingsOpen);
  const pushToast = useStudioStore((s) => s.pushToast);

  const activeStyle: AiStyleId = aiPlanState?.style ?? 'natural-pro';
  const adj = photo.adjustments;

  const handleRunNeuralAi = async () => {
    if (!aiSession) {
      setSettingsOpen(true);
      pushToast('Load a verified local .onnx model in Settings → AI Models first.', 'info');
      return;
    }
    setAiBusy(true);
    setAiProgress(0);
    try {
      const enhanced = await aiSession.runTiled(photo.previewData, {
        blend: aiBlend / 100,
        onProgress: (pct) => setAiProgress(pct),
      });
      replacePhotoPreview(photo.id, enhanced);
      pushToast(
        `Applied local neural model (${aiSession.provider.toUpperCase()}) with tiled blending.`,
        'success',
      );
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Local neural inference failed.', 'error');
    } finally {
      setAiBusy(false);
    }
  };

  const SceneIcon = aiPlanState ? SCENE_ICONS[aiPlanState.plan.scene] : Sparkles;

  return (
    <div className="flex flex-col gap-2.5">
      {/* Honest mode caption */}
      <div className="flex items-center justify-between text-[9.5px] text-[var(--text-muted)]">
        <span>Local Smart Analysis · zero uploads</span>
        <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-medium text-[var(--text-secondary)]">
          Heuristic
        </span>
      </div>

      {/* Hero AI Pro Edit trigger */}
      <button
        type="button"
        onClick={() => runAiProEdit(activeStyle)}
        className="ai-pill-btn flex h-9 w-full items-center justify-between rounded-lg px-3 text-[11.5px] font-semibold"
        title="Analyze image pixels locally and apply multi-stage pro adjustments (Shift+A)"
      >
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{aiPlanState ? 'Re-Analyze & Pro Edit' : 'AI Pro Edit'}</span>
        </span>
        <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-white/95">
          ⇧A
        </kbd>
      </button>

      {/* 2x2 Adaptive Style Grid */}
      <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="AI Pro style modes">
        {AI_STYLE_META.map((meta) => {
          const isActive = aiPlanState?.style === meta.id;
          return (
            <button
              key={meta.id}
              type="button"
              onClick={() => setAiProStyle(meta.id)}
              aria-pressed={isActive}
              className={`group flex min-h-[42px] flex-col justify-between rounded-lg border px-2 py-1.5 text-left transition ${
                isActive
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]/40'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-root)]/70 hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <span
                className="mb-1 block h-1.5 w-full rounded-full opacity-90"
                style={{ background: meta.swatch }}
                aria-hidden="true"
              />
              <span className="text-[10.5px] font-semibold leading-tight text-[var(--text-primary)]">
                {meta.label}
              </span>
              <span className="text-[9px] leading-tight text-[var(--text-muted)]">
                {meta.subtitle}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Scene Intelligence Card */}
      {aiPlanState && (
        <div className="ai-card ai-enter flex flex-col gap-2 rounded-lg p-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--accent-soft)] text-[var(--accent)]">
                <SceneIcon className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="truncate text-[11px] font-semibold leading-tight text-[var(--text-primary)]">
                  {aiPlanState.plan.sceneLabel}
                </div>
                <div className="text-[9px] text-[var(--text-muted)]">
                  {getAiStyleMeta(aiPlanState.style).label} recipe
                </div>
              </div>
            </div>
            <span className="ai-tabular shrink-0 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[9.5px] font-semibold text-[var(--text-primary)]">
              Match {Math.round(aiPlanState.plan.matchScore * 100)}%
            </span>
          </div>

          {/* Mini Tonal Headroom Bar (p02 - p50 - p98) */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[9px] text-[var(--text-muted)]">
              <span>Tonal Headroom</span>
              <span className="ai-tabular font-mono">
                {Math.round(aiPlanState.plan.features.p02Luma * 100)}–
                {Math.round(aiPlanState.plan.features.p50Luma * 100)}–
                {Math.round(aiPlanState.plan.features.p98Luma * 100)}
              </span>
            </div>
            <div
              className="relative h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-root)] ring-1 ring-[var(--border-subtle)]"
              aria-hidden="true"
            >
              <div
                className="absolute inset-y-0 rounded-full"
                style={{
                  left: `${Math.max(0, Math.min(92, aiPlanState.plan.features.p02Luma * 100))}%`,
                  width: `${Math.max(
                    6,
                    Math.min(
                      100,
                      (aiPlanState.plan.features.p98Luma - aiPlanState.plan.features.p02Luma) * 100,
                    ),
                  )}%`,
                  background: 'linear-gradient(90deg, var(--ai-accent-start), var(--ai-accent-end))',
                }}
              />
              <div
                className="absolute inset-y-0 w-0.5 bg-white shadow"
                style={{
                  left: `${Math.max(0, Math.min(99, aiPlanState.plan.features.p50Luma * 100))}%`,
                }}
              />
            </div>
          </div>

          {/* Diagnostic Chips */}
          <div className="flex flex-wrap gap-1">
            {aiPlanState.plan.issues.map((issue) => (
              <IssueChip key={issue.id} issue={issue} />
            ))}
          </div>

          {/* Precision Intensity Slider */}
          <div className="border-t border-[var(--border-subtle)] pt-1.5">
            <div
              onPointerDown={() => commitHistorySnapshot('AI Pro Intensity')}
              onFocus={() => commitHistorySnapshot('AI Pro Intensity')}
            >
              <SliderControl
                label="AI Intensity"
                value={aiPlanState.intensity}
                min={0}
                max={100}
                defaultValue={getAiStyleMeta(aiPlanState.style).defaultIntensity}
                unit="%"
                onChange={setAiProIntensity}
              />
            </div>
            {aiPlanState.modified && (
              <div className="mt-1 flex items-center gap-1 text-[9.5px] text-[var(--warning)]">
                <AlertTriangle className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                <span>Manual edits applied — moving Intensity re-blends from baseline.</span>
              </div>
            )}
          </div>

          {/* Expandable Applied Edits Delta Pills */}
          {aiPlanState.plan.deltaPills.length > 0 && (
            <div className="border-t border-[var(--border-subtle)] pt-1.5">
              <button
                type="button"
                onClick={() => setShowDeltas((v) => !v)}
                className="flex w-full items-center justify-between text-[9.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                aria-expanded={showDeltas}
              >
                <span>Applied Edits ({aiPlanState.plan.deltaPills.length})</span>
                {showDeltas ? (
                  <ChevronUp className="h-3 w-3 text-[var(--text-muted)]" />
                ) : (
                  <ChevronDown className="h-3 w-3 text-[var(--text-muted)]" />
                )}
              </button>
              {showDeltas && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {aiPlanState.plan.deltaPills.map((pill) => (
                    <span
                      key={pill}
                      className="ai-tabular rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[9.5px] text-[var(--text-primary)] ring-1 ring-[var(--border-subtle)]"
                    >
                      {pill}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Top 3 Matched Presets */}
          {aiPlanState.plan.recommendedPresetIds.length > 0 && (
            <div className="border-t border-[var(--border-subtle)] pt-1.5">
              <div className="mb-1 text-[9.5px] font-medium text-[var(--text-secondary)]">
                Matched Presets
              </div>
              <div className="flex flex-col gap-1">
                {aiPlanState.plan.recommendedPresetIds.map((pid) => {
                  const info = formatPresetBadge(pid);
                  if (!info) return null;
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => applyPreset(pid)}
                      className="flex items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-root)]/70 px-2 py-1 text-left text-[10px] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
                    >
                      <span className="truncate font-medium text-[var(--text-primary)]">
                        {info.name}
                      </span>
                      <span className="ai-tabular shrink-0 rounded bg-[var(--bg-elevated)] px-1 py-0.5 font-mono text-[8.5px] text-[var(--text-muted)]">
                        {info.code}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Contextual Batch Action */}
      {selectedPhotoIds.length >= 2 && (
        <button
          type="button"
          disabled={Boolean(aiBatchProgress)}
          onClick={() => void applyAiProEditToSelected(activeStyle)}
          className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2 text-[10.5px] font-semibold text-[var(--accent)] hover:bg-[var(--accent)]/20 disabled:opacity-60"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="ai-tabular">
            {aiBatchProgress
              ? `Analyzing ${aiBatchProgress.current}/${aiBatchProgress.total}…`
              : `AI Edit Selected (${selectedPhotoIds.length})`}
          </span>
        </button>
      )}

      {/* Divider + Quick Deterministic Math */}
      <div className="border-t border-[var(--border-subtle)] pt-2">
        <div className="mb-1 text-[9.5px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
          Quick Math (Deterministic)
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              const { next, analysis } = computeAutoColorAndLight(photo.previewData, adj);
              updateAdjustments(() => next, { recordHistory: true, label: 'Auto Colour & Light' });
              pushToast(`Auto balanced: ${analysis.summary.join(', ')}.`, 'success');
            }}
            className="inline-flex h-7 items-center justify-center gap-1 rounded-md bg-[var(--bg-elevated)] px-2 text-[10px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <Wand2 className="h-3 w-3 text-[var(--accent)]" /> Auto Tone
          </button>
          <button
            type="button"
            onClick={() => {
              const { next, analysis } = computeAutoEnhanceAndDenoise(photo.previewData, adj);
              updateAdjustments(() => next, { recordHistory: true, label: 'Auto Enhance & Denoise' });
              pushToast(
                `Low-light & denoise applied (est. noise ${(analysis.estimatedNoiseSigma * 100).toFixed(1)}%).`,
                'success',
              );
            }}
            className="inline-flex h-7 items-center justify-center gap-1 rounded-md bg-[var(--bg-elevated)] px-2 text-[10px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <Sparkles className="h-3 w-3 text-[var(--accent-violet)]" /> Denoise
          </button>
        </div>
      </div>

      {/* Optional Local Neural ONNX Model Loader */}
      <div className="border-t border-[var(--border-subtle)] pt-2">
        <div className="mb-1 flex items-center justify-between text-[9.5px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
          <span>Neural AI (Local ONNX)</span>
          <span className={aiSession ? 'text-[var(--success)]' : 'text-[var(--text-muted)]'}>
            {aiSession ? aiSession.provider.toUpperCase() : 'Optional'}
          </span>
        </div>
        {aiSession && (
          <SliderControl
            label="AI Blend"
            value={aiBlend}
            min={0}
            max={100}
            defaultValue={85}
            unit="%"
            onChange={setAiBlend}
          />
        )}
        <button
          type="button"
          disabled={aiBusy}
          onClick={() => void handleRunNeuralAi()}
          className="inline-flex h-7 w-full items-center justify-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-root)] px-2 text-[10px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-50"
        >
          <Cpu className="h-3 w-3 text-[var(--accent)]" />
          {aiBusy ? `Running ${aiProgress}%` : aiSession ? 'Run Local Model' : 'Load .onnx Model'}
        </button>
      </div>
    </div>
  );
};
