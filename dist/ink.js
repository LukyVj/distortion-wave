/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/effects/ink.js
var INK_WAVE = `
uniform float bY,bZ,bK,dv,d1,eN; float bt(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);} float bB(vec2 c){ vec2 J=floor(c),q=fract(c);q=q*q*(3.0 - 2.0*q); return mix(mix(bt(J),bt(J + vec2(1,0)),q.x),mix(bt(J + vec2(0,1)),bt(J + vec2(1,1)),q.x),q.y); } float fi(vec2 c){float A=0.0,T=0.5;for(int J=0;J<4;J++){A +=T*bB(c);c=c*2.11 + vec2(3.1,8.7);T*=0.5;}return A/0.9375;} float u(vec2 W,vec2 c){ if(!e)return 0.0; return(fi(c/bZ + a*0.04)- 0.5)*2.0*bY +(bB(c/(bZ*0.12))- 0.5)*bY*0.35; } vec4 dM(vec2 c,float aw){return mix(F(H,l,c,c),F(I,m,c,c),step(0.0,aw));} vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX){ float b=clamp(0.5 - z*(S.x/x.x),0.0,1.0); float o=max(p*d1,24.0*U); if(b<=0.0||!e||j<0.001||f>o||f<-o*1.6)return k; float aa=min(j*1.5,1.0); vec2 aT=an(c).n,bl=vec2(bK,bK*0.55); vec4 T=dM(c + bl,f + dot(bl,aT)),Z=dM(c - bl,f - dot(bl,aT)); float a4=mix(0.5,0.25 + 0.3*c1(floor(c*1.2))+ 0.2*bB(c*0.5),dv); vec3 dF=T.a>0.0?T.rgb/T.a:vec3(1.0),gg=Z.a>0.0?Z.rgb/Z.a:vec3(1.0); float e4=smoothstep(a4 - 0.12,a4 + 0.12,(1.0 - dF.g)*1.05); float e5=smoothstep(a4 - 0.12,a4 + 0.12,(1.0 - gg.r)*1.05); vec3 fj=d(a0[0]),fk=d(a0[1%aq]); vec3 eB=vec3(0.965,0.945,0.9); vec3 h=eB*mix(vec3(1.0),fj,e4*0.95)*mix(vec3(1.0),fk,e5*0.85); float fv=(1.0 - smoothstep(0.0,eN,-f))*step(f,0.0)*smoothstep(0.15,0.55,a4 + 0.25); vec3 fl=d(i((O?atan(N.y,N.x)/ay:N.x*0.002/U)+ a*0.05)); h*=mix(vec3(1.0),fl,fv*0.9); float cG=max(max(T.a,Z.a),k.a); float aU=(1.0 - smoothstep(o*0.35,o,f>0.0?f:-f/1.6))*aa*b; return mix(k,vec4(h*cG,cG),aU); }
`;
var PRESET = { palette: ["#FF48B0", "#0078BF", "#FFE800", "#00A95C"], band: 0.25, rimStrength: 0.5, hairWidth: 0 };
var INK = {
  bleed: 30,
  // how far the ink spreads ahead and behind the front
  scale: 110,
  // one noise cell of the bleed (smaller = more feathered)
  misregister: 3,
  // offset between the two inks
  grain: 1,
  // paper grain in the print (0 = flat)
  zone: 1.2,
  // width of the printed zone around the front, × the band's lead
  ink: 36
  // width of the wet ink behind the front
};
var clamp = (x, a, b) => Math.min(Math.max(x, a), b);
var ink = Object.freeze({
  name: "ink",
  preset: Object.freeze({ ...PRESET }),
  tune(c, o) {
    const k = c.k, i = Math.max(0, o.intensity ?? 1);
    const v = (key) => o[key] ?? INK[key];
    c.bleed = v("bleed") * k * i;
    c.scale = Math.max(v("scale") * k, 16);
    c.misregister = v("misregister") * clamp(k, 0.6, 1.3);
    c.grain = clamp(v("grain"), 0, 1);
    c.zone = v("zone");
    c.ink = Math.max(v("ink") * k, 4);
  },
  shader: Object.freeze({ key: "ink", chunk: INK_WAVE }),
  uniforms: (c) => ({ bY: c.bleed, bZ: c.scale, bK: c.misregister, dv: c.grain, d1: c.zone, eN: c.ink })
});
export {
  INK,
  ink
};
