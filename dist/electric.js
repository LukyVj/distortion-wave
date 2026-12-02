/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/shaders.js
var COMMON = `
const float cW=1.5707963; float c1(vec2 c){return fract(52.9829189*fract(dot(c,vec2(0.06711056,0.00583715))));} float dL(float ac){return fract(sin(ac*127.1)*43758.5453);} float t(vec2 c,vec2 Z,vec4 s){ s.xy=(c.x>0.0)?s.xy:s.zw;s.x=(c.y>0.0)?s.x:s.y; vec2 W=abs(c)- Z + s.x;return min(max(W.x,W.y),0.0)+ length(max(W,0.0))- s.x; } float cP(vec2 Z,vec4 s){ return 4.0*(Z.x + Z.y)- 2.0*(s.x + s.y + s.z + s.w)+ cW*(s.x + s.y + s.z + s.w); } float eC(vec2 c,vec2 Z,vec4 s){ float bm=2.0*Z.x - s.w - s.y,c3=2.0*Z.y - s.y - s.x,cm=2.0*Z.x - s.x - s.z,aH=2.0*Z.y - s.z - s.w; float eD=bm,eE=eD + cW*s.y,fY=eE + c3,fZ=fY + cW*s.x,f0=fZ + cm,f1=f0 + cW*s.z,gs=f1 + aH; if(c.x>Z.x - s.y&&c.y<-Z.y + s.y)return eD +(clamp(atan(c.y + Z.y - s.y,c.x - Z.x + s.y),-cW,0.0)+ cW)*s.y; if(c.x>Z.x - s.x&&c.y>Z.y - s.x)return fY + clamp(atan(c.y - Z.y + s.x,c.x - Z.x + s.x),0.0,cW)*s.x; if(c.x<-Z.x + s.z&&c.y>Z.y - s.z)return f0 +(clamp(atan(c.y - Z.y + s.z,c.x + Z.x - s.z),cW,2.0*cW)- cW)*s.z; if(c.x<-Z.x + s.w&&c.y<-Z.y + s.w){ float T=atan(c.y + Z.y - s.w,c.x + Z.x - s.w);if(T>0.0)T -=4.0*cW; return gs +(clamp(T,-2.0*cW,-cW)+ 2.0*cW)*s.w; } float gh=Z.x - abs(c.x),gi=Z.y - abs(c.y); if(gi<gh)return c.y<0.0?clamp(c.x + Z.x - s.w,0.0,bm):fZ + clamp(Z.x - s.x - c.x,0.0,cm); return c.x>0.0?eE + clamp(c.y + Z.y - s.y,0.0,c3):f1 + clamp(Z.y - s.z - c.y,0.0,aH); } float ao(vec3 c){c=fract(c*0.3183099 + vec3(0.1,0.2,0.3));c*=17.0;return fract(c.x*c.y*c.z*(c.x + c.y + c.z));} float dO(vec3 ac){ vec3 J=floor(ac),q=fract(ac);q=q*q*(3.0 - 2.0*q); return mix(mix(mix(ao(J),ao(J + vec3(1,0,0)),q.x),mix(ao(J + vec3(0,1,0)),ao(J + vec3(1,1,0)),q.x),q.y), mix(mix(ao(J + vec3(0,0,1)),ao(J + vec3(1,0,1)),q.x),mix(ao(J + vec3(0,1,1)),ao(J + vec3(1,1,1)),q.x),q.y),q.z); } float dJ(vec3 c){float A=0.0,T=0.5;for(int J=0;J<5;J++){A +=T*dO(c);c=c*2.03 + vec3(13.1,7.7,3.3);T*=0.5;}return A/0.96875;} uniform vec3 a0[8];uniform int aq; vec3 i(float a7){ float ac=fract(a7)*float(aq);int J=min(int(floor(ac)),aq - 1);int aC=(J + 1)%aq; return mix(a0[J],a0[aC],smoothstep(0.0,1.0,fract(ac))); } vec3 d(vec3 B){ float aA=B.x + 0.3963377774*B.y + 0.2158037573*B.z,be=B.x - 0.1055613458*B.y - 0.0638541728*B.z,A=B.x - 0.0894841775*B.y - 1.2914855480*B.z; aA=aA*aA*aA;be=be*be*be;A=A*A*A; vec3 bE=clamp(vec3(4.0767416621*aA - 3.3077115913*be + 0.2309699292*A,-1.2684380046*aA + 2.6097574011*be - 0.3413193965*A,-0.0041960863*aA - 0.7034186147*be + 1.7076147010*A),0.0,1.0); return mix(12.92*bE,1.055*pow(bE,vec3(1.0/2.4))- 0.055,step(vec3(0.0031308),bE)); } uniform float ec,a9,bH,d9,bI,b0; vec4 eq(float z,float A,float fB,float ap,float aa,float c0){ if(aa<=0.001||abs(z - b0)>a9*6.0 + bH*3.0)return vec4(0.0); float f6=6.2831853*A/fB,bd=fB/(6.2831853*d9); vec3 W=vec3(cos(f6)*bd,sin(f6)*bd,ap*bI); float eA=dJ(W)- 0.5,ft=dJ(W*1.9 + vec3(4.1,1.7,ap*bI*0.7))- 0.5; float e6=z - b0,b5=e6 + eA*2.4*bH,cI=e6 + ft*2.0*bH; float aU=max(ec,0.6); float bg=exp(-(b5*b5)/(aU*aU))+ 0.55*exp(-(cI*cI)/(aU*aU*0.5)); float aG=0.6*exp(-(b5*b5)/(a9*a9))+ 0.28*exp(-abs(e6)/(a9*2.2)); vec3 ad=i(A/fB + eA*0.4 + ap*0.03);ad.yz*=1.15; vec3 bf=d(ad); vec3 fh=mix(bf,vec3(1.0),0.72 + 0.28*c0); float dl=clamp(aG*aa,0.0,1.0),dF=clamp(bg*aa*(1.0 + c0),0.0,1.0); vec4 k=vec4(bf*dl,dl); return vec4(fh*dF,dF)+ k*(1.0 - dF); }
`;
var FS_BORDER = `#version 300 es
precision highp float;precision highp int; uniform vec2 eS; uniform float bJ,a,d3; uniform vec4 g,L; out vec4 aj;
${COMMON}
void main(){ vec2 c=vec2(gl_FragCoord.x,eS.y*bJ - gl_FragCoord.y)/bJ; vec2 a5=g.zw*0.5,B=c -(g.xy + a5); float z=t(B,a5,L); float fB=cP(a5,L),A=eC(B,a5,L); vec4 dI=eq(z,A,fB,a,d3,0.0); aj=vec4(dI.rgb +(c1(gl_FragCoord.xy)- 0.5)/255.0*dI.a,dI.a); }`;
var ELECTRIC_WAVE = `
uniform float c8,bi,aM,du,w,ah,dY,c9,cs; float am(vec3 c){c=fract(c*0.3183099 + vec3(0.1,0.2,0.3));c*=17.0;return fract(c.x*c.y*c.z*(c.x + c.y + c.z));} float cn(vec3 ac){ vec3 J=floor(ac),q=fract(ac);q=q*q*(3.0 - 2.0*q); return mix(mix(mix(am(J),am(J + vec3(1,0,0)),q.x),mix(am(J + vec3(0,1,0)),am(J + vec3(1,1,0)),q.x),q.y), mix(mix(am(J + vec3(0,0,1)),am(J + vec3(1,0,1)),q.x),mix(am(J + vec3(0,1,1)),am(J + vec3(1,1,1)),q.x),q.y),q.z); } float b7(vec3 c,int fS){ float A=0.0,T=0.5,aT=0.0; for(int J=0;J<5;J++){if(J>=fS)break;A +=T*cn(c);aT +=T;c=c*2.03 + vec3(13.1,7.7,3.3);T*=0.5;} return A/aT; } float u(vec2 W,vec2 c){ if(!e)return 0.0; return(b7(vec3(W/bi,a*aM),3)- 0.5)*2.0*c8; } vec3 aP(float a7,float c0){vec3 ad=i(a7);ad.yz*=1.15;return mix(d(ad),vec3(1.0),c0);} vec4 br(vec3 bS,float T,vec4 k){T=clamp(T,0.0,1.0);return vec4(bS*T,T)+ k*(1.0 - T);} vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX){ float b=clamp(0.5 - z*(S.x/x.x),0.0,1.0); if(b<=0.0)return k; float cZ=0.7 + 0.3*cn(vec3(a*19.0,3.7,0.0)); float aU=max(du,0.5); if(e&&j>0.001&&abs(f)<ah*3.0 + w*3.0 + c8){ vec3 ac=vec3(N/(bi*0.55),a*aM*1.6); float eA=b7(ac,4)- 0.5,ft=b7(ac*1.7 + vec3(7.3,2.1,0.0),4)- 0.5; float b5=f + eA*2.0*ah,cI=f + 0.7*ah + ft*1.8*ah; float bg=exp(-b5*b5/(aU*aU))+ 0.6*exp(-cI*cI/(aU*aU*0.5)); float aG=0.55*exp(-b5*b5/(w*w))+ 0.22*exp(-abs(f)/(w*2.2)); float aa=dY*j*cZ*b; float a7=0.55 +(O?atan(N.y,N.x)/ay:N.x*0.004/U)+ a*0.1; k=br(aP(a7,0.0),aG*aa,k); k=br(aP(a7,0.8),bg*aa,k); } if(c9>0.0&&K<0.5&&Y>0.0&&z>-(w*2.5 + ah*2.0 + aU*3.0)){ float v=1.0 - smoothstep(-p*0.6,p*0.4,f); float ai=smoothstep(-n,n,f +(G - at)/aX); float aa=c9*min(Y*cs,1.0)*v*ai*cZ*b; if(aa>0.001){ float aT=b7(vec3(B/bi,a*aM),4)- 0.5; float et=z + aU*2.0 + aT*2.0*ah*0.7; float a7=atan(B.y/g.w,B.x/g.z)/ay + a*0.2; k=br(aP(a7,0.0),(0.5*exp(-et*et/(w*w*0.6))+ 0.2*exp(-abs(z)/(w*2.0)))*aa,k); k=br(aP(a7,0.75),exp(-et*et/(aU*aU*0.8))*aa,k); } } return k; }
`;

// src/core.js
var TAU = Math.PI * 2;
function cubicBezier(x1, y1, x2, y2) {
  const b = (t, p1, p2) => {
    const u = 1 - t;
    return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t;
  };
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1;
    for (let i = 0; i < 22; i++) {
      const m = (lo + hi) / 2;
      if (b(m, x1, x2) < x) lo = m;
      else hi = m;
    }
    return b((lo + hi) / 2, y1, y2);
  };
}
var easeLaunch = cubicBezier(0.2, 1, 0.3, 1);
var easeClear = cubicBezier(0.45, 0, 0.55, 1);
function hexToOklab(hex) {
  const n = parseInt(hex.replace("#", ""), 16);
  const [r, g, b] = [n >> 16 & 255, n >> 8 & 255, n & 255].map((v) => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
var PALETTES = {
  aurora: ["#FF4FD8", "#A35BFF", "#5B7CFF", "#38D9FF", "#FFD36B", "#FF7A5C"],
  ocean: ["#3A7BFF", "#2EE6D6", "#7C5CFF", "#1FB6FF", "#B8F2FF"],
  mint: ["#2BD67B", "#B6FF5C", "#1FC8A9", "#E8FFB0", "#3CE0C0"],
  ember: ["#FF5A3C", "#FFB23C", "#FF3C8E", "#FFE07A", "#FF7F50"],
  electric: ["#8FF7FF", "#3FA9FF", "#6B7CFF", "#C6FBFF"],
  pixel: ["#FF6B2C", "#FFA15E", "#FFE2C9", "#FF4F2E"]
};
var BASE = {
  type: "vertical",
  speed: 1,
  anticipation: 0.45,
  travel: 2.2,
  linger: -0.3,
  rimFade: 2.8,
  hairDelay: 0.45,
  hairFade: 2.8,
  pull: 22,
  inhale: 50,
  gatherGlow: 0.35,
  gatherDots: 1,
  amplitude: 32,
  lensWidth: 140,
  aberration: 0.75,
  swell: 20,
  blur: 18,
  blurNear: 6,
  blurAhead: 90,
  blurBehind: 230,
  lead: 120,
  tail: 280,
  band: 0.9,
  rimWidth: 14,
  rimSoftness: 320,
  rimStrength: 0.85,
  uneven: 1,
  hairWidth: 1.5,
  lean: 0.9,
  margin: 60,
  seam: 48,
  particles: 64,
  particleSize: 1.8,
  particleLife: 2.1,
  reach: 140,
  spread: 1,
  palette: "aurora"
};
var PRESETS = {
  vertical: BASE,
  horizontal: { ...BASE, type: "horizontal" },
  center: {
    ...BASE,
    type: "center",
    anticipation: 0.25,
    travel: 3.2,
    linger: -0.2,
    rimFade: 2.4,
    hairDelay: 0.9,
    pull: 14,
    inhale: 32,
    gatherGlow: 0.2,
    gatherDots: 0,
    amplitude: 20,
    lensWidth: 90,
    aberration: 0.35,
    swell: 13,
    blur: 11,
    blurAhead: 54,
    blurBehind: 140,
    lead: 80,
    tail: 180,
    band: 0.75,
    rimStrength: 0.7,
    rimSoftness: 200,
    particles: 90,
    particleLife: 3,
    reach: 90,
    spread: 0.65
  }
};

// src/gl.js
var VS_FULL = `#version 300 es
out vec2 cE; void main(){vec2 c=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));cE=c;gl_Position=vec4(c*2.0 - 1.0,0.0,1.0);}`;
function program(gl, vs, fs) {
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "compile");
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
  const locs = /* @__PURE__ */ new Map();
  return { p, u: (n) => {
    if (!locs.has(n)) locs.set(n, gl.getUniformLocation(p, n));
    return locs.get(n);
  } };
}

// src/ambient.js
var BORDER = {
  thickness: 1.6,
  glow: 14,
  chaos: 5,
  scale: 34,
  crackle: 1,
  offset: 0,
  intensity: 1,
  palette: "electric",
  trigger: "always",
  fadeIn: 220,
  fadeOut: 380
};
var items = /* @__PURE__ */ new Set();
var stage = null;
var raf = 0;
var lastNow = 0;
function makeStage() {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("data-dw-ignore", "");
  canvas.setAttribute("data-dw-ambient", "");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2147482000;contain:strict;";
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return { ok: false };
  let prog;
  try {
    prog = program(gl, VS_FULL, FS_BORDER);
  } catch (e) {
    console.warn("[distortion-wave]", e);
    return { ok: false };
  }
  const s = { ok: true, canvas, gl, prog, vao: gl.createVertexArray(), pal: new Float32Array(24), lost: false };
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    s.lost = true;
  });
  return s;
}
function radiiOf(cs, w, h) {
  const one = (v, side) => {
    const t = String(v).trim().split(/\s+/)[0];
    const n = parseFloat(t) || 0;
    return t.endsWith("%") ? n / 100 * side : n;
  };
  const r = { tl: one(cs.borderTopLeftRadius, w), tr: one(cs.borderTopRightRadius, w), br: one(cs.borderBottomRightRadius, w), bl: one(cs.borderBottomLeftRadius, w) };
  const fit = (side, a, b) => a + b > 0 ? side / (a + b) : Infinity;
  const f = Math.min(1, fit(w, r.tl, r.tr), fit(w, r.bl, r.br), fit(h, r.tl, r.bl), fit(h, r.tr, r.br));
  return { tl: r.tl * f, tr: r.tr * f, br: r.br * f, bl: r.bl * f };
}
function frame(now) {
  raf = 0;
  const dt = lastNow ? Math.min(now - lastNow, 100) : 16;
  lastNow = now;
  const s = stage;
  if (!s || !s.ok || s.lost) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2), vw = innerWidth, vh = innerHeight;
  const W = Math.round(vw * dpr), H = Math.round(vh * dpr);
  if (s.canvas.width !== W || s.canvas.height !== H) {
    s.canvas.width = W;
    s.canvas.height = H;
  }
  const gl = s.gl, u = s.prog.u;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.disable(gl.SCISSOR_TEST);
  gl.viewport(0, 0, W, H);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.SCISSOR_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(s.prog.p);
  gl.bindVertexArray(s.vao);
  gl.uniform2f(u("eS"), vw, vh);
  gl.uniform1f(u("bJ"), dpr);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let alive = false;
  for (const it of items) {
    const o = it.o, goal = it.on ? 1 : 0, rate = dt / (goal > it.level ? o.fadeIn : o.fadeOut);
    it.level = goal > it.level ? Math.min(goal, it.level + rate) : Math.max(goal, it.level - rate);
    if (it.level > 0 || goal > 0) alive = true;
    if (it.level <= 1e-3 || !it.el.isConnected) {
      if (it.dead) items.delete(it);
      continue;
    }
    if (!still) it.time += dt / 1e3;
    const b = it.el.getBoundingClientRect();
    if (b.width < 1 || b.height < 1) continue;
    if (it.dirty || Math.abs(b.width - it.w) > 0.5 || Math.abs(b.height - it.h) > 0.5) {
      it.w = b.width;
      it.h = b.height;
      it.dirty = false;
      it.radii = radiiOf(getComputedStyle(it.el), b.width, b.height);
    }
    const m = o.glow * 6 + o.chaos * 3 + Math.abs(o.offset) + 2;
    const x0 = Math.max(0, Math.floor((b.left - m) * dpr)), y0 = Math.max(0, Math.floor((vh - b.bottom - m) * dpr));
    const x1 = Math.min(W, Math.ceil((b.right + m) * dpr)), y1 = Math.min(H, Math.ceil((vh - b.top + m) * dpr));
    if (x1 <= x0 || y1 <= y0) continue;
    gl.viewport(0, 0, W, H);
    gl.scissor(x0, y0, x1 - x0, y1 - y0);
    gl.uniform4f(u("g"), b.left, b.top, b.width, b.height);
    gl.uniform4f(u("L"), it.radii.br, it.radii.tr, it.radii.bl, it.radii.tl);
    gl.uniform1f(u("a"), it.time);
    gl.uniform1f(u("d3"), it.level * o.intensity);
    const f = { ec: o.thickness, a9: o.glow, bH: o.chaos, d9: o.scale, bI: o.crackle, b0: o.offset };
    for (const k in f) gl.uniform1f(u(k), f[k]);
    gl.uniform3fv(u("a0[0]"), it.pal);
    gl.uniform1i(u("aq"), it.palN);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.disable(gl.SCISSOR_TEST);
  gl.disable(gl.BLEND);
  if (alive) raf = requestAnimationFrame(frame);
  else {
    s.canvas.remove();
    lastNow = 0;
  }
}
function wake() {
  if (!stage) stage = makeStage();
  if (!stage.ok) return false;
  if (!stage.canvas.isConnected) document.body.appendChild(stage.canvas);
  if (!raf) raf = requestAnimationFrame(frame);
  return true;
}
function setPalette(it) {
  const p = it.o.color ? [it.o.color] : Array.isArray(it.o.palette) ? it.o.palette : PALETTES[it.o.palette] || PALETTES.electric;
  it.pal = new Float32Array(24);
  p.slice(0, 8).forEach((h, i) => it.pal.set(hexToOklab(h), i * 3));
  it.palN = Math.min(p.length, 8);
}
function electricBorder(el, options = {}) {
  const it = { el, o: { ...BORDER, ...options }, level: 0, on: false, time: Math.random() * 20, w: 0, h: 0, dirty: true, dead: false };
  if (it.o.zIndex != null && stage?.canvas) stage.canvas.style.zIndex = String(it.o.zIndex);
  setPalette(it);
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => {
    it.dirty = true;
  }) : null;
  ro?.observe(el);
  const triggers = String(it.o.trigger);
  const listeners = [];
  const on = (type, fn) => {
    el.addEventListener(type, fn);
    listeners.push([type, fn]);
  };
  let hover = false, focus = false;
  const sync = () => {
    it.on = triggers.includes("always") || triggers.includes("hover") && hover || triggers.includes("focus") && focus;
    if (it.on) wake();
  };
  if (triggers.includes("hover")) {
    on("pointerenter", () => {
      hover = true;
      sync();
    });
    on("pointerleave", () => {
      hover = false;
      sync();
    });
  }
  if (triggers.includes("focus")) {
    on("focusin", () => {
      focus = true;
      sync();
    });
    on("focusout", () => {
      focus = el.matches(":focus-within");
      sync();
    });
  }
  items.add(it);
  sync();
  const ctl = {
    get active() {
      return it.on;
    },
    start() {
      it.on = true;
      wake();
      return ctl;
    },
    stop() {
      it.on = false;
      return ctl;
    },
    set(options2) {
      Object.assign(it.o, options2);
      if ("color" in options2 || "palette" in options2) setPalette(it);
      wake();
      return ctl;
    },
    destroy() {
      it.on = false;
      it.dead = true;
      ro?.disconnect();
      for (const [t, f] of listeners) el.removeEventListener(t, f);
      if (it.level <= 1e-3) items.delete(it);
    }
  };
  return ctl;
}

// src/effects/electric.js
var PRESET = { palette: "electric", band: 0.6, rimStrength: 0.45, hairWidth: 0 };
var ELECTRIC = {
  jag: 8,
  // how jagged the front is
  scale: 46,
  // one noise cell along the front (smaller = more jagged)
  crackle: 1.8,
  // speed of the crackle
  chaos: 6,
  // how far the bolts stray from the front
  boltWidth: 1.5,
  // bright core of a bolt
  boltGlow: 14,
  // glow around it
  bolts: 1.2,
  // strength of the bolts on the front (0 = none)
  rimBolts: 1.3
  // strength of the arcs on the outline (0 = none)
};
var clamp = (x, a, b) => Math.min(Math.max(x, a), b);
var electric = Object.freeze({
  name: "electric",
  preset: Object.freeze({ ...PRESET }),
  tune(c, o) {
    const k = c.k, i = Math.max(0, o.intensity ?? 1);
    const v = (key) => o[key] ?? ELECTRIC[key];
    c.jag = v("jag") * k * i;
    c.chaos = v("chaos") * k * i;
    c.scale = Math.max(v("scale") * k, 10);
    c.crackle = v("crackle");
    c.boltWidth = Math.max(v("boltWidth") * clamp(k, 0.6, 1.3), 0.6);
    c.boltGlow = Math.max(v("boltGlow") * k, 3);
    c.bolts = v("bolts");
    c.rimBolts = v("rimBolts");
  },
  shader: Object.freeze({ key: "electric", chunk: ELECTRIC_WAVE }),
  uniforms: (c) => ({
    c8: c.jag,
    bi: c.scale,
    aM: c.crackle,
    du: c.boltWidth,
    w: c.boltGlow,
    ah: c.chaos,
    dY: c.bolts,
    c9: c.rimBolts,
    cs: 1 / Math.max(c.rimStrength, 0.05)
  })
});
export {
  BORDER,
  ELECTRIC,
  electric,
  electricBorder
};
