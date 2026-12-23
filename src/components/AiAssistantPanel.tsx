import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Cpu,
  Sparkles,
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
import { findPresetById } from '../features/presets';
import type { PhotoItem } from '../engine/core/types';
import { useStudioStore } from '../stores/studioStore';
import { SliderControl } from './SliderControl';

interface AiAssistantPanelProps {
  photo: PhotoItem;
}

export const AiAssistantPanel: React.FC<AiAssistantPanelProps> = ({ photo }) => {
  const [showDetails, setShowDetails] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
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

  return (
    <div className="flex flex-col gap-2.5">
      {/* One clean primary button */}
      <button
        type="button"
        onClick={() => runAiProEdit(activeStyle)}
        className="ai-pill-btn flex h-10 w-full items-center justify-center gap-2 rounded-xl px-4 text-[12px] font-semibold"
        title="Automatically analyze and enhance this photo locally (Shift+A)"
      >
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        <span>AI Auto Edit</span>
      </button>

      {/* Clean 4-style segmented pills */}
      <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="AI style">
        {AI_STYLE_META.map((meta) => {
          const isActive = aiPlanState?.style === meta.id;
          return (
            <button
              key={meta.id}
              type="button"
              onClick={() => setAiProStyle(meta.id)}
              aria-pressed={isActive}
              className={`h-8 rounded-lg border px-2 text-[11px] font-medium transition ${
                isActive
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-root)]/60 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
            >
              {meta.label.replace(' Pro', '')}
            </button>
          );
        })}
      </div>

      {/* Minimal active state: Scene name + Intensity slider */}
      {aiPlanState && (
        <div className="ai-enter flex flex-col gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[var(--text-primary)]">
              {aiPlanState.plan.sceneLabel}
            </span>
            <span className="text-[10px] text-[var(--text-muted)]">
              Match {Math.round(aiPlanState.plan.matchScore * 100)}%
            </span>
          </div>

          <div
            onPointerDown={() => commitHistorySnapshot('AI Auto Intensity')}
            onFocus={() => commitHistorySnapshot('AI Auto Intensity')}
          >
            <SliderControl
              label="Strength"
              value={aiPlanState.intensity}
              min={0}
              max={100}
              defaultValue={getAiStyleMeta(aiPlanState.style).defaultIntensity}
              unit="%"
              onChange={setAiProIntensity}
            />
          </div>

          {/* Optional collapsible Details */}
          <button
            type="button"
            onClick={() => setShowDetails((v) => !v)}
            className="flex items-center justify-between pt-0.5 text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            aria-expanded={showDetails}
          >
            <span>{showDetails ? 'Hide details' : 'Details & matched presets'}</span>
            {showDetails ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>

          {showDetails && (
            <div className="flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-2">
              {aiPlanState.plan.deltaPills.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {aiPlanState.plan.deltaPills.map((pill) => (
                    <span
                      key={pill}
                      className="ai-tabular rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[9.5px] text-[var(--text-secondary)]"
                    >
                      {pill}
                    </span>
                  ))}
                </div>
              )}

              {aiPlanState.plan.recommendedPresetIds.length > 0 && (
                <div className="flex flex-col gap-1">
                  {aiPlanState.plan.recommendedPresetIds.map((pid) => {
                    const preset = findPresetById(pid);
                    if (!preset) return null;
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => applyPreset(pid)}
                        className="truncate rounded-md border border-[var(--border-subtle)] bg-[var(--bg-root)]/60 px-2 py-1 text-left text-[10px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
                      >
                        {preset.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Batch apply when multiple photos are selected */}
      {selectedPhotoIds.length >= 2 && (
        <button
          type="button"
          disabled={Boolean(aiBatchProgress)}
          onClick={() => void applyAiProEditToSelected(activeStyle)}
          className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2 text-[11px] font-medium text-[var(--accent)] hover:bg-[var(--accent)]/20 disabled:opacity-60"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="ai-tabular">
            {aiBatchProgress
              ? `Enhancing ${aiBatchProgress.current}/${aiBatchProgress.total}…`
              : `Auto Edit Selected (${selectedPhotoIds.length})`}
          </span>
        </button>
      )}

      {/* Tucked-away advanced tools so default UI stays super simple */}
      <button
        type="button"
        onClick={() => setShowAdvanced((v) => !v)}
        className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        aria-expanded={showAdvanced}
      >
        <span>More tools</span>
        {showAdvanced ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
      </button>

      {showAdvanced && (
        <div className="flex flex-col gap-2">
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

          {aiSession && (
            <SliderControl
              label="Model Blend"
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
            {aiBusy ? `Running ${aiProgress}%` : aiSession ? 'Run Local Model' : 'Load Local .onnx Model'}
          </button>
        </div>
      )}
    </div>
  );
};
