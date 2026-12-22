import React, { useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { CurvePoint, CurvesParams } from '../engine/core/types';
import { identityCurve } from '../engine/core/defaults';
import { evaluateCurve } from '../utils/curveMath';

type CurveChannel = keyof CurvesParams;

interface CurveEditorProps {
  curves: CurvesParams;
  onChange: (channel: CurveChannel, points: CurvePoint[]) => void;
  onCommit: () => void;
}

const CHANNEL_META: Record<CurveChannel, { label: string; stroke: string }> = {
  master: { label: 'RGB', stroke: '#eceef4' },
  r: { label: 'R', stroke: '#f06868' },
  g: { label: 'G', stroke: '#4fd18b' },
  b: { label: 'B', stroke: '#6c9eff' },
};

const SIZE = 216;
const PAD = 10;
const INNER = SIZE - PAD * 2;

export const CurveEditor: React.FC<CurveEditorProps> = ({ curves, onChange, onCommit }) => {
  const [channel, setChannel] = useState<CurveChannel>('master');
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const points = curves[channel];

  const pathD = useMemo(() => {
    const segs: string[] = [];
    for (let i = 0; i <= 64; i++) {
      const x = i / 64;
      const y = evaluateCurve(points, x);
      const px = PAD + x * INNER;
      const py = PAD + (1 - y) * INNER;
      segs.push(`${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`);
    }
    return segs.join(' ');
  }, [points]);

  const toNorm = (clientX: number, clientY: number): CurvePoint => {
    const rect = svgRef.current!.getBoundingClientRect();
    const x = (clientX - rect.left - (PAD / SIZE) * rect.width) / ((INNER / SIZE) * rect.width);
    const y = 1 - (clientY - rect.top - (PAD / SIZE) * rect.height) / ((INNER / SIZE) * rect.height);
    return {
      x: Math.max(0, Math.min(1, x)),
      y: Math.max(0, Math.min(1, y)),
    };
  };

  const handlePointerDownSvg = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const pt = toNorm(e.clientX, e.clientY);
    // Check if near an existing point
    const hitIdx = points.findIndex(
      (p) => Math.hypot(p.x - pt.x, p.y - pt.y) < 0.065,
    );
    if (hitIdx >= 0) {
      setDragIdx(hitIdx);
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
      return;
    }
    if (points.length >= 12) return;
    const next = [...points, pt].sort((a, b) => a.x - b.x);
    const newIdx = next.findIndex((p) => p === pt);
    onChange(channel, next);
    setDragIdx(newIdx);
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragIdx === null || !svgRef.current) return;
    const pt = toNorm(e.clientX, e.clientY);
    const next = points.map((p, i) => {
      if (i !== dragIdx) return p;
      const minX = i === 0 ? 0 : Math.max(0.01, points[i - 1]!.x + 0.02);
      const maxX = i === points.length - 1 ? 1 : Math.min(0.99, points[i + 1]!.x - 0.02);
      return { x: Math.max(minX, Math.min(maxX, pt.x)), y: pt.y };
    });
    onChange(channel, next);
  };

  const handlePointerUp = () => {
    if (dragIdx !== null) {
      setDragIdx(null);
      onCommit();
    }
  };

  const removePoint = (idx: number) => {
    if (points.length <= 2 || idx === 0 || idx === points.length - 1) return;
    const next = points.filter((_, i) => i !== idx);
    onChange(channel, next);
    onCommit();
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <div className="flex gap-1" role="tablist" aria-label="Tone curve channel">
          {(Object.keys(CHANNEL_META) as CurveChannel[]).map((ch) => (
            <button
              key={ch}
              type="button"
              role="tab"
              aria-selected={channel === ch}
              onClick={() => setChannel(ch)}
              className={`rounded px-2 py-0.5 text-[11px] font-medium transition ${
                channel === ch
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] ring-1 ring-[var(--border-strong)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              {CHANNEL_META[ch].label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            onChange(channel, identityCurve());
            onCommit();
          }}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          title={`Reset ${CHANNEL_META[channel].label} curve`}
        >
          <RotateCcw className="h-3 w-3" /> Reset
        </button>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="w-full max-w-[260px] touch-none select-none self-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-root)]"
        onPointerDown={handlePointerDownSvg}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        aria-label={`${CHANNEL_META[channel].label} interactive tone curve`}
      >
        {/* Grid quarters */}
        {[0.25, 0.5, 0.75].map((q) => (
          <g key={q}>
            <line
              x1={PAD + q * INNER}
              y1={PAD}
              x2={PAD + q * INNER}
              y2={PAD + INNER}
              stroke="var(--border-subtle)"
              strokeWidth="1"
            />
            <line
              x1={PAD}
              y1={PAD + q * INNER}
              x2={PAD + INNER}
              y2={PAD + q * INNER}
              stroke="var(--border-subtle)"
              strokeWidth="1"
            />
          </g>
        ))}
        {/* Baseline diagonal */}
        <line
          x1={PAD}
          y1={PAD + INNER}
          x2={PAD + INNER}
          y2={PAD}
          stroke="var(--border-strong)"
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        {/* Active spline */}
        <path
          d={pathD}
          fill="none"
          stroke={CHANNEL_META[channel].stroke}
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Control points */}
        {points.map((pt, idx) => (
          <circle
            key={`${idx}-${pt.x.toFixed(3)}`}
            cx={PAD + pt.x * INNER}
            cy={PAD + (1 - pt.y) * INNER}
            r={dragIdx === idx ? 6 : 4.5}
            fill="var(--bg-panel)"
            stroke={CHANNEL_META[channel].stroke}
            strokeWidth="2"
            className="cursor-grab active:cursor-grabbing"
            onDoubleClick={(e) => {
              e.stopPropagation();
              removePoint(idx);
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              removePoint(idx);
            }}
          />
        ))}
      </svg>
      <p className="text-[10px] text-[var(--text-muted)]">
        Click to add a point, drag to shape, double-click/right-click a point to remove.
      </p>
    </div>
  );
};
