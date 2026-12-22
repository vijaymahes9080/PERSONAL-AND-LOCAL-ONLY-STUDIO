import {
  clamp,
  clamp01,
  computeWhiteBalanceGains,
  hexToRgb01,
  hslToRgb,
} from '../../utils/colorMath';
import { bakeCurveLut } from '../../utils/curveMath';
import { buildMaskBuffer, hasActiveMaskAdjustments } from '../masks/maskEngine';
import { computeCroppedDimensions, isIdentityTransform } from '../transforms/geometry';
import { processImageCpu, type PixelBuffer, type RenderOptions } from '../core/cpuPipeline';
import type { AdjustmentParams, ParsedLut, SelectiveMask } from '../core/types';
import { HSL_CHANNELS } from '../core/types';
import { FRAG_BLUR, FRAG_EFFECTS, FRAG_TONE_COLOR, VERT_SRC } from './shaders';

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const s = gl.createShader(type);
  if (!s) throw new Error('WebGL2 failed to create shader.');
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(s) ?? 'Unknown shader error';
    gl.deleteShader(s);
    throw new Error(`WebGL2 shader compile failed: ${info}`);
  }
  return s;
}

function linkProgram(gl: WebGL2RenderingContext, vertSrc: string, fragSrc: string): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  const p = gl.createProgram();
  if (!p) throw new Error('WebGL2 failed to create program.');
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(p) ?? 'Unknown link error';
    gl.deleteProgram(p);
    throw new Error(`WebGL2 program link failed: ${info}`);
  }
  return p;
}

function wheelVec(hue: number, sat: number): [number, number, number] {
  if (sat <= 0.01) return [0, 0, 0];
  const [r, g, b] = hslToRgb(hue, 1, 0.5);
  const m = (r + g + b) / 3;
  const s = sat / 100;
  return [(r - m) * s * 0.45, (g - m) * s * 0.45, (b - m) * s * 0.45];
}

interface FboTarget {
  fbo: WebGLFramebuffer;
  tex: WebGLTexture;
  width: number;
  height: number;
}

export class WebGLPhotoRenderer {
  public readonly canvas: HTMLCanvasElement | OffscreenCanvas;
  private gl: WebGL2RenderingContext | null = null;
  private progTone: WebGLProgram | null = null;
  private progBlur: WebGLProgram | null = null;
  private progFx: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private vbo: WebGLBuffer | null = null;

  private srcTex: WebGLTexture | null = null;
  private srcW = 0;
  private srcH = 0;
  private curveTex: WebGLTexture | null = null;
  private lut3dTex: WebGLTexture | null = null;
  private lut3dId: string | null = null;
  private maskTex: WebGLTexture | null = null;

  private fboA: FboTarget | null = null;
  private fboTmp: FboTarget | null = null;
  private fboFine: FboTarget | null = null;
  private fboMid: FboTarget | null = null;
  private fboFx: FboTarget | null = null;
  private useHalfFloat = false;
  public isLost = false;
  public readonly maxTextureSize: number;

  constructor(canvas?: HTMLCanvasElement | OffscreenCanvas) {
    this.canvas =
      canvas ??
      (typeof document !== 'undefined'
        ? document.createElement('canvas')
        : new OffscreenCanvas(1, 1));

    const gl = this.canvas.getContext('webgl2', {
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
      antialias: false,
      powerPreference: 'high-performance',
    }) as WebGL2RenderingContext | null;

    if (!gl) {
      throw new Error('WebGL2 context is not available on this device/browser.');
    }
    this.gl = gl;
    this.maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    this.useHalfFloat = Boolean(gl.getExtension('EXT_color_buffer_half_float') || gl.getExtension('EXT_color_buffer_float'));

    if ('addEventListener' in this.canvas) {
      this.canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this.isLost = true;
      });
    }

    this.initPipeline();
  }

  private initPipeline() {
    const gl = this.gl!;
    this.progTone = linkProgram(gl, VERT_SRC, FRAG_TONE_COLOR);
    this.progBlur = linkProgram(gl, VERT_SRC, FRAG_BLUR);
    this.progFx = linkProgram(gl, VERT_SRC, FRAG_EFFECTS);

    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    this.vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(this.progTone, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    this.curveTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.curveTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([255, 255, 255, 255]),
    );

    this.srcTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.srcTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([0, 0, 0, 255]),
    );

    // Dummy 1x1x1 3D LUT texture so sampler3D is ALWAYS complete and bound to unit 2
    // (avoids WebGL2 GL_INVALID_OPERATION when sampler2D and sampler3D share unit 0)
    this.lut3dTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, this.lut3dTex);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
    gl.texImage3D(
      gl.TEXTURE_3D,
      0,
      gl.RGBA,
      1,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([255, 255, 255, 255]),
    );

    this.maskTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([255, 255, 255, 255]),
    );
  }

  private ensureFbo(current: FboTarget | null, w: number, h: number): FboTarget {
    const gl = this.gl!;
    if (current && current.width === w && current.height === h) return current;
    if (current) {
      gl.deleteFramebuffer(current.fbo);
      gl.deleteTexture(current.tex);
    }
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    if (this.useHalfFloat) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }

    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

    // Fallback to RGBA8 if half-float framebuffer incomplete on specific GPU driver
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && this.useHalfFloat) {
      this.useHalfFloat = false;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fbo, tex, width: w, height: h };
  }

  public uploadSource(source: PixelBuffer): void {
    const gl = this.gl;
    if (!gl || this.isLost || !this.srcTex) return;
    if (source.width > this.maxTextureSize || source.height > this.maxTextureSize) {
      throw new Error(`Texture exceeds GPU MAX_TEXTURE_SIZE (${this.maxTextureSize}px).`);
    }
    gl.bindTexture(gl.TEXTURE_2D, this.srcTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      source.width,
      source.height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      source.data,
    );
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    this.srcW = source.width;
    this.srcH = source.height;
  }

  private uploadCurves(params: AdjustmentParams): boolean {
    const gl = this.gl!;
    const isIdentity = (pts: { x: number; y: number }[]) =>
      pts.length === 2 && pts[0]!.x === 0 && pts[0]!.y === 0 && pts[1]!.x === 1 && pts[1]!.y === 1;
    const hasCurves =
      !isIdentity(params.curves.master) ||
      !isIdentity(params.curves.r) ||
      !isIdentity(params.curves.g) ||
      !isIdentity(params.curves.b);
    if (!hasCurves) return false;

    const m = bakeCurveLut(params.curves.master, 256);
    const r = bakeCurveLut(params.curves.r, 256);
    const g = bakeCurveLut(params.curves.g, 256);
    const b = bakeCurveLut(params.curves.b, 256);
    const packed = new Uint8Array(256 * 4);
    for (let i = 0; i < 256; i++) {
      packed[i * 4] = Math.round(clamp01(r[i]!) * 255);
      packed[i * 4 + 1] = Math.round(clamp01(g[i]!) * 255);
      packed[i * 4 + 2] = Math.round(clamp01(b[i]!) * 255);
      packed[i * 4 + 3] = Math.round(clamp01(m[i]!) * 255);
    }
    gl.bindTexture(gl.TEXTURE_2D, this.curveTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, packed);
    return true;
  }

  private uploadLut3D(lut: ParsedLut | null): boolean {
    const gl = this.gl!;
    if (!lut || lut.type !== '3D') return false;
    if (this.lut3dId === lut.id && this.lut3dTex) return true;
    if (this.lut3dTex) gl.deleteTexture(this.lut3dTex);

    const n = lut.size;
    const rgba = new Uint8Array(n * n * n * 4);
    for (let i = 0, j = 0; i < n * n * n; i++, j += 3) {
      rgba[i * 4] = Math.round(clamp01(lut.data[j]!) * 255);
      rgba[i * 4 + 1] = Math.round(clamp01(lut.data[j + 1]!) * 255);
      rgba[i * 4 + 2] = Math.round(clamp01(lut.data[j + 2]!) * 255);
      rgba[i * 4 + 3] = 255;
    }
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_3D, tex);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA, n, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
    this.lut3dTex = tex;
    this.lut3dId = lut.id;
    return true;
  }

  private runBlurPass(srcTex: WebGLTexture, dst: FboTarget, sigma: number) {
    const gl = this.gl!;
    const w = dst.width;
    const h = dst.height;
    this.fboTmp = this.ensureFbo(this.fboTmp, w, h);

    gl.useProgram(this.progBlur);
    gl.bindVertexArray(this.vao);
    gl.viewport(0, 0, w, h);
    gl.uniform1f(gl.getUniformLocation(this.progBlur!, 'u_sigma'), sigma);

    // Horizontal
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboTmp.fbo);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, srcTex);
    gl.uniform1i(gl.getUniformLocation(this.progBlur!, 'u_tex'), 0);
    gl.uniform2f(gl.getUniformLocation(this.progBlur!, 'u_dir'), 1 / w, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // Vertical
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
    gl.bindTexture(gl.TEXTURE_2D, this.fboTmp.tex);
    gl.uniform2f(gl.getUniformLocation(this.progBlur!, 'u_dir'), 0, 1 / h);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /**
   * Render to internal canvas and optionally return readback ImageData.
   * Falls back to CPU pipeline if active selective mask adjustments or 1D LUT require exact per-mask blending.
   */
  public render(
    source: PixelBuffer,
    params: AdjustmentParams,
    options: RenderOptions & { readPixels?: boolean; reuseUploaded?: boolean } = {},
  ): { width: number; height: number; imageData?: ImageData; backend: 'webgl2' | 'cpu' } {
    const gl = this.gl;
    const masks: SelectiveMask[] = options.masks ?? [];
    const hasPerMaskEdits = masks.some((m) => m.visible && m.opacity > 0 && hasActiveMaskAdjustments(m));
    const has1dLut = Boolean(options.lut && options.lut.type === '1D' && params.lut.id === options.lut.id && params.lut.intensity > 0);
    const cropped = options.skipTransform
      ? { width: source.width, height: source.height }
      : computeCroppedDimensions(source.width, source.height, params.transform);
    const outW = Math.max(1, Math.round(options.outputWidth ?? cropped.width));
    const outH = Math.max(1, Math.round(options.outputHeight ?? cropped.height));

    // Use exact CPU float32 path when GPU context lost, oversized, per-mask local edits, or 1D LUT active
    if (
      !gl ||
      this.isLost ||
      source.width > this.maxTextureSize ||
      source.height > this.maxTextureSize ||
      outW > this.maxTextureSize ||
      outH > this.maxTextureSize ||
      hasPerMaskEdits ||
      has1dLut
    ) {
      const res = processImageCpu(source, params, options);
      if (this.canvas.width !== res.width || this.canvas.height !== res.height) {
        this.canvas.width = res.width;
        this.canvas.height = res.height;
      }
      const clamped = new Uint8ClampedArray(res.data.byteLength);
      clamped.set(res.data);
      const imageData = new ImageData(clamped, res.width, res.height);
      if (!options.readPixels) {
        // Draw CPU result onto WebGL canvas via texture so caller sees updated canvas
        if (gl && !this.isLost && res.width <= this.maxTextureSize && res.height <= this.maxTextureSize) {
          this.uploadSource(res);
          this.blitRawTexture(this.srcTex!, res.width, res.height);
        }
      }
      return { width: res.width, height: res.height, imageData: options.readPixels ? imageData : undefined, backend: 'cpu' };
    }

    if (!options.reuseUploaded || this.srcW !== source.width || this.srcH !== source.height) {
      this.uploadSource(source);
    }

    if (this.canvas.width !== outW || this.canvas.height !== outH) {
      this.canvas.width = outW;
      this.canvas.height = outH;
    }

    this.fboA = this.ensureFbo(this.fboA, outW, outH);
    const hasCurves = this.uploadCurves(params);
    const lutMatch = options.lut && params.lut.id === options.lut.id ? options.lut : null;
    const hasLut3d = this.uploadLut3D(lutMatch);

    // Pass 1: Tone & Colour
    gl.useProgram(this.progTone);
    gl.bindVertexArray(this.vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboA.fbo);
    gl.viewport(0, 0, outW, outH);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.srcTex);
    gl.uniform1i(gl.getUniformLocation(this.progTone!, 'u_tex'), 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.curveTex);
    gl.uniform1i(gl.getUniformLocation(this.progTone!, 'u_curveLut'), 1);

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_3D, this.lut3dTex);
    gl.uniform1i(gl.getUniformLocation(this.progTone!, 'u_lut3d'), 2);
    gl.uniform1i(gl.getUniformLocation(this.progTone!, 'u_hasLut3d'), hasLut3d ? 1 : 0);
    if (hasLut3d && lutMatch) {
      gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_lutMix'), clamp01(params.lut.intensity / 100));
      gl.uniform3fv(gl.getUniformLocation(this.progTone!, 'u_lutDomainMin'), lutMatch.domainMin);
      gl.uniform3fv(gl.getUniformLocation(this.progTone!, 'u_lutDomainMax'), lutMatch.domainMax);
    } else {
      gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_lutMix'), 0);
      gl.uniform3f(gl.getUniformLocation(this.progTone!, 'u_lutDomainMin'), 0, 0, 0);
      gl.uniform3f(gl.getUniformLocation(this.progTone!, 'u_lutDomainMax'), 1, 1, 1);
    }

    const t = params.transform;
    const orientedAspect =
      t.rotate90 === 1 || t.rotate90 === 3
        ? source.height / Math.max(1, source.width)
        : source.width / Math.max(1, source.height);

    gl.uniform4f(gl.getUniformLocation(this.progTone!, 'u_crop'), t.crop.x, t.crop.y, t.crop.w, t.crop.h);
    gl.uniform1i(gl.getUniformLocation(this.progTone!, 'u_rotate90'), t.rotate90);
    gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_angleRad'), (t.angle * Math.PI) / 180);
    gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_srcAspect'), orientedAspect);
    gl.uniform2f(gl.getUniformLocation(this.progTone!, 'u_flip'), t.flipH ? 1 : 0, t.flipV ? 1 : 0);
    gl.uniform2f(gl.getUniformLocation(this.progTone!, 'u_persp'), t.perspectiveV / 100, t.perspectiveH / 100);
    gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_lensDist'), (params.lens.distortion / 100) * 0.45);
    gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_lensVig'), params.lens.vignetteCorrection / 100);
    gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_lensCA'), (params.lens.chromaticAberration / 100) * 0.008);
    gl.uniform1i(gl.getUniformLocation(this.progTone!, 'u_skipTransform'), options.skipTransform || isIdentityTransform(t) ? 1 : 0);

    const wb = computeWhiteBalanceGains(params.colour.temperature, params.colour.tint);
    gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_expGain'), Math.pow(2, clamp(params.light.exposure, -5, 5)));
    gl.uniform3f(gl.getUniformLocation(this.progTone!, 'u_wbGain'), wb[0], wb[1], wb[2]);
    gl.uniform3f(
      gl.getUniformLocation(this.progTone!, 'u_rgbGain'),
      Math.pow(2, params.colour.rgbGain.r / 100),
      Math.pow(2, params.colour.rgbGain.g / 100),
      Math.pow(2, params.colour.rgbGain.b / 100),
    );
    gl.uniform3f(
      gl.getUniformLocation(this.progTone!, 'u_colourBal'),
      params.colour.colourBalance.r / 200,
      params.colour.colourBalance.g / 200,
      params.colour.colourBalance.b / 200,
    );
    gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_brightness'), params.light.brightness / 100);
    gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_contrast'), params.light.contrast / 100);
    gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_highlights'), params.light.highlights / 100);
    gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_shadows'), params.light.shadows / 100);
    gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_whites'), params.light.whites / 100);
    gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_blacks'), params.light.blacks / 100);
    gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_gammaInv'), 1 / clamp(params.light.gamma, 0.2, 3));
    gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_midtones'), params.light.midtones / 100);
    gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_fade'), clamp01(params.light.fade / 100));
    gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_dynComp'), clamp01(params.light.dynamicRange / 100));
    gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_dehaze'), params.detail.dehaze / 100);
    gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_satMult'), 1 + params.colour.saturation / 100);
    gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_vibrance'), params.colour.vibrance / 100);
    gl.uniform1i(gl.getUniformLocation(this.progTone!, 'u_hasCurves'), hasCurves ? 1 : 0);

    const hslArr = new Float32Array(24);
    let hslActive = 0;
    HSL_CHANNELS.forEach((ch, idx) => {
      const cv = params.colour.hsl[ch];
      if (Math.abs(cv.h) > 1e-3 || Math.abs(cv.s) > 1e-3 || Math.abs(cv.l) > 1e-3) hslActive = 1;
      hslArr[idx * 3] = (cv.h / 100) * 30;
      hslArr[idx * 3 + 1] = cv.s / 100;
      hslArr[idx * 3 + 2] = (cv.l / 100) * 0.35;
    });
    gl.uniform3fv(gl.getUniformLocation(this.progTone!, 'u_hsl'), hslArr);
    gl.uniform1i(gl.getUniformLocation(this.progTone!, 'u_hslActive'), hslActive);

    const shV = wheelVec(params.grading.shadows.hue, params.grading.shadows.saturation);
    const mdV = wheelVec(params.grading.midtones.hue, params.grading.midtones.saturation);
    const hiV = wheelVec(params.grading.highlights.hue, params.grading.highlights.saturation);
    const glV = wheelVec(params.grading.global.hue, params.grading.global.saturation);
    gl.uniform3fv(gl.getUniformLocation(this.progTone!, 'u_gradeSh'), shV);
    gl.uniform3fv(gl.getUniformLocation(this.progTone!, 'u_gradeMid'), mdV);
    gl.uniform3fv(gl.getUniformLocation(this.progTone!, 'u_gradeHi'), hiV);
    gl.uniform3fv(gl.getUniformLocation(this.progTone!, 'u_gradeGl'), glV);
    gl.uniform4f(
      gl.getUniformLocation(this.progTone!, 'u_gradeLum'),
      (params.grading.shadows.luminance / 100) * 0.22,
      (params.grading.midtones.luminance / 100) * 0.22,
      (params.grading.highlights.luminance / 100) * 0.22,
      (params.grading.global.luminance / 100) * 0.22,
    );
    gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_gradeBal'), params.grading.balance / 100);
    gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_gradeBlend'), clamp(params.grading.blending / 100, 0.05, 1));
    gl.uniform1f(gl.getUniformLocation(this.progTone!, 'u_gradeIntensity'), clamp01(params.grading.intensity / 100));

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // Pass 2: Conditional Gaussian blur passes
    const sharpAmt =
      (params.detail.sharpening / 100) * 1.15 +
      (options.includeOutputSharpening ? (params.outputSharpening / 100) * 0.65 : 0);
    const needFine = Math.abs(params.detail.texture) > 0.1 || sharpAmt > 0.005;
    const needMid = Math.abs(params.detail.clarity) > 0.1;
    const fx = params.effects;
    const needFxBlur =
      fx.gaussianBlur > 0.2 ||
      fx.backgroundBlur > 0.2 ||
      fx.glow > 0.2 ||
      fx.softFocus > 0.2 ||
      fx.bloom > 0.2;

    this.fboFine = this.ensureFbo(this.fboFine, outW, outH);
    this.fboMid = this.ensureFbo(this.fboMid, outW, outH);
    this.fboFx = this.ensureFbo(this.fboFx, outW, outH);

    if (needFine) this.runBlurPass(this.fboA.tex, this.fboFine, Math.max(0.8, params.detail.sharpeningRadius));
    if (needMid) this.runBlurPass(this.fboA.tex, this.fboMid, 4.0);
    if (needFxBlur) {
      const fxSigma = Math.max(
        (fx.gaussianBlur / 100) * 10,
        (fx.backgroundBlur / 100) * 12,
        fx.glow > 0.2 ? 5.5 : 0,
        fx.bloom > 0.2 ? 7.0 : 0,
        fx.softFocus > 0.2 ? 4.5 + (fx.softFocus / 100) * 4.5 : 0,
      );
      this.runBlurPass(this.fboA.tex, this.fboFx, Math.min(18, fxSigma));
    }

    // Optional focus mask for background blur
    let hasMaskTex = 0;
    const activeMask = masks.find((m) => m.visible);
    if (fx.backgroundBlur > 0.2 && activeMask && this.maskTex) {
      const mBuf = buildMaskBuffer(activeMask, Math.min(256, outW), Math.min(256, outH));
      const mW = Math.min(256, outW);
      const mH = Math.min(256, outH);
      const mByte = new Uint8Array(mW * mH * 4);
      for (let i = 0; i < mBuf.length; i++) {
        const v = Math.round(clamp01(mBuf[i]!) * 255);
        mByte[i * 4] = v;
        mByte[i * 4 + 1] = v;
        mByte[i * 4 + 2] = v;
        mByte[i * 4 + 3] = 255;
      }
      gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, mW, mH, 0, gl.RGBA, gl.UNSIGNED_BYTE, mByte);
      hasMaskTex = 1;
    }

    // Pass 3: Denoise + Details + Creative Effects -> Default Framebuffer
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, outW, outH);
    gl.useProgram(this.progFx);
    gl.bindVertexArray(this.vao);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.fboA.tex);
    gl.uniform1i(gl.getUniformLocation(this.progFx!, 'u_tex'), 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, needFine ? this.fboFine.tex : this.fboA.tex);
    gl.uniform1i(gl.getUniformLocation(this.progFx!, 'u_blurFine'), 1);

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, needMid ? this.fboMid.tex : this.fboA.tex);
    gl.uniform1i(gl.getUniformLocation(this.progFx!, 'u_blurMid'), 2);

    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, needFxBlur ? this.fboFx.tex : this.fboA.tex);
    gl.uniform1i(gl.getUniformLocation(this.progFx!, 'u_blurFx'), 3);

    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    gl.uniform1i(gl.getUniformLocation(this.progFx!, 'u_maskTex'), 4);
    gl.uniform1i(gl.getUniformLocation(this.progFx!, 'u_hasMaskTex'), hasMaskTex);

    gl.uniform2f(gl.getUniformLocation(this.progFx!, 'u_texel'), 1 / outW, 1 / outH);
    gl.uniform2f(gl.getUniformLocation(this.progFx!, 'u_res'), outW, outH);
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_aspect'), outW / Math.max(1, outH));

    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_lumaDenoise'), clamp01(params.detail.luminanceDenoise / 100));
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_chromaDenoise'), clamp01(params.detail.colourDenoise / 100));
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_clarity'), (params.detail.clarity / 100) * 0.55);
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_texture'), (params.detail.texture / 100) * 0.45);
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_sharpAmt'), sharpAmt);
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_gaussMix'), fx.gaussianBlur > 0.2 ? 1 : 0);
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_bgBlurMix'), fx.backgroundBlur > 0.2 ? 1 : 0);
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_glowMix'), (fx.glow / 100) * 0.48);
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_softFocusMix'), (fx.softFocus / 100) * 0.55);
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_bloomMix'), (fx.bloom / 100) * 0.85);

    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_monoMix'), clamp01(fx.monochrome / 100));
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_sepiaMix'), clamp01(fx.sepia / 100));
    gl.uniform1i(gl.getUniformLocation(this.progFx!, 'u_duoEnabled'), fx.duotone.enabled ? 1 : 0);
    gl.uniform3fv(gl.getUniformLocation(this.progFx!, 'u_duoSh'), hexToRgb01(fx.duotone.shadowHex));
    gl.uniform3fv(gl.getUniformLocation(this.progFx!, 'u_duoHi'), hexToRgb01(fx.duotone.highlightHex));
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_duoMix'), clamp01(fx.duotone.mix / 100));
    gl.uniform1i(gl.getUniformLocation(this.progFx!, 'u_isoEnabled'), fx.colourIsolation.enabled ? 1 : 0);
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_isoHue'), fx.colourIsolation.targetHue);
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_isoRange'), fx.colourIsolation.range);
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_isoSoft'), fx.colourIsolation.softness);
    gl.uniform1i(gl.getUniformLocation(this.progFx!, 'u_postEnabled'), fx.posterize.enabled ? 1 : 0);
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_postLevels'), fx.posterize.levels);
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_matte'), clamp01(fx.matte / 100));
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_vigAmt'), fx.vignetteAmount / 100);
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_vigMid'), clamp(fx.vignetteMidpoint / 100, 0.05, 1));
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_vigFeather'), Math.max(0.05, fx.vignetteFeather / 100));
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_vigRound'), fx.vignetteRoundness / 100);
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_grainAmt'), clamp01(fx.grainAmount / 100) * 0.22);
    gl.uniform1f(gl.getUniformLocation(this.progFx!, 'u_grainSize'), Math.max(0.5, fx.grainSize));
    gl.uniform1i(gl.getUniformLocation(this.progFx!, 'u_grainSeed'), fx.grainSeed | 0);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (options.readPixels) {
      const flipped = new Uint8ClampedArray(outW * outH * 4);
      gl.readPixels(0, 0, outW, outH, gl.RGBA, gl.UNSIGNED_BYTE, flipped);
      // Flip vertically from GL origin (bottom-left) to ImageData origin (top-left)
      const topDown = new Uint8ClampedArray(outW * outH * 4);
      const rowBytes = outW * 4;
      for (let y = 0; y < outH; y++) {
        topDown.set(flipped.subarray((outH - 1 - y) * rowBytes, (outH - y) * rowBytes), y * rowBytes);
      }
      return { width: outW, height: outH, imageData: new ImageData(topDown, outW, outH), backend: 'webgl2' };
    }

    return { width: outW, height: outH, backend: 'webgl2' };
  }

  private blitRawTexture(tex: WebGLTexture, w: number, h: number) {
    const gl = this.gl!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(this.progBlur);
    gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(gl.getUniformLocation(this.progBlur!, 'u_tex'), 0);
    gl.uniform1f(gl.getUniformLocation(this.progBlur!, 'u_sigma'), 0);
    gl.uniform2f(gl.getUniformLocation(this.progBlur!, 'u_dir'), 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  public dispose(): void {
    const gl = this.gl;
    if (!gl) return;
    for (const target of [this.fboA, this.fboTmp, this.fboFine, this.fboMid, this.fboFx]) {
      if (target) {
        gl.deleteFramebuffer(target.fbo);
        gl.deleteTexture(target.tex);
      }
    }
    this.fboA = this.fboTmp = this.fboFine = this.fboMid = this.fboFx = null;
    for (const tex of [this.srcTex, this.curveTex, this.lut3dTex, this.maskTex]) {
      if (tex) gl.deleteTexture(tex);
    }
    this.srcTex = this.curveTex = this.lut3dTex = this.maskTex = null;
    if (this.vbo) gl.deleteBuffer(this.vbo);
    if (this.vao) gl.deleteVertexArray(this.vao);
    for (const p of [this.progTone, this.progBlur, this.progFx]) {
      if (p) gl.deleteProgram(p);
    }
    this.progTone = this.progBlur = this.progFx = null;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    this.gl = null;
  }
}
