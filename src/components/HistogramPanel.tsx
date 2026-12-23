import React, { useEffect, useRef } from 'react';
import { useStudioStore } from '../stores/studioStore';

export const HistogramPanel: React.FC = () => {
  const histogram = useStudioStore((s) => s.histogram);
  const lastRenderMs = useStudioStore((s) => s.lastRenderMs);
  const lastBackend = useStudioStore((s) => s.lastBackend);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (!histogram) return;

    // Subtle vertical guides
    ctx.strokeStyle = 'rgba(130, 142, 165, 0.16)';
    ctx.lineWidth = 1;
    for (const q of [0.25, 0.5, 0.75]) {
      ctx.beginPath();
      ctx.moveTo(w * q, 0);
      ctx.lineTo(w * q, h);
      ctx.stroke();
    }

    const drawChannel = (bins: Uint32Array, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let i = 0; i < 256; i++) {
        const x = (i / 255) * w;
        const norm = Math.sqrt(bins[i]! / Math.max(1, histogram.maxCount));
        const y = h - norm * (h - 4);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    };

    ctx.globalCompositeOperation = 'lighter';
    drawChannel(histogram.r, 'rgba(240, 88, 88, 0.45)');
    drawChannel(histogram.g, 'rgba(78, 212, 134, 0.42)');
    drawChannel(histogram.b, 'rgba(92, 144, 255, 0.48)');
    ctx.globalCompositeOperation = 'source-over';

    // Luminance outline
    ctx.strokeStyle = 'rgba(236, 238, 244, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 256; i++) {
      const x = (i / 255) * w;
      const norm = Math.sqrt(histogram.luma[i]! / Math.max(1, histogram.maxCount));
      const y = h - norm * (h - 4);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }, [histogram]);

  return (
    <div className="border-b border-[var(--border-subtle)] px-3 py-2.5">
      <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
        <span>RGB Histogram</span>
        <span className="ai-tabular rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[9px] font-medium normal-case text-[var(--text-secondary)]">
          {lastBackend ? `${lastBackend.toUpperCase()}${lastRenderMs !== null ? ` · ${Math.round(lastRenderMs)}ms` : ''}` : 'Idle'}
        </span>
      </div>
      <div className="pro-scope overflow-hidden rounded-lg">
        <canvas
          ref={canvasRef}
          width={256}
          height={72}
          className="block h-[72px] w-full"
          aria-label="Live RGB and luminance histogram"
        />
      </div>
      <div className="mt-1 flex justify-between text-[8.5px] font-medium uppercase tracking-widest text-[var(--text-muted)]">
        <span>Shadows</span>
        <span>Midtones</span>
        <span>Highlights</span>
      </div>
    </div>
  );
};
