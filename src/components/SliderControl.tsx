import React, { useId } from 'react';

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  unit?: string;
  onChange: (value: number) => void;
  onCommit?: () => void;
  disabled?: boolean;
  trackGradient?: string;
}

export const SliderControl: React.FC<SliderControlProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  defaultValue = 0,
  unit = '',
  onChange,
  onCommit,
  disabled = false,
  trackGradient,
}) => {
  const id = useId();
  const displayVal = Number.isInteger(step) ? Math.round(value) : Number(value.toFixed(2));
  const isModified = Math.abs(value - defaultValue) > Math.max(1e-4, step * 0.01);

  return (
    <div className="group flex flex-col gap-1 py-0.5">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <label
          htmlFor={id}
          onDoubleClick={() => {
            if (!disabled) {
              onChange(defaultValue);
              onCommit?.();
            }
          }}
          title="Double-click label or slider to reset"
          className={`flex cursor-pointer select-none items-center gap-1.5 truncate ${
            isModified ? 'font-semibold text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
          }`}
        >
          <span>{label}</span>
          {isModified && <span className="h-1 w-1 rounded-full bg-[var(--accent)]" aria-hidden="true" />}
        </label>
        <div className="flex items-center gap-0.5">
          <input
            type="number"
            aria-label={`${label} value`}
            value={displayVal}
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            onChange={(e) => {
              const parsed = Number(e.target.value);
              if (Number.isFinite(parsed)) {
                onChange(Math.max(min, Math.min(max, parsed)));
              }
            }}
            onBlur={() => onCommit?.()}
            className="w-12 rounded bg-transparent px-1 py-0.5 text-right font-mono text-[11px] tabular-nums text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] focus:bg-[var(--bg-elevated)]"
          />
          {unit ? <span className="text-[10px] text-[var(--text-muted)]">{unit}</span> : null}
        </div>
      </div>
      <input
        id={id}
        type="range"
        className="studio-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        style={trackGradient ? { background: trackGradient } : undefined}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={() => onCommit?.()}
        onKeyUp={() => onCommit?.()}
        onDoubleClick={() => {
          if (!disabled) {
            onChange(defaultValue);
            onCommit?.();
          }
        }}
      />
    </div>
  );
};
