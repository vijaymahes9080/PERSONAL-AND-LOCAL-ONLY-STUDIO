import type { ExportFormat } from '../engine/core/types';

const RESERVED_WINDOWS = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;

export function extensionForFormat(format: ExportFormat): string {
  switch (format) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'image/avif':
      return 'avif';
    case 'image/tiff':
      return 'tiff';
    case 'image/bmp':
      return 'bmp';
    case 'image/gif':
      return 'gif';
    case 'image/x-icon':
      return 'ico';
  }
}

export function stripExtension(filename: string): string {
  const base = filename.split(/[/\\]/).pop() ?? filename;
  const dot = base.lastIndexOf('.');
  return dot > 0 ? base.slice(0, dot) : base;
}

export function sanitizeFilename(raw: string, fallback = 'edited-photo'): string {
  // Remove control chars, path separators, traversal sequences, and illegal FS chars
  const noCtrl = Array.from(raw)
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join('');
  let cleaned = noCtrl
    .replace(/\.\./g, '')
    .replace(/[<>:"/\\|?*]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 120);

  if (!cleaned || RESERVED_WINDOWS.test(cleaned)) {
    cleaned = fallback;
  }
  return cleaned;
}

export interface FilenameTemplateVars {
  name: string;
  preset?: string | null;
  index: number;
  width: number;
  height: number;
  format: ExportFormat;
}

export function formatOutputFilename(template: string, vars: FilenameTemplateVars): string {
  const base = stripExtension(vars.name);
  const presetSlug = (vars.preset ?? 'original').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const ext = extensionForFormat(vars.format);
  const today = new Date().toISOString().slice(0, 10);

  const rendered = (template || '{name}_edited')
    .replace(/\{name\}/gi, base)
    .replace(/\{preset\}/gi, presetSlug)
    .replace(/\{index\}/gi, String(vars.index + 1).padStart(3, '0'))
    .replace(/\{w\}/gi, String(Math.round(vars.width)))
    .replace(/\{h\}/gi, String(Math.round(vars.height)))
    .replace(/\{format\}/gi, ext)
    .replace(/\{date\}/gi, today);

  return `${sanitizeFilename(rendered, `${base}_edited`)}.${ext}`;
}

export function ensureUniqueFilename(candidate: string, used: Set<string>): string {
  const lower = candidate.toLowerCase();
  if (!used.has(lower)) {
    used.add(lower);
    return candidate;
  }
  const dot = candidate.lastIndexOf('.');
  const stem = dot > 0 ? candidate.slice(0, dot) : candidate;
  const ext = dot > 0 ? candidate.slice(dot) : '';
  let counter = 2;
  while (counter < 100000) {
    const next = `${stem}_${counter}${ext}`;
    if (!used.has(next.toLowerCase())) {
      used.add(next.toLowerCase());
      return next;
    }
    counter++;
  }
  const fallback = `${stem}_${Date.now()}${ext}`;
  used.add(fallback.toLowerCase());
  return fallback;
}
