export const VERT_SRC = `#version 300 es
precision highp float;
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// Pass 1: Transform + Lens + Exposure + WB + Tone + Curves + HSL + Grading + 3D/1D LUT
export const FRAG_TONE_COLOR = `#version 300 es
precision highp float;
precision highp sampler3D;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_tex;
uniform sampler2D u_curveLut; // 256x1 RGBA (r=R, g=G, b=B, a=Master)
uniform sampler3D u_lut3d;
uniform int u_hasLut3d;
uniform float u_lutMix;
uniform vec3 u_lutDomainMin;
uniform vec3 u_lutDomainMax;

// Transform & lens
uniform vec4 u_crop; // x, y, w, h
uniform int u_rotate90;
uniform float u_angleRad;
uniform float u_srcAspect;
uniform vec2 u_flip; // 0 or 1
uniform vec2 u_persp; // pv, ph
uniform float u_lensDist;
uniform float u_lensVig;
uniform float u_lensCA;
uniform int u_skipTransform;

// Light
uniform float u_expGain;
uniform vec3 u_wbGain;
uniform vec3 u_rgbGain;
uniform vec3 u_colourBal;
uniform float u_brightness;
uniform float u_contrast;
uniform float u_highlights;
uniform float u_shadows;
uniform float u_whites;
uniform float u_blacks;
uniform float u_gammaInv;
uniform float u_midtones;
uniform float u_fade;
uniform float u_dynComp;
uniform float u_dehaze;
uniform float u_satMult;
uniform float u_vibrance;
uniform int u_hasCurves;

// HSL 8 channels
uniform vec3 u_hsl[8]; // (hDeg, s, l)
uniform int u_hslActive;

// Grading
uniform vec3 u_gradeSh;
uniform vec3 u_gradeMid;
uniform vec3 u_gradeHi;
uniform vec3 u_gradeGl;
uniform vec4 u_gradeLum; // sh, mid, hi, gl
uniform float u_gradeBal;
uniform float u_gradeBlend;
uniform float u_gradeIntensity;

const float PI = 3.14159265359;
const float HSL_CENTERS[8] = float[8](0.0, 30.0, 58.0, 122.0, 180.0, 222.0, 272.0, 316.0);
const float HSL_WIDTHS[8] = float[8](34.0, 28.0, 34.0, 52.0, 42.0, 46.0, 44.0, 42.0);

float rec709(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

vec3 srgbToLinear(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  vec3 lo = c / 12.92;
  vec3 hi = pow((c + 0.055) / 1.055, vec3(2.4));
  return mix(hi, lo, vec3(lessThanEqual(c, vec3(0.04045))));
}

vec3 linearToSrgb(vec3 c) {
  c = max(c, vec3(0.0));
  vec3 lo = c * 12.92;
  vec3 hi = 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055;
  return clamp(mix(hi, lo, vec3(lessThanEqual(c, vec3(0.0031308)))), 0.0, 1.0);
}

vec3 rgbToHsl(vec3 c) {
  float mx = max(c.r, max(c.g, c.b));
  float mn = min(c.r, min(c.g, c.b));
  float l = 0.5 * (mx + mn);
  if (mx == mn) return vec3(0.0, 0.0, l);
  float d = mx - mn;
  float s = l > 0.5 ? d / (2.0 - mx - mn) : d / (mx + mn);
  float h = 0.0;
  if (mx == c.r) h = (c.g - c.b) / d + (c.g < c.b ? 6.0 : 0.0);
  else if (mx == c.g) h = (c.b - c.r) / d + 2.0;
  else h = (c.r - c.g) / d + 4.0;
  return vec3(h * 60.0, s, l);
}

float hue2rgb(float p, float q, float t) {
  if (t < 0.0) t += 1.0;
  if (t > 1.0) t -= 1.0;
  if (t < 1.0 / 6.0) return p + (q - p) * 6.0 * t;
  if (t < 0.5) return q;
  if (t < 2.0 / 3.0) return p + (q - p) * (2.0 / 3.0 - t) * 6.0;
  return p;
}

vec3 hslToRgb(float hDeg, float s, float l) {
  float h = fract(mod(hDeg, 360.0) / 360.0 + 1.0);
  s = clamp(s, 0.0, 1.0);
  l = clamp(l, 0.0, 1.0);
  if (s == 0.0) return vec3(l);
  float q = l < 0.5 ? l * (1.0 + s) : l + s - l * s;
  float p = 2.0 * l - q;
  return vec3(hue2rgb(p, q, h + 1.0 / 3.0), hue2rgb(p, q, h), hue2rgb(p, q, h - 1.0 / 3.0));
}

float angDist(float a, float b) {
  return abs(mod(a - b + 540.0, 360.0) - 180.0);
}

vec2 mapUV(vec2 dst) {
  if (u_skipTransform == 1) return dst;
  // Flip Y into top-down image space to match CPU geometry math
  vec2 td = vec2(dst.x, 1.0 - dst.y);
  float ox = u_crop.x + td.x * u_crop.z;
  float oy = u_crop.y + td.y * u_crop.w;

  if (abs(u_persp.x) > 1e-4 || abs(u_persp.y) > 1e-4) {
    float cx = ox - 0.5;
    float cy = oy - 0.5;
    float denom = 1.0 + cy * u_persp.x * 0.85 + cx * u_persp.y * 0.85;
    float invD = abs(denom) < 0.2 ? (denom < 0.0 ? -5.0 : 5.0) : 1.0 / denom;
    ox = 0.5 + cx * invD;
    oy = 0.5 + cy * invD;
  }

  if (u_flip.x > 0.5) ox = 1.0 - ox;
  if (u_flip.y > 0.5) oy = 1.0 - oy;

  if (abs(u_angleRad) > 1e-5) {
    float dx = (ox - 0.5) * u_srcAspect;
    float dy = oy - 0.5;
    float cs = cos(-u_angleRad);
    float sn = sin(-u_angleRad);
    ox = (dx * cs - dy * sn) / u_srcAspect + 0.5;
    oy = (dx * sn + dy * cs) + 0.5;
  }

  float su = ox;
  float sv = oy;
  if (u_rotate90 == 1) { su = oy; sv = 1.0 - ox; }
  else if (u_rotate90 == 2) { su = 1.0 - ox; sv = 1.0 - oy; }
  else if (u_rotate90 == 3) { su = 1.0 - oy; sv = ox; }

  return vec2(su, 1.0 - sv);
}

void main() {
  vec2 uv = mapUV(v_uv);
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    fragColor = vec4(0.0);
    return;
  }

  vec2 luv = uv;
  if (abs(u_lensDist) > 1e-5) {
    vec2 c = uv - 0.5;
    luv = 0.5 + c * (1.0 + u_lensDist * dot(c, c));
  }
  if (luv.x < 0.0 || luv.x > 1.0 || luv.y < 0.0 || luv.y > 1.0) {
    fragColor = vec4(0.0);
    return;
  }

  vec4 samp;
  if (abs(u_lensCA) > 1e-6) {
    vec2 c = luv - 0.5;
    float r = texture(u_tex, clamp(0.5 + c * (1.0 + u_lensCA), 0.0, 1.0)).r;
    vec4 g = texture(u_tex, luv);
    float b = texture(u_tex, clamp(0.5 + c * (1.0 - u_lensCA), 0.0, 1.0)).b;
    samp = vec4(r, g.g, b, g.a);
  } else {
    samp = texture(u_tex, luv);
  }

  vec3 lin = srgbToLinear(samp.rgb);

  if (abs(u_lensVig) > 1e-4) {
    vec2 d = uv - 0.5;
    lin *= max(0.2, 1.0 + u_lensVig * dot(d, d) * 2.1);
  }

  lin *= u_expGain * u_wbGain * u_rgbGain;

  if (u_dynComp > 1e-4) {
    float k = u_dynComp * 1.45;
    float scaleNorm = 1.0 + k * 0.55;
    lin = (lin / (1.0 + k * lin)) * scaleNorm;
    float lift = u_dynComp * 0.08;
    lin = pow(max(lin, vec3(0.0)), vec3(1.0 - u_dynComp * 0.22)) + lift * (1.0 - clamp(lin, 0.0, 1.0));
  }

  if (abs(u_dehaze) > 1e-4) {
    if (u_dehaze > 0.0) {
      float floorH = u_dehaze * 0.14;
      float trans = max(0.35, 1.0 - u_dehaze * 0.42);
      lin = max(vec3(0.0), (lin - floorH) / trans);
    } else {
      float fog = -u_dehaze * 0.35;
      lin = mix(lin, vec3(0.68, 0.70, 0.74), fog);
    }
  }

  vec3 c = linearToSrgb(lin);

  if (abs(u_brightness) > 1e-4) c = clamp(c + u_brightness * 0.34, 0.0, 1.0);

  float lum0 = rec709(c);
  if (abs(u_highlights) > 1e-4) c = clamp(c + u_highlights * 0.34 * smoothstep(0.35, 1.0, lum0), 0.0, 1.0);
  if (abs(u_shadows) > 1e-4) c = clamp(c + u_shadows * 0.36 * (1.0 - smoothstep(0.0, 0.65, lum0)), 0.0, 1.0);
  if (abs(u_midtones) > 1e-4) c = clamp(c + u_midtones * 0.25 * exp(-pow(lum0 - 0.5, 2.0) / 0.12), 0.0, 1.0);
  if (abs(u_whites) > 1e-4 || abs(u_blacks) > 1e-4) {
    float bp = -u_blacks * 0.14;
    float wp = 1.0 - u_whites * 0.16;
    c = clamp((c - bp) / max(0.15, wp - bp), 0.0, 1.0);
  }
  if (abs(u_gammaInv - 1.0) > 1e-4) c = pow(clamp(c, 0.0, 1.0), vec3(u_gammaInv));
  if (abs(u_contrast) > 1e-4) c = clamp((c - 0.5) * (1.0 + u_contrast * 0.9) + 0.5, 0.0, 1.0);

  float mw = 1.0 - abs(rec709(c) * 2.0 - 1.0) * 0.55;
  c = clamp(c + u_colourBal * mw, 0.0, 1.0);

  if (u_fade > 1e-4) {
    float lift = u_fade * 0.16;
    c = clamp(lift + c * (1.0 - lift * 0.92), 0.0, 1.0);
  }

  if (u_hasCurves == 1) {
    c.r = texture(u_curveLut, vec2(c.r, 0.5)).a;
    c.g = texture(u_curveLut, vec2(c.g, 0.5)).a;
    c.b = texture(u_curveLut, vec2(c.b, 0.5)).a;
    c.r = texture(u_curveLut, vec2(c.r, 0.5)).r;
    c.g = texture(u_curveLut, vec2(c.g, 0.5)).g;
    c.b = texture(u_curveLut, vec2(c.b, 0.5)).b;
  }

  if (abs(u_satMult - 1.0) > 1e-4 || abs(u_vibrance) > 1e-4) {
    float l = rec709(c);
    float currSat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
    float eff = max(0.0, u_satMult + u_vibrance * (1.0 - currSat) * 0.85);
    c = clamp(mix(vec3(l), c, eff), 0.0, 1.0);
  }

  if (u_hslActive == 1) {
    vec3 hsl = rgbToHsl(c);
    float dH = 0.0, dS = 0.0, dL = 0.0;
    for (int i = 0; i < 8; i++) {
      float d = angDist(hsl.x, HSL_CENTERS[i]);
      if (d < HSL_WIDTHS[i]) {
        float w = 0.5 * (1.0 + cos(PI * d / HSL_WIDTHS[i]));
        dH += u_hsl[i].x * w;
        dS += u_hsl[i].y * w;
        dL += u_hsl[i].z * w;
      }
    }
    if (abs(dH) > 1e-4 || abs(dS) > 1e-4 || abs(dL) > 1e-4) {
      c = hslToRgb(hsl.x + dH, hsl.y * (1.0 + dS), hsl.z + dL * (0.35 + hsl.y * 0.65));
    }
  }

  if (u_gradeIntensity > 1e-4) {
    float l = rec709(c);
    float pivot = clamp(0.5 - u_gradeBal * 0.25, 0.2, 0.8);
    float feather = 0.2 + u_gradeBlend * 0.35;
    float wSh = 1.0 - smoothstep(pivot - feather, pivot + feather * 0.35, l);
    float wHi = smoothstep(pivot - feather * 0.35, pivot + feather, l);
    float wMid = max(0.0, 1.0 - wSh - wHi);
    vec3 add = (u_gradeSh + u_gradeLum.x) * wSh
             + (u_gradeMid + u_gradeLum.y) * wMid
             + (u_gradeHi + u_gradeLum.z) * wHi
             + (u_gradeGl + u_gradeLum.w);
    c = clamp(c + add * u_gradeIntensity, 0.0, 1.0);
  }

  if (u_hasLut3d == 1 && u_lutMix > 1e-4) {
    vec3 coord = clamp((c - u_lutDomainMin) / (u_lutDomainMax - u_lutDomainMin), 0.0, 1.0);
    vec3 lutCol = clamp(texture(u_lut3d, coord).rgb, 0.0, 1.0);
    c = mix(c, lutCol, u_lutMix);
  }

  fragColor = vec4(c, samp.a);
}
`;

// Pass 2: Separable Gaussian Blur / High-Pass helper
export const FRAG_BLUR = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 fragColor;
uniform sampler2D u_tex;
uniform vec2 u_dir; // (1/w, 0) or (0, 1/h)
uniform float u_sigma;

void main() {
  if (u_sigma < 0.35) {
    fragColor = texture(u_tex, v_uv);
    return;
  }
  int rad = int(min(18.0, max(1.0, ceil(u_sigma * 2.5))));
  float twoS2 = 2.0 * u_sigma * u_sigma;
  vec4 acc = vec4(0.0);
  float wSum = 0.0;
  for (int k = -18; k <= 18; k++) {
    if (k < -rad || k > rad) continue;
    float fk = float(k);
    float w = exp(-(fk * fk) / twoS2);
    vec2 uv = clamp(v_uv + u_dir * fk, 0.0, 1.0);
    acc += texture(u_tex, uv) * w;
    wSum += w;
  }
  fragColor = acc / wSum;
}
`;

// Pass 3: YCbCr Bilateral Denoise + Detail (Sharpen / Clarity / Texture) + Creative Effects + Grain
export const FRAG_EFFECTS = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_tex;      // Base tone-adjusted image
uniform sampler2D u_blurFine; // sigma ~1.3
uniform sampler2D u_blurMid;  // sigma ~4.0
uniform sampler2D u_blurFx;   // sigma for blur/glow/bloom/bgBlur
uniform sampler2D u_maskTex;  // optional background blur focus mask
uniform int u_hasMaskTex;

uniform vec2 u_texel;
uniform vec2 u_res;
uniform float u_aspect;

uniform float u_lumaDenoise;
uniform float u_chromaDenoise;
uniform float u_clarity;
uniform float u_texture;
uniform float u_sharpAmt;
uniform float u_gaussMix;
uniform float u_bgBlurMix;
uniform float u_glowMix;
uniform float u_softFocusMix;
uniform float u_bloomMix;

uniform float u_monoMix;
uniform float u_sepiaMix;
uniform int u_duoEnabled;
uniform vec3 u_duoSh;
uniform vec3 u_duoHi;
uniform float u_duoMix;
uniform int u_isoEnabled;
uniform float u_isoHue;
uniform float u_isoRange;
uniform float u_isoSoft;
uniform int u_postEnabled;
uniform float u_postLevels;
uniform float u_matte;
uniform float u_vigAmt;
uniform float u_vigMid;
uniform float u_vigFeather;
uniform float u_vigRound;
uniform float u_grainAmt;
uniform float u_grainSize;
uniform int u_grainSeed;

float rec709(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

vec3 rgbToYcbcr(vec3 c) {
  return vec3(
    0.299 * c.r + 0.587 * c.g + 0.114 * c.b,
    -0.168736 * c.r - 0.331264 * c.g + 0.5 * c.b,
    0.5 * c.r - 0.418688 * c.g - 0.081312 * c.b
  );
}
vec3 ycbcrToRgb(vec3 ycc) {
  return vec3(
    ycc.x + 1.402 * ycc.z,
    ycc.x - 0.344136 * ycc.y - 0.714136 * ycc.z,
    ycc.x + 1.772 * ycc.y
  );
}

float rgbHue(vec3 c) {
  float mx = max(c.r, max(c.g, c.b));
  float mn = min(c.r, min(c.g, c.b));
  if (mx == mn) return 0.0;
  float d = mx - mn;
  float h = 0.0;
  if (mx == c.r) h = (c.g - c.b) / d + (c.g < c.b ? 6.0 : 0.0);
  else if (mx == c.g) h = (c.b - c.r) / d + 2.0;
  else h = (c.r - c.g) / d + 4.0;
  return h * 60.0;
}

float grainHash(int x, int y, int seed) {
  int n = x * 374761393 + y * 668265263 + seed * 1442695041;
  n = (n ^ (n >> 13)) * 1274126177;
  n = n ^ (n >> 16);
  uint u = uint(n);
  return (float(u) / 4294967295.0) * 2.0 - 1.0;
}

void main() {
  vec4 base = texture(u_tex, v_uv);
  vec3 c = base.rgb;

  // YCbCr Bilateral Denoise
  if (u_lumaDenoise > 0.002 || u_chromaDenoise > 0.002) {
    vec3 cycc = rgbToYcbcr(c);
    float lMix = u_lumaDenoise * 0.88;
    float cMix = u_chromaDenoise * 0.94;
    float lSig = 0.04 + u_lumaDenoise * 0.18;
    float cSig = 0.08 + u_chromaDenoise * 0.25;
    float invL = 1.0 / (2.0 * lSig * lSig);
    float invC = 1.0 / (2.0 * cSig * cSig);
    int rad = (u_lumaDenoise > 0.45 || u_chromaDenoise > 0.45) ? 2 : 1;
    float ySum = 0.0, yW = 0.0, cbSum = 0.0, crSum = 0.0, cW = 0.0;
    for (int dy = -2; dy <= 2; dy++) {
      if (dy < -rad || dy > rad) continue;
      for (int dx = -2; dx <= 2; dx++) {
        if (dx < -rad || dx > rad) continue;
        vec3 nycc = rgbToYcbcr(texture(u_tex, clamp(v_uv + vec2(float(dx), float(dy)) * u_texel, 0.0, 1.0)).rgb);
        float sp = exp(-float(dx * dx + dy * dy) / float(rad * rad + 1));
        float dyv = nycc.x - cycc.x;
        float wy = sp * exp(-(dyv * dyv) * invL);
        ySum += nycc.x * wy; yW += wy;
        vec2 dc = nycc.yz - cycc.yz;
        float wc = sp * exp(-dot(dc, dc) * invC);
        cbSum += nycc.y * wc; crSum += nycc.z * wc; cW += wc;
      }
    }
    vec3 outYcc = vec3(
      lMix > 0.0 ? mix(cycc.x, ySum / yW, lMix) : cycc.x,
      cMix > 0.0 ? mix(cycc.y, cbSum / cW, cMix) : cycc.y,
      cMix > 0.0 ? mix(cycc.z, crSum / cW, cMix) : cycc.z
    );
    c = clamp(ycbcrToRgb(outYcc), 0.0, 1.0);
  }

  // Clarity & Texture
  if (abs(u_clarity) > 0.001 || abs(u_texture) > 0.001) {
    float lum = rec709(c);
    float midW = 4.0 * lum * (1.0 - lum);
    vec3 bMid = texture(u_blurMid, v_uv).rgb;
    vec3 bFine = texture(u_blurFine, v_uv).rgb;
    c += (c - bMid) * u_clarity * midW + (c - bFine) * u_texture;
    c = clamp(c, 0.0, 1.0);
  }

  // Unsharp mask sharpening
  if (u_sharpAmt > 0.005) {
    vec3 bFine = texture(u_blurFine, v_uv).rgb;
    c = clamp(c + (c - bFine) * u_sharpAmt, 0.0, 1.0);
  }

  vec3 bFx = texture(u_blurFx, v_uv).rgb;
  if (u_gaussMix > 0.001) c = mix(c, bFx, u_gaussMix);

  if (u_bgBlurMix > 0.001) {
    float bgW;
    if (u_hasMaskTex == 1) {
      bgW = 1.0 - texture(u_maskTex, vec2(v_uv.x, 1.0 - v_uv.y)).r;
    } else {
      float dx = (v_uv.x - 0.5) / 0.34;
      float dy = ((1.0 - v_uv.y) - 0.48) / 0.38;
      bgW = smoothstep(0.65, 1.35, length(vec2(dx, dy)));
    }
    c = mix(c, bFx, bgW * u_bgBlurMix);
  }

  if (u_glowMix > 0.001) c = 1.0 - (1.0 - c) * (1.0 - bFx * u_glowMix);
  if (u_softFocusMix > 0.001) c = mix(c, bFx, u_softFocusMix);
  if (u_bloomMix > 0.001) {
    float bLum = rec709(bFx);
    c = clamp(c + bFx * smoothstep(0.45, 0.92, bLum) * u_bloomMix, 0.0, 1.0);
  }

  if (u_monoMix > 1e-4) c = mix(c, vec3(rec709(c)), u_monoMix);
  if (u_sepiaMix > 1e-4) {
    vec3 sep = clamp(vec3(
      dot(c, vec3(0.393, 0.769, 0.189)),
      dot(c, vec3(0.349, 0.686, 0.168)),
      dot(c, vec3(0.272, 0.534, 0.131))
    ), 0.0, 1.0);
    c = mix(c, sep, u_sepiaMix);
  }
  if (u_duoEnabled == 1 && u_duoMix > 1e-4) {
    c = mix(c, mix(u_duoSh, u_duoHi, rec709(c)), u_duoMix);
  }
  if (u_isoEnabled == 1) {
    float h = rgbHue(c);
    float d = abs(mod(h - u_isoHue + 540.0, 360.0) - 180.0);
    float keep = 1.0 - smoothstep(u_isoRange, u_isoRange + max(1.0, u_isoSoft), d);
    c = mix(vec3(rec709(c)), c, keep);
  }
  if (u_postEnabled == 1) {
    float lv = max(1.0, u_postLevels - 1.0);
    c = floor(c * lv + 0.5) / lv;
  }
  if (u_matte > 1e-4) {
    float lo = u_matte * 0.13;
    float hi = 1.0 - u_matte * 0.08;
    c = lo + c * (hi - lo);
  }
  if (abs(u_vigAmt) > 1e-4) {
    vec2 n = v_uv - 0.5;
    float rx = n.x * (u_vigRound >= 0.0 ? 1.0 + u_vigRound * (u_aspect - 1.0) : 1.0);
    float ry = n.y * (u_vigRound < 0.0 ? 1.0 - u_vigRound * (1.0 / u_aspect - 1.0) : 1.0);
    float d = length(vec2(rx, ry)) * 1.4142;
    float f = max(0.05, u_vigFeather);
    float m = smoothstep(u_vigMid - f * 0.5, u_vigMid + f * 0.6, d);
    if (u_vigAmt < 0.0) c *= max(0.0, 1.0 + u_vigAmt * m * 0.92);
    else c = mix(c, vec3(1.0), u_vigAmt * m * 0.85);
  }
  if (u_grainAmt > 1e-5) {
    int gx = int(floor((v_uv.x * u_res.x) / max(0.5, u_grainSize)));
    int gy = int(floor(((1.0 - v_uv.y) * u_res.y) / max(0.5, u_grainSize)));
    float n = grainHash(gx, gy, u_grainSeed);
    float lum = rec709(c);
    float lm = max(0.2, 1.0 - abs(lum - 0.5) * 1.2);
    c = clamp(c + n * u_grainAmt * lm, 0.0, 1.0);
  }

  fragColor = vec4(c, base.a);
}
`;
