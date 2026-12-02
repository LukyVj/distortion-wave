// distortion-wave/vice — the distortion wave, in neon.
//
//   import { distortionWave } from 'distortion-wave';
//   import { vice } from 'distortion-wave/vice';
//
//   distortionWave(card, update, { effect: vice, source: button });   // the same wave: the front is a neon tube, a
//                                                                       // synthwave grid scrolls behind it, the outline
//                                                                       // lights up like a sign
// A separate entry: the core stays as light when you don't use it.
// Part of distortion-wave · MIT © Lucas Bonomi

// Hooks into the wave shader (renderer.js · FS_MAIN, compiled with #define FX). The front is a neon tube: a white-hot
// core in a wide coloured halo whose hue runs along it. Behind it the content dims to night, with scanlines, and a
// grid recedes in perspective (rows bunch up as they go back, and scroll). Where the front has been, the outline turns
// into a neon sign: a tube set just inside the edge, in segments that alternate colour and sometimes flicker.
// The sparks are glowing five-point stars (VICE_DOTS).
const VICE_WAVE = `
uniform float uVTube, uVGlow, uVGrid, uVCell, uVSign, uVFlicker, uVScan, uVNorm;
float vHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 vNeon(float u) { vec3 lab = paletteAt(u); lab.yz *= 1.25; return clamp(oklabToSrgb(lab), 0.0, 1.0); }
float vLine(float v, float w) { float d = abs(fract(v + 0.5) - 0.5); return clamp(1.0 - d / (w * 1.2), 0.0, 1.0) + 0.3 * exp(-d / (w * 4.0)); }
float fxFront(vec2 q, vec2 p) { return 0.0; }
vec4 fxOver(vec4 o, vec2 p, vec2 c, float sd, float fd, vec2 fq, float fg) {
  float px = uRes.x / uSize.x;
  float inside = clamp(0.5 - sd * px, 0.0, 1.0);
  if (!uLaunched || uGlow < 0.001) return o;
  float k = min(uGlow * 1.5, 1.0) * inside, t = uTime;
  float s = uRing ? atan(fq.y, fq.x) * uRadius : fq.x;
  if (inside > 0.0) {
    // behind the front: night, scanlines and a receding grid
    if (fd < 0.0 && fd > -uTail * 1.6) {
      float r = -fd, left = (1.0 - clamp(r / (uTail * 1.6), 0.0, 1.0)) * smoothstep(0.0, uVTube * 2.0, r);
      float night = left * k;
      o.rgb *= 1.0 - 0.35 * night;
      o.rgb *= 1.0 - uVScan * 0.18 * night * (0.5 + 0.5 * sin(p.y * 2.0944));
      if (uVGrid > 0.0) {
        float cw = uVCell * (1.0 + r / (uVCell * 6.0)), row = log(1.0 + r / uVCell) * 3.2 - t * 1.4, col = s / cw;
        float g = max(vLine(row, 3.2 / ((uVCell + r) * px)), vLine(col, 1.0 / (cw * px)) * 0.8) * uVGrid * night * exp(-r / (uTail * 0.9));
        vec3 gc = vNeon(0.55 + r / (uTail * 3.0) + t * 0.05);
        o += vec4(gc * g * 0.85, g * 0.5);
      }
    }
    // the tube on the front: a white core in a coloured halo, its hue running along it
    float x = fd + uVTube * 0.5;
    float core = exp(-x * x / (uVTube * uVTube * 0.09));
    float halo = exp(-abs(x) / max(uVGlow, 1.0)) * 0.9 + exp(-abs(x) / max(uVGlow * 3.0, 1.0)) * 0.35;
    vec3 tc = vNeon(s * 0.0025 / uK + t * 0.12);
    float buzz = 0.92 + 0.08 * sin(t * 90.0);
    o.rgb = mix(o.rgb, o.rgb * 0.7, min(halo, 1.0) * 0.25 * k);
    o += vec4(tc * halo * buzz + mix(tc, vec3(1.0), 0.75) * core * 1.2, core * 0.9) * k;
  }
  // on the outline, where the front has been: a neon sign
  if (uBoxless < 0.5 && uRim > 0.0 && uVSign > 0.0 && inside > 0.0) {
    float reached = 1.0 - smoothstep(-uLead * 0.6, uLead * 0.4, fd);
    float kept = smoothstep(-uRimSoft, uRimSoft, fd + (uRadius - uClear) / fg);
    float kv = min(uRim * uVNorm, 1.0) * reached * kept * inside;
    if (kv > 0.001) {
      float W = uVTube * 0.45, inset = uVTube * 0.9 + 1.0, d = sd + inset;
      float u = (atan(c.y / uShape.w, c.x / uShape.z) / 6.28318 + 0.5);
      float seg = floor(u * 6.0), hv = vHash(vec2(seg, 3.0));
      float off = step(vHash(vec2(seg, floor(t * 9.0))), 0.07 * uVFlicker) * step(0.5, hv);
      float on = (1.0 - 0.8 * off) * (0.9 + 0.1 * sin(t * 70.0 + hv * 30.0));
      vec3 sc = vNeon(u * 2.0 + t * 0.06);
      float sCore = exp(-d * d / (W * W * 0.25)), sHalo = exp(-abs(d) / max(uVGlow * 0.45, 1.0)) * 0.7;
      o += vec4(sc * sHalo * on + mix(sc, vec3(1.0), 0.7) * sCore * on, sCore * 0.8 * on) * kv * min(uVSign, 1.5);
    }
  }
  return o;
}
`;
// The sparks, as glowing five-point stars that spin slowly as they fade, pink or cyan.
const VICE_DOTS = `#version 300 es
precision highp float; in float vA; in float vR; in float vPt; out vec4 o;
void main() {
  vec2 p = (gl_PointCoord - 0.5) * vPt;
  float r = length(p), a = atan(p.y, p.x) + vA * 1.5 + vR * 3.0, R = vR * 1.6;
  float edge = R * (0.42 + 0.58 * pow(abs(cos(2.5 * a)), 5.0));
  float cov = clamp(edge - r + 0.5, 0.0, 1.0);
  float glow = exp(-r / max(R * 0.45, 0.5)) * 0.6;
  vec3 col = fract(vR * 7.31) < 0.5 ? vec3(1.0, 0.25, 0.62) : vec3(0.25, 0.92, 1.0);
  vec3 c = mix(col, vec3(1.0), cov * 0.55) * cov + col * glow * (1.0 - cov);
  float al = max(cov, glow * 0.6) * vA;
  o = vec4(c * vA, al);
}`;

// Same behaviour as the wave (timing, lens, blur, sparks): only the look changes. Hot pink, violet, cyan and a
// sunset orange; a soft band so the tube reads, and bigger sparks so the stars read.
const PRESET = { palette: ['#FF2E97', '#B14CFF', '#22E5FF', '#FF9F45'], band: 0.25, rimStrength: 0.55, hairWidth: 0, particleSize: 5 };
// Its own keys, at the wave's reference scale (360×740 px): px unless said otherwise.
export const VICE = {
  tube: 6,          // thickness of the neon tube on the front
  glow: 14,         // reach of its halo
  grid: 1,          // the grid behind the front (0 = none)
  cell: 26,         // size of a grid cell, near the front
  sign: 1,          // the neon sign on the outline (0 = none)
  flicker: 1,       // how often a segment of the sign flickers (0 = never)
  scanlines: 1,     // scanlines behind the front (0 = none)
};
const clamp = (x, a, b) => Math.min(Math.max(x, a), b);

/** Pass as `effect` to distortionWave() or setWaveDefaults(). Takes every wave option, plus the VICE keys. */
export const vice = Object.freeze({
  name: 'vice',
  preset: Object.freeze({ ...PRESET }),
  tune(c, o) {
    const k = c.k, s = clamp(Math.sqrt(k), 0.55, 1.4);
    const v = (key) => (o[key] ?? VICE[key]);
    c.tube = Math.max(v('tube') * s, 2); c.glow = Math.max(v('glow') * s, 2);
    c.grid = clamp(v('grid'), 0, 2); c.cell = Math.max(v('cell') * s, 6);
    c.sign = Math.max(v('sign'), 0); c.flicker = clamp(v('flicker'), 0, 5); c.scanlines = clamp(v('scanlines'), 0, 2);
  },
  shader: Object.freeze({ key: 'vice', chunk: VICE_WAVE, dots: VICE_DOTS }),
  uniforms: (c) => ({ uVTube: c.tube, uVGlow: c.glow, uVGrid: c.grid, uVCell: c.cell, uVSign: c.sign, uVFlicker: c.flicker,
    uVScan: c.scanlines, uVNorm: 1 / Math.max(c.rimStrength, 0.05) }),
});
