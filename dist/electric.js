/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/shaders.js
var COMMON = `
const float cY=1.5707963; float c3(vec2 c){return fract(52.9829189*fract(dot(c,vec2(0.06711056,0.00583715))));} float dQ(float ad){return fract(sin(ad*127.1)*43758.5453);} float s(vec2 c,vec2 aa,vec4 t){ t.xy=(c.x>0.0)?t.xy:t.zw;t.x=(c.y>0.0)?t.x:t.y; vec2 Q=abs(c)- aa + t.x;return min(max(Q.x,Q.y),0.0)+ length(max(Q,0.0))- t.x; } float cR(vec2 aa,vec4 t){ return 4.0*(aa.x + aa.y)- 2.0*(t.x + t.y + t.z + t.w)+ cY*(t.x + t.y + t.z + t.w); } float eE(vec2 c,vec2 aa,vec4 t){ float aV=2.0*aa.x - t.w - t.y,c5=2.0*aa.y - t.y - t.x,cp=2.0*aa.x - t.x - t.z,bf=2.0*aa.y - t.z - t.w; float eF=aV,eG=eF + cY*t.y,f6=eG + c5,f7=f6 + cY*t.x,f8=f7 + cp,f9=f8 + cY*t.z,gB=f9 + bf; if(c.x>aa.x - t.y&&c.y<-aa.y + t.y)return eF +(clamp(atan(c.y + aa.y - t.y,c.x - aa.x + t.y),-cY,0.0)+ cY)*t.y; if(c.x>aa.x - t.x&&c.y>aa.y - t.x)return f6 + clamp(atan(c.y - aa.y + t.x,c.x - aa.x + t.x),0.0,cY)*t.x; if(c.x<-aa.x + t.z&&c.y>aa.y - t.z)return f8 +(clamp(atan(c.y - aa.y + t.z,c.x + aa.x - t.z),cY,2.0*cY)- cY)*t.z; if(c.x<-aa.x + t.w&&c.y<-aa.y + t.w){ float O=atan(c.y + aa.y - t.w,c.x + aa.x - t.w);if(O>0.0)O -=4.0*cY; return gB +(clamp(O,-2.0*cY,-cY)+ 2.0*cY)*t.w; } float gs=aa.x - abs(c.x),cq=aa.y - abs(c.y); if(cq<gs)return c.y<0.0?clamp(c.x + aa.x - t.w,0.0,aV):f7 + clamp(aa.x - t.x - c.x,0.0,cp); return c.x>0.0?eG + clamp(c.y + aa.y - t.y,0.0,c5):f9 + clamp(aa.y - t.z - c.y,0.0,bf); } float an(vec3 c){c=fract(c*0.3183099 + vec3(0.1,0.2,0.3));c*=17.0;return fract(c.x*c.y*c.z*(c.x + c.y + c.z));} float dU(vec3 ad){ vec3 D=floor(ad),q=fract(ad);q=q*q*(3.0 - 2.0*q); return mix(mix(mix(an(D),an(D + vec3(1,0,0)),q.x),mix(an(D + vec3(0,1,0)),an(D + vec3(1,1,0)),q.x),q.y), mix(mix(an(D + vec3(0,0,1)),an(D + vec3(1,0,1)),q.x),mix(an(D + vec3(0,1,1)),an(D + vec3(1,1,1)),q.x),q.y),q.z); } float dN(vec3 c){float C=0.0,O=0.5;for(int D=0;D<5;D++){C +=O*dU(c);c=c*2.03 + vec3(13.1,7.7,3.3);O*=0.5;}return C/0.96875;} uniform vec3 a1[8];uniform int ao; vec3 m(float bk){ float ad=fract(bk)*float(ao);int D=min(int(floor(ad)),ao - 1);int aD=(D + 1)%ao; return mix(a1[D],a1[aD],smoothstep(0.0,1.0,fract(ad))); } vec3 d(vec3 v){ float az=v.x + 0.3963377774*v.y + 0.2158037573*v.z,bc=v.x - 0.1055613458*v.y - 0.0638541728*v.z,C=v.x - 0.0894841775*v.y - 1.2914855480*v.z; az=az*az*az;bc=bc*bc*bc;C=C*C*C; vec3 bE=clamp(vec3(4.0767416621*az - 3.3077115913*bc + 0.2309699292*C,-1.2684380046*az + 2.6097574011*bc - 0.3413193965*C,-0.0041960863*az - 0.7034186147*bc + 1.7076147010*C),0.0,1.0); return mix(12.92*bE,1.055*pow(bE,vec3(1.0/2.4))- 0.055,step(vec3(0.0031308),bE)); } uniform float eh,a9,bJ,ee,bK,b4; vec4 es(float w,float C,float fJ,float aw,float ac,float c2){ if(ac<=0.001||abs(w - b4)>a9*6.0 + bJ*3.0)return vec4(0.0); float ge=6.2831853*C/fJ,aG=fJ/(6.2831853*ee); vec3 Q=vec3(cos(ge)*aG,sin(ge)*aG,aw*bK); float eC=dN(Q)- 0.5,fx=dN(Q*1.9 + vec3(4.1,1.7,aw*bK*0.7))- 0.5; float fa=w - b4,be=fa + eC*2.4*bJ,bx=fa + fx*2.0*bJ; float aW=max(eh,0.6); float bd=exp(-(be*be)/(aW*aW))+ 0.55*exp(-(bx*bx)/(aW*aW*0.5)); float aJ=0.6*exp(-(be*be)/(a9*a9))+ 0.28*exp(-abs(fa)/(a9*2.2)); vec3 at=m(C/fJ + eC*0.4 + aw*0.03);at.yz*=1.15; vec3 X=d(at); vec3 fl=mix(X,vec3(1.0),0.72 + 0.28*c2); float dl=clamp(aJ*ac,0.0,1.0),dJ=clamp(bd*ac*(1.0 + c2),0.0,1.0); vec4 j=vec4(X*dl,dl); return vec4(fl*dJ,dJ)+ j*(1.0 - dJ); }
`;
var FS_BORDER = `#version 300 es
precision highp float;precision highp int; uniform vec2 eV; uniform float bL,a,d8; uniform vec4 h,L; out vec4 aj;
${COMMON}
void main(){ vec2 c=vec2(gl_FragCoord.x,eV.y*bL - gl_FragCoord.y)/bL; vec2 a6=h.zw*0.5,v=c -(h.xy + a6); float w=s(v,a6,L); float fJ=cR(a6,L),C=eE(v,a6,L); vec4 dM=es(w,C,fJ,a,d8,0.0); aj=vec4(dM.rgb +(c3(gl_FragCoord.xy)- 0.5)/255.0*dM.a,dM.a); }`;
var ELECTRIC_WAVE = `
uniform float c9,bh,aO,dv,z,ah,d3,da,cv; float al(vec3 c){c=fract(c*0.3183099 + vec3(0.1,0.2,0.3));c*=17.0;return fract(c.x*c.y*c.z*(c.x + c.y + c.z));} float cr(vec3 ad){ vec3 D=floor(ad),q=fract(ad);q=q*q*(3.0 - 2.0*q); return mix(mix(mix(al(D),al(D + vec3(1,0,0)),q.x),mix(al(D + vec3(0,1,0)),al(D + vec3(1,1,0)),q.x),q.y), mix(mix(al(D + vec3(0,0,1)),al(D + vec3(1,0,1)),q.x),mix(al(D + vec3(0,1,1)),al(D + vec3(1,1,1)),q.x),q.y),q.z); } float cc(vec3 c,int f1){ float C=0.0,O=0.5,aE=0.0; for(int D=0;D<5;D++){if(D>=f1)break;C +=O*cr(c);aE +=O;c=c*2.03 + vec3(13.1,7.7,3.3);O*=0.5;} return C/aE; } float x(vec2 Q,vec2 c){ if(!e)return 0.0; return(cc(vec3(Q/bh,a*aO),3)- 0.5)*2.0*c9; } vec3 aS(float bk,float c2){vec3 at=m(bk);at.yz*=1.15;return mix(d(at),vec3(1.0),c2);} vec4 bp(vec3 bV,float O,vec4 j){O=clamp(O,0.0,1.0);return vec4(bV*O,O)+ j*(1.0 - O);} vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY){ float b=clamp(0.5 - w*(U.x/A.x),0.0,1.0); if(b<=0.0)return j; float c1=0.7 + 0.3*cr(vec3(a*19.0,3.7,0.0)); float aW=max(dv,0.5); if(e&&i>0.001&&abs(f)<ah*3.0 + z*3.0 + c9){ vec3 ad=vec3(P/(bh*0.55),a*aO*1.6); float eC=cc(ad,4)- 0.5,fx=cc(ad*1.7 + vec3(7.3,2.1,0.0),4)- 0.5; float be=f + eC*2.0*ah,bx=f + 0.7*ah + fx*1.8*ah; float bd=exp(-be*be/(aW*aW))+ 0.6*exp(-bx*bx/(aW*aW*0.5)); float aJ=0.55*exp(-be*be/(z*z))+ 0.22*exp(-abs(f)/(z*2.2)); float ac=d3*i*c1*b; float bk=0.55 +(R?atan(P.y,P.x)/ay:P.x*0.004/V)+ a*0.1; j=bp(aS(bk,0.0),aJ*ac,j); j=bp(aS(bk,0.8),bd*ac,j); } if(da>0.0&&K<0.5&&Z>0.0&&w>-(z*2.5 + ah*2.0 + aW*3.0)){ float y=1.0 - smoothstep(-p*0.6,p*0.4,f); float ai=smoothstep(-n,n,f +(H - au)/aY); float ac=da*min(Z*cv,1.0)*y*ai*c1*b; if(ac>0.001){ float aE=cc(vec3(v/bh,a*aO),4)- 0.5; float ev=w + aW*2.0 + aE*2.0*ah*0.7; float bk=atan(v.y/h.w,v.x/h.z)/ay + a*0.2; j=bp(aS(bk,0.0),(0.5*exp(-ev*ev/(z*z*0.6))+ 0.2*exp(-abs(w)/(z*2.0)))*ac,j); j=bp(aS(bk,0.75),exp(-ev*ev/(aW*aW*0.8))*ac,j); } } return j; }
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
out vec2 cG; void main(){vec2 c=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));cG=c;gl_Position=vec4(c*2.0 - 1.0,0.0,1.0);}`;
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
  gl.uniform2f(u("eV"), vw, vh);
  gl.uniform1f(u("bL"), dpr);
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
    gl.uniform4f(u("h"), b.left, b.top, b.width, b.height);
    gl.uniform4f(u("L"), it.radii.br, it.radii.tr, it.radii.bl, it.radii.tl);
    gl.uniform1f(u("a"), it.time);
    gl.uniform1f(u("d8"), it.level * o.intensity);
    const f = { eh: o.thickness, a9: o.glow, bJ: o.chaos, ee: o.scale, bK: o.crackle, b4: o.offset };
    for (const k in f) gl.uniform1f(u(k), f[k]);
    gl.uniform3fv(u("a1[0]"), it.pal);
    gl.uniform1i(u("ao"), it.palN);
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
    c9: c.jag,
    bh: c.scale,
    aO: c.crackle,
    dv: c.boltWidth,
    z: c.boltGlow,
    ah: c.chaos,
    d3: c.bolts,
    da: c.rimBolts,
    cv: 1 / Math.max(c.rimStrength, 0.05)
  })
});
export {
  BORDER,
  ELECTRIC,
  electric,
  electricBorder
};
