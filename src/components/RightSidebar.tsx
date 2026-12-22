import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  Cpu,
  Eye,
  EyeOff,
  Pipette,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  computeAutoColorAndLight,
  computeAutoEnhanceAndDenoise,
  computeAutoWhiteBalance,
} from '../features/enhancement/autoEnhance';
import { formatExposureTime } from '../codecs/exif';
import {
  computeCenteredCrop,
  getAspectRatioNumeric,
  getOrientedDimensions,
} from '../engine/transforms/geometry';
import { createNeutralHsl } from '../engine/core/defaults';
import { HSL_CHANNELS, type CropAspectRatio, type HslChannel, type SelectiveMask } from '../engine/core/types';
import { useStudioStore } from '../stores/studioStore';
import { ColorWheelControl } from './ColorWheelControl';
import { CurveEditor } from './CurveEditor';
import { HistogramPanel } from './HistogramPanel';
import { SliderControl } from './SliderControl';

const Section: React.FC<{
  title: string;
  open: boolean;
  onToggle: () => void;
  onReset?: () => void;
  badge?: string;
  children: React.ReactNode;
}> = ({ title, open, onToggle, onReset, badge, children }) => (
  <div className="border-b border-[var(--border-subtle)]">
    <div className="flex items-center justify-between px-3 py-2 hover:bg-[var(--bg-hover)]/40">
      <button
        type="button"
        onClick={onToggle}
        className="flex flex-1 items-center gap-1.5 text-left text-[11px] font-semibold tracking-wide text-[var(--text-primary)]"
        aria-expanded={open}
      >
        {open ? <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" /> : <ChevronRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />}
        <span>{title}</span>
        {badge ? (
          <span className="ml-1 rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[9px] font-medium text-[var(--accent)]">
            {badge}
          </span>
        ) : null}
      </button>
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          aria-label={`Reset ${title}`}
          title={`Reset ${title}`}
          className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
        >
          <RotateCcw className="h-3 w-3" />
        </button>
      )}
    </div>
    {open && <div className="flex flex-col gap-1.5 px-3 pb-3 pt-0.5">{children}</div>}
  </div>
);

const ASPECT_OPTIONS: CropAspectRatio[] = [
  'free',
  'original',
  '1:1',
  '4:5',
  '3:4',
  '3:2',
  '4:3',
  '16:9',
  '9:16',
  'custom',
];

const HSL_DOT: Record<HslChannel, string> = {
  red: '#ef4444',
  orange: '#f97316',
  yellow: '#eab308',
  green: '#22c55e',
  aqua: '#06b6d4',
  blue: '#3b82f6',
  purple: '#8b5cf6',
  magenta: '#ec4899',
};

export const RightSidebar: React.FC<{ onCloseMobile?: () => void }> = ({ onCloseMobile }) => {
  const [openSec, setOpenSec] = useState<Record<string, boolean>>({
    auto: true,
    light: true,
    colour: true,
    curves: false,
    hsl: false,
    grading: false,
    detail: false,
    effects: false,
    transform: false,
    masks: false,
    exif: false,
  });
  const [hslChannel, setHslChannel] = useState<HslChannel>('red');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiProgress, setAiProgress] = useState(0);
  const [aiBlend, setAiBlend] = useState(85);

  const photos = useStudioStore((s) => s.photos);
  const activePhotoId = useStudioStore((s) => s.activePhotoId);
  const photo = photos.find((p) => p.id === activePhotoId) ?? null;
  const activeTool = useStudioStore((s) => s.activeTool);
  const activeMaskId = useStudioStore((s) => s.activeMaskId);
  const showMaskOverlay = useStudioStore((s) => s.showMaskOverlay);
  const brushSettings = useStudioStore((s) => s.brushSettings);
  const aiSession = useStudioStore((s) => s.aiSession);

  const updateAdjustments = useStudioStore((s) => s.updateAdjustments);
  const commitHistorySnapshot = useStudioStore((s) => s.commitHistorySnapshot);
  const resetSection = useStudioStore((s) => s.resetSection);
  const setActiveTool = useStudioStore((s) => s.setActiveTool);
  const addMask = useStudioStore((s) => s.addMask);
  const duplicateMask = useStudioStore((s) => s.duplicateMask);
  const deleteMask = useStudioStore((s) => s.deleteMask);
  const updateMask = useStudioStore((s) => s.updateMask);
  const setActiveMaskId = useStudioStore((s) => s.setActiveMaskId);
  const setShowMaskOverlay = useStudioStore((s) => s.setShowMaskOverlay);
  const setBrushSettings = useStudioStore((s) => s.setBrushSettings);
  const replacePhotoPreview = useStudioStore((s) => s.replacePhotoPreview);
  const setSettingsOpen = useStudioStore((s) => s.setSettingsOpen);
  const pushToast = useStudioStore((s) => s.pushToast);

  const toggle = (key: string) => setOpenSec((s) => ({ ...s, [key]: !s[key] }));

  if (!photo) {
    return (
      <aside className="flex h-full w-full flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:w-[296px] lg:shrink-0">
        <HistogramPanel />
        <div className="flex flex-1 items-center justify-center p-6 text-center text-[11.5px] text-[var(--text-muted)]">
          Upload a photograph to access tone, colour, curves, HSL, grading, masking, and local enhancement controls.
        </div>
      </aside>
    );
  }

  const adj = photo.adjustments;
  const activeMask = photo.masks.find((m) => m.id === activeMaskId) ?? null;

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
    <aside className="flex h-full w-full flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:w-[296px] lg:shrink-0">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3 py-1.5 lg:hidden">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          Adjustments
        </span>
        {onCloseMobile && (
          <button type="button" onClick={onCloseMobile} className="text-[11px] text-[var(--accent)]">
            Done
          </button>
        )}
      </div>

      <HistogramPanel />

      <div className="studio-scroll flex-1 overflow-y-auto">
        {/* AUTO ENHANCEMENT (Clearly Distinguishing Algorithmic vs Neural AI!) */}
        <Section title="Auto Enhancement" open={Boolean(openSec.auto)} onToggle={() => toggle('auto')}>
          <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            Algorithmic (Deterministic Pixel Math)
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                const { next, analysis } = computeAutoColorAndLight(photo.previewData, adj);
                updateAdjustments(() => next, { recordHistory: true, label: 'Auto Colour & Light' });
                pushToast(`Auto balanced: ${analysis.summary.join(', ')}.`, 'success');
              }}
              className="inline-flex h-8 items-center justify-center gap-1 rounded-md bg-[var(--bg-elevated)] px-2 text-[10.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <Wand2 className="h-3.5 w-3.5 text-[var(--accent)]" /> Auto Tone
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
              className="inline-flex h-8 items-center justify-center gap-1 rounded-md bg-[var(--bg-elevated)] px-2 text-[10.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent-violet)]" /> Denoise
            </button>
          </div>

          <div className="mt-2 border-t border-[var(--border-subtle)] pt-2">
            <div className="mb-1 flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              <span>Neural AI (Local ONNX)</span>
              <span className={aiSession ? 'text-[var(--success)]' : 'text-[var(--text-muted)]'}>
                {aiSession ? aiSession.provider.toUpperCase() : 'No model'}
              </span>
            </div>
            {aiSession && (
              <SliderControl label="AI Blend" value={aiBlend} min={0} max={100} defaultValue={85} unit="%" onChange={setAiBlend} />
            )}
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={aiBusy}
                onClick={() => void handleRunNeuralAi()}
                className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-root)] px-2 text-[10.5px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-50"
              >
                <Cpu className="h-3.5 w-3.5 text-[var(--accent)]" />
                {aiBusy ? `Running ${aiProgress}%` : aiSession ? 'Run Local Model' : 'Load .onnx Model'}
              </button>
            </div>
            <p className="mt-1 text-[9.5px] leading-snug text-[var(--text-muted)]">
              Algorithmic adjustments are NOT neural AI. Local ONNX models run via WebGPU or single-thread WASM.
            </p>
          </div>
        </Section>

        {/* LIGHT & TONE */}
        <Section title="Light & Tone" open={Boolean(openSec.light)} onToggle={() => toggle('light')} onReset={() => resetSection('light')}>
          <SliderControl label="Exposure" value={adj.light.exposure} min={-5} max={5} step={0.05} unit="EV" onChange={(v) => updateAdjustments((p) => ({ ...p, light: { ...p.light, exposure: v } }))} onCommit={() => commitHistorySnapshot('Exposure')} />
          <SliderControl label="Brightness" value={adj.light.brightness} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, light: { ...p.light, brightness: v } }))} onCommit={() => commitHistorySnapshot('Brightness')} />
          <SliderControl label="Contrast" value={adj.light.contrast} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, light: { ...p.light, contrast: v } }))} onCommit={() => commitHistorySnapshot('Contrast')} />
          <SliderControl label="Highlights" value={adj.light.highlights} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, light: { ...p.light, highlights: v } }))} onCommit={() => commitHistorySnapshot('Highlights')} />
          <SliderControl label="Shadows" value={adj.light.shadows} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, light: { ...p.light, shadows: v } }))} onCommit={() => commitHistorySnapshot('Shadows')} />
          <SliderControl label="Whites" value={adj.light.whites} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, light: { ...p.light, whites: v } }))} onCommit={() => commitHistorySnapshot('Whites')} />
          <SliderControl label="Blacks" value={adj.light.blacks} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, light: { ...p.light, blacks: v } }))} onCommit={() => commitHistorySnapshot('Blacks')} />
          <SliderControl label="Gamma" value={adj.light.gamma} min={0.2} max={3} step={0.02} defaultValue={1} onChange={(v) => updateAdjustments((p) => ({ ...p, light: { ...p.light, gamma: v } }))} onCommit={() => commitHistorySnapshot('Gamma')} />
          <SliderControl label="Midtones" value={adj.light.midtones} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, light: { ...p.light, midtones: v } }))} onCommit={() => commitHistorySnapshot('Midtones')} />
          <SliderControl label="Fade" value={adj.light.fade} min={0} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, light: { ...p.light, fade: v } }))} onCommit={() => commitHistorySnapshot('Fade')} />
          <SliderControl label="Dynamic Range" value={adj.light.dynamicRange} min={0} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, light: { ...p.light, dynamicRange: v } }))} onCommit={() => commitHistorySnapshot('Dynamic Range')} />
        </Section>

        {/* COLOUR & WHITE BALANCE */}
        <Section title="Colour & WB" open={Boolean(openSec.colour)} onToggle={() => toggle('colour')} onReset={() => resetSection('colour')}>
          <div className="mb-1 flex gap-1.5">
            <button
              type="button"
              onClick={() => {
                const wb = computeAutoWhiteBalance(photo.previewData);
                updateAdjustments(
                  (p) => ({ ...p, colour: { ...p.colour, temperature: wb.temperature, tint: wb.tint } }),
                  { recordHistory: true, label: 'Auto White Balance' },
                );
              }}
              className="h-7 flex-1 rounded bg-[var(--bg-elevated)] text-[10.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              Auto WB
            </button>
            <button
              type="button"
              onClick={() => setActiveTool(activeTool === 'eyedropper' ? 'edit' : 'eyedropper')}
              className={`inline-flex h-7 items-center gap-1 rounded px-2.5 text-[10.5px] font-medium ${
                activeTool === 'eyedropper'
                  ? 'bg-[var(--accent)] text-white'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
              }`}
              title="Click a neutral grey/white pixel on the canvas"
            >
              <Pipette className="h-3 w-3" /> Picker
            </button>
          </div>
          <SliderControl label="Temperature" value={adj.colour.temperature} min={-100} max={100} trackGradient="linear-gradient(90deg, #4b83ff, #d4d8e2, #ffb454)" onChange={(v) => updateAdjustments((p) => ({ ...p, colour: { ...p.colour, temperature: v } }))} onCommit={() => commitHistorySnapshot('Temperature')} />
          <SliderControl label="Tint" value={adj.colour.tint} min={-100} max={100} trackGradient="linear-gradient(90deg, #44c47a, #d4d8e2, #d862c6)" onChange={(v) => updateAdjustments((p) => ({ ...p, colour: { ...p.colour, tint: v } }))} onCommit={() => commitHistorySnapshot('Tint')} />
          <SliderControl label="Vibrance" value={adj.colour.vibrance} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, colour: { ...p.colour, vibrance: v } }))} onCommit={() => commitHistorySnapshot('Vibrance')} />
          <SliderControl label="Saturation" value={adj.colour.saturation} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, colour: { ...p.colour, saturation: v } }))} onCommit={() => commitHistorySnapshot('Saturation')} />
          <div className="mt-1 text-[10px] font-medium text-[var(--text-muted)]">Colour Balance</div>
          <SliderControl label="Balance R" value={adj.colour.colourBalance.r} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, colour: { ...p.colour, colourBalance: { ...p.colour.colourBalance, r: v } } }))} onCommit={() => commitHistorySnapshot('Colour Balance')} />
          <SliderControl label="Balance G" value={adj.colour.colourBalance.g} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, colour: { ...p.colour, colourBalance: { ...p.colour.colourBalance, g: v } } }))} onCommit={() => commitHistorySnapshot('Colour Balance')} />
          <SliderControl label="Balance B" value={adj.colour.colourBalance.b} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, colour: { ...p.colour, colourBalance: { ...p.colour.colourBalance, b: v } } }))} onCommit={() => commitHistorySnapshot('Colour Balance')} />
          <div className="mt-1 text-[10px] font-medium text-[var(--text-muted)]">RGB Channel Gain</div>
          <SliderControl label="Red Gain" value={adj.colour.rgbGain.r} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, colour: { ...p.colour, rgbGain: { ...p.colour.rgbGain, r: v } } }))} onCommit={() => commitHistorySnapshot('RGB Gain')} />
          <SliderControl label="Green Gain" value={adj.colour.rgbGain.g} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, colour: { ...p.colour, rgbGain: { ...p.colour.rgbGain, g: v } } }))} onCommit={() => commitHistorySnapshot('RGB Gain')} />
          <SliderControl label="Blue Gain" value={adj.colour.rgbGain.b} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, colour: { ...p.colour, rgbGain: { ...p.colour.rgbGain, b: v } } }))} onCommit={() => commitHistorySnapshot('RGB Gain')} />
        </Section>

        {/* TONE CURVES */}
        <Section title="Tone Curves" open={Boolean(openSec.curves)} onToggle={() => toggle('curves')} onReset={() => resetSection('curves')}>
          <CurveEditor
            curves={adj.curves}
            onChange={(ch, pts) =>
              updateAdjustments((p) => ({ ...p, curves: { ...p.curves, [ch]: pts } }))
            }
            onCommit={() => commitHistorySnapshot('Tone Curve')}
          />
        </Section>

        {/* 8-CHANNEL HSL */}
        <Section
          title="HSL Mixer"
          open={Boolean(openSec.hsl)}
          onToggle={() => toggle('hsl')}
          onReset={() =>
            updateAdjustments(
              (p) => ({ ...p, colour: { ...p.colour, hsl: createNeutralHsl() } }),
              { recordHistory: true, label: 'Reset HSL' },
            )
          }
        >
          <div className="flex flex-wrap gap-1">
            {HSL_CHANNELS.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setHslChannel(ch)}
                title={ch}
                aria-label={`Select ${ch} HSL channel`}
                className={`flex h-6 w-6 items-center justify-center rounded-full border transition ${
                  hslChannel === ch ? 'border-white scale-110' : 'border-transparent opacity-75 hover:opacity-100'
                }`}
                style={{ backgroundColor: HSL_DOT[ch] }}
              />
            ))}
          </div>
          <div className="text-[10.5px] font-medium capitalize text-[var(--text-primary)]">{hslChannel}</div>
          <SliderControl label="Hue" value={adj.colour.hsl[hslChannel].h} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, colour: { ...p.colour, hsl: { ...p.colour.hsl, [hslChannel]: { ...p.colour.hsl[hslChannel], h: v } } } }))} onCommit={() => commitHistorySnapshot(`HSL ${hslChannel}`)} />
          <SliderControl label="Saturation" value={adj.colour.hsl[hslChannel].s} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, colour: { ...p.colour, hsl: { ...p.colour.hsl, [hslChannel]: { ...p.colour.hsl[hslChannel], s: v } } } }))} onCommit={() => commitHistorySnapshot(`HSL ${hslChannel}`)} />
          <SliderControl label="Luminance" value={adj.colour.hsl[hslChannel].l} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, colour: { ...p.colour, hsl: { ...p.colour.hsl, [hslChannel]: { ...p.colour.hsl[hslChannel], l: v } } } }))} onCommit={() => commitHistorySnapshot(`HSL ${hslChannel}`)} />
        </Section>

        {/* COLOUR GRADING */}
        <Section title="Colour Grading" open={Boolean(openSec.grading)} onToggle={() => toggle('grading')} onReset={() => resetSection('grading')}>
          <div className="grid grid-cols-2 gap-2">
            <ColorWheelControl label="Shadows" value={adj.grading.shadows} onChange={(w) => updateAdjustments((p) => ({ ...p, grading: { ...p.grading, shadows: w } }))} onCommit={() => commitHistorySnapshot('Grade Shadows')} />
            <ColorWheelControl label="Midtones" value={adj.grading.midtones} onChange={(w) => updateAdjustments((p) => ({ ...p, grading: { ...p.grading, midtones: w } }))} onCommit={() => commitHistorySnapshot('Grade Midtones')} />
            <ColorWheelControl label="Highlights" value={adj.grading.highlights} onChange={(w) => updateAdjustments((p) => ({ ...p, grading: { ...p.grading, highlights: w } }))} onCommit={() => commitHistorySnapshot('Grade Highlights')} />
            <ColorWheelControl label="Global" value={adj.grading.global} onChange={(w) => updateAdjustments((p) => ({ ...p, grading: { ...p.grading, global: w } }))} onCommit={() => commitHistorySnapshot('Grade Global')} />
          </div>
          <SliderControl label="Balance" value={adj.grading.balance} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, grading: { ...p.grading, balance: v } }))} onCommit={() => commitHistorySnapshot('Grade Balance')} />
          <SliderControl label="Blending" value={adj.grading.blending} min={0} max={100} defaultValue={50} unit="%" onChange={(v) => updateAdjustments((p) => ({ ...p, grading: { ...p.grading, blending: v } }))} onCommit={() => commitHistorySnapshot('Grade Blending')} />
          <SliderControl label="Intensity" value={adj.grading.intensity} min={0} max={100} defaultValue={100} unit="%" onChange={(v) => updateAdjustments((p) => ({ ...p, grading: { ...p.grading, intensity: v } }))} onCommit={() => commitHistorySnapshot('Grade Intensity')} />
        </Section>

        {/* DETAIL & DENOISING */}
        <Section title="Detail & Denoise" open={Boolean(openSec.detail)} onToggle={() => toggle('detail')} onReset={() => resetSection('detail')}>
          <SliderControl label="Sharpening" value={adj.detail.sharpening} min={0} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, detail: { ...p.detail, sharpening: v } }))} onCommit={() => commitHistorySnapshot('Sharpening')} />
          <SliderControl label="Sharp Radius" value={adj.detail.sharpeningRadius} min={0.5} max={3} step={0.1} defaultValue={1} unit="px" onChange={(v) => updateAdjustments((p) => ({ ...p, detail: { ...p.detail, sharpeningRadius: v } }))} onCommit={() => commitHistorySnapshot('Sharpen Radius')} />
          <SliderControl label="Clarity" value={adj.detail.clarity} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, detail: { ...p.detail, clarity: v } }))} onCommit={() => commitHistorySnapshot('Clarity')} />
          <SliderControl label="Texture" value={adj.detail.texture} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, detail: { ...p.detail, texture: v } }))} onCommit={() => commitHistorySnapshot('Texture')} />
          <SliderControl label="Dehaze" value={adj.detail.dehaze} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, detail: { ...p.detail, dehaze: v } }))} onCommit={() => commitHistorySnapshot('Dehaze')} />
          <SliderControl label="Luma Noise Red." value={adj.detail.luminanceDenoise} min={0} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, detail: { ...p.detail, luminanceDenoise: v } }))} onCommit={() => commitHistorySnapshot('Luma Denoise')} />
          <SliderControl label="Colour Noise Red." value={adj.detail.colourDenoise} min={0} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, detail: { ...p.detail, colourDenoise: v } }))} onCommit={() => commitHistorySnapshot('Colour Denoise')} />
        </Section>

        {/* CREATIVE EFFECTS */}
        <Section title="Effects" open={Boolean(openSec.effects)} onToggle={() => toggle('effects')} onReset={() => resetSection('effects')}>
          <SliderControl label="Gaussian Blur" value={adj.effects.gaussianBlur} min={0} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, effects: { ...p.effects, gaussianBlur: v } }))} onCommit={() => commitHistorySnapshot('Blur')} />
          <SliderControl label="Background Blur" value={adj.effects.backgroundBlur} min={0} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, effects: { ...p.effects, backgroundBlur: v } }))} onCommit={() => commitHistorySnapshot('Background Blur')} />
          <SliderControl label="Film Grain" value={adj.effects.grainAmount} min={0} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, effects: { ...p.effects, grainAmount: v } }))} onCommit={() => commitHistorySnapshot('Grain')} />
          <SliderControl label="Grain Size" value={adj.effects.grainSize} min={0.5} max={3} step={0.1} defaultValue={1.2} onChange={(v) => updateAdjustments((p) => ({ ...p, effects: { ...p.effects, grainSize: v } }))} onCommit={() => commitHistorySnapshot('Grain Size')} />
          <SliderControl label="Vignette" value={adj.effects.vignetteAmount} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, effects: { ...p.effects, vignetteAmount: v } }))} onCommit={() => commitHistorySnapshot('Vignette')} />
          <SliderControl label="Vig. Midpoint" value={adj.effects.vignetteMidpoint} min={0} max={100} defaultValue={55} onChange={(v) => updateAdjustments((p) => ({ ...p, effects: { ...p.effects, vignetteMidpoint: v } }))} onCommit={() => commitHistorySnapshot('Vignette Midpoint')} />
          <SliderControl label="Vig. Feather" value={adj.effects.vignetteFeather} min={0} max={100} defaultValue={65} onChange={(v) => updateAdjustments((p) => ({ ...p, effects: { ...p.effects, vignetteFeather: v } }))} onCommit={() => commitHistorySnapshot('Vignette Feather')} />
          <SliderControl label="Glow" value={adj.effects.glow} min={0} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, effects: { ...p.effects, glow: v } }))} onCommit={() => commitHistorySnapshot('Glow')} />
          <SliderControl label="Bloom" value={adj.effects.bloom} min={0} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, effects: { ...p.effects, bloom: v } }))} onCommit={() => commitHistorySnapshot('Bloom')} />
          <SliderControl label="Soft Focus" value={adj.effects.softFocus} min={0} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, effects: { ...p.effects, softFocus: v } }))} onCommit={() => commitHistorySnapshot('Soft Focus')} />
          <SliderControl label="Matte" value={adj.effects.matte} min={0} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, effects: { ...p.effects, matte: v } }))} onCommit={() => commitHistorySnapshot('Matte')} />
          <SliderControl label="Sepia" value={adj.effects.sepia} min={0} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, effects: { ...p.effects, sepia: v } }))} onCommit={() => commitHistorySnapshot('Sepia')} />
          <SliderControl label="Monochrome" value={adj.effects.monochrome} min={0} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, effects: { ...p.effects, monochrome: v } }))} onCommit={() => commitHistorySnapshot('Monochrome')} />

          {/* Duotone */}
          <label className="mt-1 flex items-center justify-between text-[11px] text-[var(--text-primary)]">
            <span>Duotone</span>
            <input type="checkbox" checked={adj.effects.duotone.enabled} onChange={(e) => updateAdjustments((p) => ({ ...p, effects: { ...p.effects, duotone: { ...p.effects.duotone, enabled: e.target.checked, mix: e.target.checked ? Math.max(50, p.effects.duotone.mix) : p.effects.duotone.mix } } }), { recordHistory: true, label: 'Duotone' })} className="accent-[var(--accent)]" />
          </label>
          {adj.effects.duotone.enabled && (
            <div className="flex flex-col gap-1 pl-2">
              <div className="flex items-center gap-2 text-[10px]">
                <label className="flex items-center gap-1">Shadow <input type="color" value={adj.effects.duotone.shadowHex} onChange={(e) => updateAdjustments((p) => ({ ...p, effects: { ...p.effects, duotone: { ...p.effects.duotone, shadowHex: e.target.value } } }))} /></label>
                <label className="flex items-center gap-1">High <input type="color" value={adj.effects.duotone.highlightHex} onChange={(e) => updateAdjustments((p) => ({ ...p, effects: { ...p.effects, duotone: { ...p.effects.duotone, highlightHex: e.target.value } } }))} /></label>
              </div>
              <SliderControl label="Mix" value={adj.effects.duotone.mix} min={0} max={100} unit="%" onChange={(v) => updateAdjustments((p) => ({ ...p, effects: { ...p.effects, duotone: { ...p.effects.duotone, mix: v } } }))} onCommit={() => commitHistorySnapshot('Duotone Mix')} />
            </div>
          )}

          {/* Colour Isolation */}
          <label className="mt-1 flex items-center justify-between text-[11px] text-[var(--text-primary)]">
            <span>Colour Isolation</span>
            <input type="checkbox" checked={adj.effects.colourIsolation.enabled} onChange={(e) => updateAdjustments((p) => ({ ...p, effects: { ...p.effects, colourIsolation: { ...p.effects.colourIsolation, enabled: e.target.checked } } }), { recordHistory: true, label: 'Colour Isolation' })} className="accent-[var(--accent)]" />
          </label>
          {adj.effects.colourIsolation.enabled && (
            <div className="pl-2">
              <SliderControl label="Target Hue" value={adj.effects.colourIsolation.targetHue} min={0} max={360} unit="°" onChange={(v) => updateAdjustments((p) => ({ ...p, effects: { ...p.effects, colourIsolation: { ...p.effects.colourIsolation, targetHue: v } } }))} />
              <SliderControl label="Range" value={adj.effects.colourIsolation.range} min={5} max={90} unit="°" onChange={(v) => updateAdjustments((p) => ({ ...p, effects: { ...p.effects, colourIsolation: { ...p.effects.colourIsolation, range: v } } }))} />
            </div>
          )}

          {/* Posterize */}
          <label className="mt-1 flex items-center justify-between text-[11px] text-[var(--text-primary)]">
            <span>Posterize</span>
            <input type="checkbox" checked={adj.effects.posterize.enabled} onChange={(e) => updateAdjustments((p) => ({ ...p, effects: { ...p.effects, posterize: { ...p.effects.posterize, enabled: e.target.checked } } }), { recordHistory: true, label: 'Posterize' })} className="accent-[var(--accent)]" />
          </label>
          {adj.effects.posterize.enabled && (
            <SliderControl label="Levels" value={adj.effects.posterize.levels} min={2} max={24} defaultValue={8} onChange={(v) => updateAdjustments((p) => ({ ...p, effects: { ...p.effects, posterize: { ...p.effects.posterize, levels: Math.round(v) } } }))} />
          )}
        </Section>

        {/* LENS & TRANSFORM */}
        <Section title="Crop & Transform" open={Boolean(openSec.transform)} onToggle={() => toggle('transform')} onReset={() => { resetSection('transform'); resetSection('lens'); }}>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setActiveTool(activeTool === 'crop' ? 'edit' : 'crop')}
              className={`h-7 flex-1 rounded text-[10.5px] font-medium ${activeTool === 'crop' ? 'bg-[var(--accent)] text-white' : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'}`}
            >
              {activeTool === 'crop' ? 'Hide Crop Grid' : 'Show Crop Grid'}
            </button>
            <button
              type="button"
              onClick={() =>
                updateAdjustments((p) => ({ ...p, transform: { ...p.transform, rotate90: ((p.transform.rotate90 + 1) % 4) as 0 | 1 | 2 | 3 } }), {
                  recordHistory: true,
                  label: 'Rotate 90°',
                })
              }
              className="h-7 rounded bg-[var(--bg-elevated)] px-2.5 text-[10.5px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              Rot 90°
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1">
            <button type="button" onClick={() => updateAdjustments((p) => ({ ...p, transform: { ...p.transform, flipH: !p.transform.flipH } }), { recordHistory: true, label: 'Flip H' })} className={`h-7 rounded text-[10.5px] ${adj.transform.flipH ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'}`}>Flip H</button>
            <button type="button" onClick={() => updateAdjustments((p) => ({ ...p, transform: { ...p.transform, flipV: !p.transform.flipV } }), { recordHistory: true, label: 'Flip V' })} className={`h-7 rounded text-[10.5px] ${adj.transform.flipV ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'}`}>Flip V</button>
          </div>

          <div className="grid grid-cols-5 gap-1">
            {ASPECT_OPTIONS.map((ar) => (
              <button
                key={ar}
                type="button"
                onClick={() => {
                  const oriented = getOrientedDimensions(photo.width, photo.height, adj.transform.rotate90);
                  const ratio = getAspectRatioNumeric(ar, oriented.width, oriented.height, adj.transform.customAspectW, adj.transform.customAspectH);
                  const nextCrop = ratio ? computeCenteredCrop(oriented.width, oriented.height, ratio) : adj.transform.crop;
                  updateAdjustments((p) => ({ ...p, transform: { ...p.transform, aspectRatio: ar, crop: nextCrop } }), { recordHistory: true, label: `Crop ${ar}` });
                }}
                className={`rounded py-1 text-[9.5px] font-medium capitalize ${
                  adj.transform.aspectRatio === ar ? 'bg-[var(--accent)] text-white' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {ar}
              </button>
            ))}
          </div>

          {adj.transform.aspectRatio === 'custom' && (
            <div className="flex items-center gap-1.5 text-[10.5px]">
              <input type="number" min={1} max={100} value={adj.transform.customAspectW} onChange={(e) => updateAdjustments((p) => ({ ...p, transform: { ...p.transform, customAspectW: Math.max(1, Number(e.target.value) || 1) } }))} className="w-14 rounded border border-[var(--border-subtle)] bg-[var(--bg-root)] px-1.5 py-0.5" aria-label="Custom aspect width" />
              <span>:</span>
              <input type="number" min={1} max={100} value={adj.transform.customAspectH} onChange={(e) => updateAdjustments((p) => ({ ...p, transform: { ...p.transform, customAspectH: Math.max(1, Number(e.target.value) || 1) } }))} className="w-14 rounded border border-[var(--border-subtle)] bg-[var(--bg-root)] px-1.5 py-0.5" aria-label="Custom aspect height" />
            </div>
          )}

          <SliderControl label="Straighten" value={adj.transform.angle} min={-45} max={45} step={0.5} unit="°" onChange={(v) => updateAdjustments((p) => ({ ...p, transform: { ...p.transform, angle: v } }))} onCommit={() => commitHistorySnapshot('Straighten')} />
          <SliderControl label="Perspective V" value={adj.transform.perspectiveV} min={-50} max={50} onChange={(v) => updateAdjustments((p) => ({ ...p, transform: { ...p.transform, perspectiveV: v } }))} onCommit={() => commitHistorySnapshot('Perspective V')} />
          <SliderControl label="Perspective H" value={adj.transform.perspectiveH} min={-50} max={50} onChange={(v) => updateAdjustments((p) => ({ ...p, transform: { ...p.transform, perspectiveH: v } }))} onCommit={() => commitHistorySnapshot('Perspective H')} />
          <div className="mt-1 text-[10px] font-medium text-[var(--text-muted)]">Lens Corrections</div>
          <SliderControl label="Distortion" value={adj.lens.distortion} min={-50} max={50} onChange={(v) => updateAdjustments((p) => ({ ...p, lens: { ...p.lens, distortion: v } }))} />
          <SliderControl label="Vig. Correction" value={adj.lens.vignetteCorrection} min={-100} max={100} onChange={(v) => updateAdjustments((p) => ({ ...p, lens: { ...p.lens, vignetteCorrection: v } }))} />
          <SliderControl label="Chromatic Aberr." value={adj.lens.chromaticAberration} min={-50} max={50} onChange={(v) => updateAdjustments((p) => ({ ...p, lens: { ...p.lens, chromaticAberration: v } }))} />
        </Section>

        {/* SELECTIVE MASKING */}
        <Section title="Selective Masks" badge={photo.masks.length ? String(photo.masks.length) : undefined} open={Boolean(openSec.masks)} onToggle={() => toggle('masks')}>
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                ['brush', 'Brush'],
                ['linear', 'Linear'],
                ['radial', 'Radial'],
                ['colourRange', 'Colour'],
                ['luminanceRange', 'Luma'],
              ] as Array<[SelectiveMask['type'], string]>
            ).map(([t, label]) => (
              <button
                key={t}
                type="button"
                onClick={() => addMask(t)}
                className="inline-flex h-7 items-center justify-center gap-0.5 rounded bg-[var(--bg-elevated)] text-[10px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              >
                <Plus className="h-2.5 w-2.5" /> {label}
              </button>
            ))}
          </div>

          {photo.masks.length > 0 && (
            <>
              <label className="flex items-center justify-between text-[10.5px] text-[var(--text-secondary)]">
                <span>Show Mask Overlay</span>
                <input type="checkbox" checked={showMaskOverlay} onChange={(e) => setShowMaskOverlay(e.target.checked)} className="accent-[var(--accent)]" />
              </label>

              <div className="flex flex-col gap-1">
                {photo.masks.map((m) => (
                  <div
                    key={m.id}
                    onClick={() => setActiveMaskId(m.id)}
                    className={`flex cursor-pointer items-center justify-between rounded border px-2 py-1 text-[10.5px] ${
                      m.id === activeMaskId ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border-subtle)] bg-[var(--bg-root)]'
                    }`}
                  >
                    <span className="truncate">{m.name}</span>
                    <div className="flex items-center gap-0.5">
                      <button type="button" onClick={(e) => { e.stopPropagation(); updateMask(m.id, (prev) => ({ ...prev, visible: !prev.visible })); }} aria-label="Toggle mask visibility" className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                        {m.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      </button>
                      <button type="button" onClick={(e) => { e.stopPropagation(); duplicateMask(m.id); }} aria-label="Duplicate mask" className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                        <Copy className="h-3 w-3" />
                      </button>
                      <button type="button" onClick={(e) => { e.stopPropagation(); deleteMask(m.id); }} aria-label="Delete mask" className="p-0.5 text-[var(--text-muted)] hover:text-[var(--danger)]">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {activeMask && (
            <div className="mt-1 flex flex-col gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-root)]/50 p-2">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-[10.5px]">
                  <input type="checkbox" checked={activeMask.inverted} onChange={(e) => updateMask(activeMask.id, (p) => ({ ...p, inverted: e.target.checked }), true)} className="accent-[var(--accent)]" />
                  Invert Mask
                </label>
                {activeMask.type === 'brush' && (
                  <button type="button" onClick={() => setActiveTool(activeTool === 'mask' ? 'edit' : 'mask')} className={`rounded px-2 py-0.5 text-[10px] ${activeTool === 'mask' ? 'bg-[var(--accent)] text-white' : 'bg-[var(--bg-elevated)]'}`}>
                    {activeTool === 'mask' ? 'Painting' : 'Paint'}
                  </button>
                )}
              </div>

              {activeMask.type === 'brush' && (
                <>
                  <label className="flex items-center gap-1.5 text-[10.5px]">
                    <input type="checkbox" checked={brushSettings.erase} onChange={(e) => setBrushSettings({ erase: e.target.checked })} className="accent-[var(--accent)]" />
                    Eraser Mode
                  </label>
                  <SliderControl label="Brush Size" value={Math.round(brushSettings.size * 100)} min={1} max={25} defaultValue={6} unit="%" onChange={(v) => setBrushSettings({ size: v / 100 })} />
                  <SliderControl label="Hardness" value={Math.round(brushSettings.hardness * 100)} min={0} max={100} defaultValue={45} unit="%" onChange={(v) => setBrushSettings({ hardness: v / 100 })} />
                  <SliderControl label="Opacity" value={Math.round(brushSettings.opacity * 100)} min={5} max={100} defaultValue={90} unit="%" onChange={(v) => setBrushSettings({ opacity: v / 100 })} />
                  <SliderControl label="Flow" value={Math.round(brushSettings.flow * 100)} min={5} max={100} defaultValue={85} unit="%" onChange={(v) => setBrushSettings({ flow: v / 100 })} />
                </>
              )}

              <SliderControl label="Mask Opacity" value={Math.round(activeMask.opacity * 100)} min={0} max={100} defaultValue={100} unit="%" onChange={(v) => updateMask(activeMask.id, (p) => ({ ...p, opacity: v / 100 }))} />
              <SliderControl label="Feather" value={Math.round(activeMask.feather * 100)} min={0} max={100} defaultValue={35} unit="%" onChange={(v) => updateMask(activeMask.id, (p) => ({ ...p, feather: v / 100 }))} />

              {activeMask.type === 'colourRange' && (
                <>
                  <SliderControl label="Target Hue" value={activeMask.colourRange.hue} min={0} max={360} unit="°" onChange={(v) => updateMask(activeMask.id, (p) => ({ ...p, colourRange: { ...p.colourRange, hue: v } }))} />
                  <SliderControl label="Hue Range" value={activeMask.colourRange.range} min={5} max={90} unit="°" onChange={(v) => updateMask(activeMask.id, (p) => ({ ...p, colourRange: { ...p.colourRange, range: v } }))} />
                </>
              )}
              {activeMask.type === 'luminanceRange' && (
                <>
                  <SliderControl label="Min Luma" value={Math.round(activeMask.luminanceRange.min * 100)} min={0} max={100} unit="%" onChange={(v) => updateMask(activeMask.id, (p) => ({ ...p, luminanceRange: { ...p.luminanceRange, min: v / 100 } }))} />
                  <SliderControl label="Max Luma" value={Math.round(activeMask.luminanceRange.max * 100)} min={0} max={100} unit="%" onChange={(v) => updateMask(activeMask.id, (p) => ({ ...p, luminanceRange: { ...p.luminanceRange, max: v / 100 } }))} />
                </>
              )}

              <div className="mt-1 border-t border-[var(--border-subtle)] pt-1 text-[10px] font-medium text-[var(--text-muted)]">
                Local Mask Adjustments
              </div>
              <SliderControl label="Exposure" value={activeMask.adjustments.exposure} min={-4} max={4} step={0.1} onChange={(v) => updateMask(activeMask.id, (p) => ({ ...p, adjustments: { ...p.adjustments, exposure: v } }))} />
              <SliderControl label="Contrast" value={activeMask.adjustments.contrast} min={-100} max={100} onChange={(v) => updateMask(activeMask.id, (p) => ({ ...p, adjustments: { ...p.adjustments, contrast: v } }))} />
              <SliderControl label="Temp" value={activeMask.adjustments.temperature} min={-100} max={100} onChange={(v) => updateMask(activeMask.id, (p) => ({ ...p, adjustments: { ...p.adjustments, temperature: v } }))} />
              <SliderControl label="Saturation" value={activeMask.adjustments.saturation} min={-100} max={100} onChange={(v) => updateMask(activeMask.id, (p) => ({ ...p, adjustments: { ...p.adjustments, saturation: v } }))} />
              <SliderControl label="Local Blur" value={activeMask.adjustments.blur} min={0} max={100} onChange={(v) => updateMask(activeMask.id, (p) => ({ ...p, adjustments: { ...p.adjustments, blur: v } }))} />
              <SliderControl label="Clarity" value={activeMask.adjustments.clarity} min={-100} max={100} onChange={(v) => updateMask(activeMask.id, (p) => ({ ...p, adjustments: { ...p.adjustments, clarity: v } }))} />
            </div>
          )}
        </Section>

        {/* EXIF METADATA VIEWER */}
        <Section title="EXIF Metadata" open={Boolean(openSec.exif)} onToggle={() => toggle('exif')}>
          <div className="flex flex-col gap-1 text-[10.5px]">
            <div className="flex justify-between"><span className="text-[var(--text-muted)]">File</span><span className="max-w-[160px] truncate">{photo.name}</span></div>
            <div className="flex justify-between"><span className="text-[var(--text-muted)]">Dimensions</span><span className="font-mono">{photo.width}×{photo.height}</span></div>
            <div className="flex justify-between"><span className="text-[var(--text-muted)]">Size</span><span className="font-mono">{(photo.fileSize / 1024).toFixed(1)} KB</span></div>
            <div className="flex justify-between"><span className="text-[var(--text-muted)]">Format</span><span className="uppercase">{photo.format}</span></div>
            <div className="flex justify-between"><span className="text-[var(--text-muted)]">Transparency</span><span>{photo.hasAlpha ? 'Yes (RGBA)' : 'No'}</span></div>
            {photo.exif.make && <div className="flex justify-between"><span className="text-[var(--text-muted)]">Camera</span><span className="max-w-[160px] truncate">{photo.exif.make} {photo.exif.model ?? ''}</span></div>}
            {photo.exif.lens && <div className="flex justify-between"><span className="text-[var(--text-muted)]">Lens</span><span className="max-w-[160px] truncate">{photo.exif.lens}</span></div>}
            {(photo.exif.fNumber || photo.exif.exposureTime || photo.exif.iso) && (
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Exposure</span>
                <span className="font-mono">
                  {photo.exif.fNumber ? `f/${photo.exif.fNumber} ` : ''}
                  {photo.exif.exposureTime ? `${formatExposureTime(photo.exif.exposureTime)} ` : ''}
                  {photo.exif.iso ? `ISO ${photo.exif.iso}` : ''}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">GPS Present</span>
              <span className={photo.exif.hasGps ? 'font-medium text-[var(--warning)]' : 'text-[var(--success)]'}>
                {photo.exif.hasGps ? 'Yes (strip on export)' : 'No'}
              </span>
            </div>
          </div>
        </Section>
      </div>
    </aside>
  );
};
