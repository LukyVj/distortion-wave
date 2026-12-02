/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/effects/metal.js
var METAL_WAVE = `
uniform float bj,eO,cT,dw,cu; float u(vec2 W,vec2 c){ if(!e)return 0.0; float A=O?atan(W.y,W.x)*2.0:W.x/(80.0*U); return eO*(0.6*sin(A*1.3 + a*2.1)+ 0.4*sin(A*2.9 - a*2.7 + 1.3)); } vec3 fs(vec3 s,float a7){ float gu=-s.y; vec3 f4=mix(vec3(0.62,0.66,0.74),d(i(a7)),0.35); vec3 B=mix(vec3(0.05,0.055,0.07),f4,smoothstep(-0.25,0.35,gu)); B +=vec3(1.0)*exp(-pow((gu - 0.05)/0.07,2.0))*0.9; B +=vec3(0.9)*exp(-pow((gu - 0.75)/0.12,2.0))*0.5; return B; } vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX){ float b=clamp(0.5 - z*(S.x/x.x),0.0,1.0); float az=bj*0.5,ac=(f + az*0.9)/az; if(b<=0.0||!e||j<0.001||abs(ac)>=1.0)return k; vec2 aT=an(c).n; float aa=min(j*1.5,1.0),A=sqrt(1.0 - ac*ac); float f2=O?atan(N.y,N.x)*9.0:N.x*0.07/U; float fV=0.6*sin(f2 + a*3.0)+ 0.4*sin(f2*2.3 - a*2.1 + ac*2.0); vec3 gv=normalize(vec3(aT*ac + vec2(-aT.y,aT.x)*fV*cT*0.3,A)); vec3 bd=reflect(vec3(0.0,0.0,-1.0),gv); float al=(O?atan(N.y,N.x)/ay:N.x*0.002/U)+ a*0.05; vec3 h=fs(bd,al); vec2 C=c + bd.xy*bj*0.6; vec4 be=mix(F(H,l,c,C),F(I,m,c,C),step(0.0,f + dot(bd.xy,aT)*bj*0.6)); h=mix(h,be.rgb/max(be.a,1e-3),cu*be.a*(0.4 + 0.6*A)); vec3 aE=normalize(vec3(-0.35,-0.6,0.72)); h +=pow(max(dot(gv,aE),0.0),60.0)*dw*1.4; h*=mix(0.35,1.0,smoothstep(0.0,0.45,A)); float T=smoothstep(1.0,0.86,abs(ac))*aa*b; return vec4(clamp(h,0.0,1.0)*T,T)+ k*(1.0 - T); }
`;
var PRESET = { palette: ["#C9D6FF", "#F2F6FF", "#FFE3C2", "#B9F3FF", "#E3C9FF"], band: 0.25, rimStrength: 0.55 };
var METAL = {
  thickness: 46,
  // width of the metal bead
  wobble: 14,
  // slow liquid wobble of the front
  ripple: 0.6,
  // small ripples on the surface (0 = smooth)
  shine: 1,
  // strength of the specular highlight
  reflect: 0.35
  // how much of the content the metal mirrors (0 to 1)
};
var clamp = (x, a, b) => Math.min(Math.max(x, a), b);
var metal = Object.freeze({
  name: "metal",
  preset: Object.freeze({ ...PRESET }),
  tune(c, o) {
    const k = c.k, i = Math.max(0, o.intensity ?? 1);
    const v = (key) => o[key] ?? METAL[key];
    c.thickness = Math.max(v("thickness") * k, 10);
    c.wobble = v("wobble") * k * i;
    c.ripple = Math.max(v("ripple"), 0);
    c.shine = Math.max(v("shine"), 0);
    c.reflect = clamp(v("reflect"), 0, 1);
  },
  shader: Object.freeze({ key: "metal", chunk: METAL_WAVE }),
  uniforms: (c) => ({ bj: c.thickness, eO: c.wobble, cT: c.ripple, dw: c.shine, cu: c.reflect })
});
export {
  METAL,
  metal
};
