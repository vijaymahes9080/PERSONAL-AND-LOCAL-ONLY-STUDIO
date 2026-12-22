import React, { useRef } from 'react';
import { RotateCcw } from 'lucide-react';
import type { GradeWheel } from '../engine/core/types';
import { SliderControl } from './SliderControl';

interface ColorWheelControlProps {
  label: string;
  value: GradeWheel;
  onChange: (next: GradeWheel) => void;
  onCommit: () => void;
}

export const ColorWheelControl: React.FC<ColorWheelControlProps> = ({
  label,
  value,
  onChange,
  onCommit,
}) => {
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = wheelRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const r = rect.width / 2;
    const dx = (clientX - cx) / r;
    const dy = (clientY - cy) / r;
    const dist = Math.min(1, Math.hypot(dx, dy));
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;
    onChange({ ...value, hue: Math.round(deg) % 360, saturation: Math.round(dist * 100) });
  };

  const angleRad = ((value.hue - 90) * Math.PI) / 180;
  const distPct = (value.saturation / 100) * 44;
  const dotX = 50 + Math.cos(angleRad) * distPct;
  const dotY = 50 + Math.sin(angleRad) * distPct;

  return (
    <div className="flex flex-col gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-root)]/50 p-2">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-medium text-[var(--text-primary)]">{label}</span>
        <div className="flex items-center gap-1.5 text-[10px] font-mono text-[var(--text-muted)]">
          <span>{Math.round(value.hue)}°</span>
          <span>S{Math.round(value.saturation)}</span>
          <button
            type="button"
            onClick={() => {
              onChange({ hue: 0, saturation: 0, luminance: 0 });
              onCommit();
            }}
            aria-label={`Reset ${label} colour wheel`}
            className="rounded p-0.5 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>

      <div
        ref={wheelRef}
        role="slider"
        tabIndex={0}
        aria-label={`${label} colour wheel hue and saturation`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value.saturation)}
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          if (draggingRef.current) {
            draggingRef.current = false;
            onCommit();
          }
        }}
        onDoubleClick={() => {
          onChange({ ...value, hue: 0, saturation: 0 });
          onCommit();
        }}
        className="relative mx-auto h-24 w-24 touch-none cursor-crosshair rounded-full border border-[var(--border-strong)]"
        style={{
          background:
            'radial-gradient(circle, rgba(128,128,128,0.92) 0%, rgba(128,128,128,0.22) 65%, rgba(0,0,0,0) 100%), conic-gradient(#ff4d4d, #ffff4d, #4dff4d, #4dffff, #4d4dff, #ff4dff, #ff4d4d)',
        }}
      >
        <div
          className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
          style={{ left: `${dotX}%`, top: `${dotY}%`, backgroundColor: `hsl(${value.hue}, ${value.saturation}%, 55%)` }}
        />
      </div>

      <SliderControl
        label="Lum"
        value={value.luminance}
        min={-100}
        max={100}
        onChange={(lum) => onChange({ ...value, luminance: lum })}
        onCommit={onCommit}
      />
    </div>
  );
};
