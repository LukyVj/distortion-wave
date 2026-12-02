// distortion-wave/vice — the distortion wave, at sunset in 1980s Miami.
//
//   import { distortionWave } from 'distortion-wave';
//   import { vice } from 'distortion-wave/vice';
//
//   distortionWave(card, update, { effect: vice, source: button });   // the same wave: behind the front, a 1980s
//                                                                       // Miami sunset with palm trees; the outline
//                                                                       // lights up in pink and turquoise neon
// A separate entry: the core stays as light when you don't use it.
// Part of distortion-wave · MIT © Lucas Bonomi

// Hooks into the wave shader (renderer.js · FS_MAIN, compiled with #define FX). Behind the front, the element turns
// into a 1980s Miami sunset for a moment: a sky that runs from violet to pink to orange, a striped sun sitting on the
// horizon, palm trees in silhouette and the sun's reflection breaking up on the water. The scene fades out as the
// front moves on. The front itself is a warm, glowing edge. Where the front has been, the outline lights up in two
// neon tubes, pink outside and turquoise inside. The sparks are warm glowing dots (VICE_DOTS).
const VICE_WAVE = `
uniform float uVSun, uVPalms, uVScene, uVZone, uVNeon, uVGlow, uVNorm;
float vHash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
vec2 vRot(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x + s * p.y, -s * p.x + c * p.y); }
// a palm tree in silhouette: a curved trunk from the horizon up, and drooping fronds from its top. Returns coverage.
float vPalm(vec2 p, vec2 base, float h, float lean, float aa) {
  float t = clamp((base.y - p.y) / h, 0.0, 1.0);
  float cx = base.x + lean * h * t * t, w = h * (0.035 - 0.015 * t);
  float trunk = (p.y <= base.y && p.y >= base.y - h) ? clamp((w - abs(p.x - cx)) / aa + 0.5, 0.0, 1.0) : 0.0;
  vec2 top = vec2(base.x + lean * h, base.y - h);
  float fr = 0.0, L = h * 0.55;
  for (int i = 0; i < 7; i++) {
    float a = -0.2 + float(i) * 0.52 + lean * 0.4;                 // fan of fronds, from right round to left
    vec2 q = vRot(p - top, a);
    q.y -= 0.55 * q.x * q.x / L;                                   // droop: the frond bends down as it goes out
    float u = clamp(q.x / L, 0.0, 1.0), half = L * 0.1 * sin(3.14159 * pow(u, 0.7));
    float d = abs(q.y) - half;
    fr = max(fr, (q.x > 0.0 && q.x < L) ? clamp(-d / aa + 0.5, 0.0, 1.0) : 0.0);
  }
  return max(trunk, fr);
}
vec3 vSunset(vec2 c, vec2 S, float aa) {
  float H = S.y, W = S.x, y = (c.y + H * 0.5) / H, hz = 0.64;         // 0 at the top, 1 at the bottom
  vec3 sky = mix(vec3(0.20, 0.08, 0.38), vec3(0.93, 0.27, 0.58), smoothstep(0.0, hz * 0.75, y));
  sky = mix(sky, vec3(1.0, 0.62, 0.30), smoothstep(hz * 0.55, hz, y));
  float R = min(W, H) * 0.3 * uVSun, hy = (hz - 0.5) * H;
  vec2 sp = c - vec2(W * 0.12, hy);
  float sd = length(sp) - R;
  // the sun: yellow at the top to pink at the bottom, with horizontal gaps that widen towards the horizon
  float g = clamp((sp.y + R) / (2.0 * R), 0.0, 1.0);
  float band = fract((sp.y / R) * 3.5), gap = smoothstep(0.35, 1.0, g) * 0.55;
  float sun = clamp(-sd / aa + 0.5, 0.0, 1.0) * (sp.y < 0.0 || band > gap ? 1.0 : 0.0) * step(sp.y, 0.0);
  vec3 sc = mix(vec3(1.0, 0.93, 0.45), vec3(1.0, 0.32, 0.55), g);
  vec3 col = mix(sky, sc, sun) + vec3(1.0, 0.5, 0.4) * exp(-max(sd, 0.0) / (R * 0.6)) * 0.35 * step(c.y, hy);
  // the sea: dark teal, with the sun broken into streaks on the water
  if (c.y > hy) {
    float dy = (c.y - hy) / max(H * 0.5 - hy, 1.0);
    vec3 sea = mix(vec3(0.10, 0.30, 0.42), vec3(0.04, 0.12, 0.22), dy);
    float row = floor((c.y - hy) / (2.0 + dy * 6.0)), wob = sin(row * 1.7 + uTime * 3.0) * R * 0.15;
    float streak = step(abs(sp.x + wob) , R * (1.0 - dy * 0.6) * (0.4 + 0.6 * vHash(row))) * step(0.35, fract((c.y - hy) / (2.0 + dy * 6.0)));
    col = mix(sea, mix(vec3(1.0, 0.55, 0.45), vec3(1.0, 0.8, 0.5), 1.0 - dy), streak * (1.0 - dy * 0.7));
    col = mix(col, sky, exp(-(c.y - hy) / 1.5) * 0.6);
  }
  // palm trees on the horizon, in silhouette
  if (uVPalms > 0.0) {
    float pc = 0.0, n = floor(uVPalms + 0.5);
    for (int i = 0; i < 4; i++) {
      if (float(i) >= n) break;
      float fi = float(i), side = mod(fi, 2.0) < 1.0 ? -1.0 : 1.0;
      float x = side * W * (0.30 + 0.12 * floor(fi / 2.0)) + W * 0.04 * vHash(fi);
      float h = H * (0.42 + 0.12 * vHash(fi + 3.0));
      pc = max(pc, vPalm(c, vec2(x, hy + H * 0.04), h, -side * 0.18, aa));
    }
    col = mix(col, vec3(0.10, 0.04, 0.16), pc);
  }
  return col;
}
float fxFront(vec2 q, vec2 p) { return 0.0; }
vec4 fxOver(vec4 o, vec2 p, vec2 c, float sd, float fd, vec2 fq, float fg) {
  float px = uRes.x / uSize.x, aa = 1.0 / px;
  float inside = clamp(0.5 - sd * px, 0.0, 1.0);
  if (!uLaunched || uGlow < 0.001) return o;
  float k = min(uGlow * 1.5, 1.0) * inside;
  if (inside > 0.0) {
    // behind the front: the sunset, fading out as the front moves on
    float Z = uTail * 1.4 * uVZone, r = -fd;
    if (uVScene > 0.0 && r > 0.0 && r < Z) {
      float a = (1.0 - smoothstep(Z * 0.45, Z, r)) * smoothstep(0.0, 4.0, r) * min(uVScene, 1.0) * k;
      vec3 sc = vSunset(c, uShape.zw, aa);
      float oa = max(o.a, inside);
      o = mix(o, vec4(sc * oa, oa), a);
    }
    // the front: a warm glowing edge, orange to pink along it
    float x = fd + 2.0, s = uRing ? atan(fq.y, fq.x) * uRadius : fq.x;
    vec3 fc = mix(vec3(1.0, 0.62, 0.25), vec3(1.0, 0.25, 0.6), 0.5 + 0.5 * sin(s * 0.012 / uK + uTime * 0.8));
    float core = exp(-x * x / 6.0), halo = exp(-abs(x) / max(uVGlow, 1.0));
    o += vec4(fc * halo * 0.8 + mix(fc, vec3(1.0, 0.95, 0.85), 0.6) * core, core * 0.8) * k;
  }
  // on the outline, where the front has been: two neon tubes, pink outside and turquoise inside
  if (uBoxless < 0.5 && uRim > 0.0 && uVNeon > 0.0 && inside > 0.0) {
    float reached = 1.0 - smoothstep(-uLead * 0.6, uLead * 0.4, fd);
    float kept = smoothstep(-uRimSoft, uRimSoft, fd + (uRadius - uClear) / fg);
    float kv = min(uRim * uVNorm, 1.0) * reached * kept * inside * min(uVNeon, 1.5);
    if (kv > 0.001) {
      float buzz = 0.93 + 0.07 * sin(uTime * 80.0);
      float d1 = sd + 4.0, d2 = sd + 9.0;
      float c1 = exp(-d1 * d1 / 1.4), c2 = exp(-d2 * d2 / 1.4);
      float h1 = exp(-abs(d1) / 5.0) * 0.6, h2 = exp(-abs(d2) / 5.0) * 0.6;
      vec3 pink = vec3(1.0, 0.24, 0.65), teal = vec3(0.18, 0.9, 0.8);
      o += vec4(pink * h1 + mix(pink, vec3(1.0), 0.6) * c1 + teal * h2 + mix(teal, vec3(1.0), 0.6) * c2, (c1 + c2) * 0.8) * kv * buzz;
    }
  }
  return o;
}
`;
// The sparks, as warm glowing dots: pink, orange or turquoise, with a bright core.
const VICE_DOTS = `#version 300 es
precision highp float; in float vA; in float vR; in float vPt; out vec4 o;
void main() {
  float r = length(gl_PointCoord - 0.5) * vPt, R = vR * 1.2;
  float cov = clamp(R * 0.55 - r + 0.5, 0.0, 1.0), glow = exp(-r / max(R * 0.5, 0.5)) * 0.7;
  float h = fract(vR * 7.31);
  vec3 col = h < 0.4 ? vec3(1.0, 0.3, 0.65) : h < 0.75 ? vec3(1.0, 0.65, 0.3) : vec3(0.25, 0.92, 0.82);
  vec3 c = mix(col, vec3(1.0, 0.97, 0.9), cov * 0.6) * cov + col * glow * (1.0 - cov);
  o = vec4(c * vA, max(cov, glow * 0.6) * vA);
}`;

// Same behaviour as the wave (timing, lens, blur, sparks): only the look changes. Hot pink, turquoise, sunset orange
// and violet; a soft band so the sunset reads, and bigger sparks.
const PRESET = { palette: ['#FF3EA5', '#2DE2C8', '#FF9A3C', '#7A3CFF'], band: 0.25, rimStrength: 0.55, hairWidth: 0, particleSize: 4 };
// Its own keys, at the wave's reference scale (360×740 px): px unless said otherwise.
export const VICE = {
  scene: 1,         // the sunset behind the front (0 = none, 1 = opaque)
  zone: 1,          // how far behind the front it lasts (× the wave's tail)
  sun: 1,           // size of the sun
  palms: 3,         // palm trees on the horizon (0 to 4)
  neon: 1,          // the pink and turquoise neon on the outline (0 = none)
  glow: 10,         // reach of the front's glow
};
const clamp = (x, a, b) => Math.min(Math.max(x, a), b);

/** Pass as `effect` to distortionWave() or setWaveDefaults(). Takes every wave option, plus the VICE keys. */
export const vice = Object.freeze({
  name: 'vice',
  preset: Object.freeze({ ...PRESET }),
  tune(c, o) {
    const k = c.k, s = clamp(Math.sqrt(k), 0.55, 1.4);
    const v = (key) => (o[key] ?? VICE[key]);
    c.scene = clamp(v('scene'), 0, 1); c.zone = clamp(v('zone'), 0.2, 3); c.sun = clamp(v('sun'), 0.2, 2);
    c.palms = clamp(Math.round(v('palms')), 0, 4); c.neon = Math.max(v('neon'), 0); c.glow = Math.max(v('glow') * s, 1);
  },
  shader: Object.freeze({ key: 'vice', chunk: VICE_WAVE, dots: VICE_DOTS }),
  uniforms: (c) => ({ uVSun: c.sun, uVPalms: c.palms, uVScene: c.scene, uVZone: c.zone, uVNeon: c.neon, uVGlow: c.glow,
    uVNorm: 1 / Math.max(c.rimStrength, 0.05) }),
});
