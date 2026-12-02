/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/effects/water.js
var WATER_WAVE = `
uniform float af,ej,eh,ei,ek; float bx(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);} float bQ(vec2 c){ vec2 J=floor(c),q=fract(c);q=q*q*(3.0 - 2.0*q); return mix(mix(bx(J),bx(J + vec2(1,0)),q.x),mix(bx(J + vec2(0,1)),bx(J + vec2(1,1)),q.x),q.y); } float u(vec2 W,vec2 c){ if(!e)return 0.0; return(bQ(c/(af*2.5)+ a*0.3)- 0.5)*af*0.5; } vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX){ float b=clamp(0.5 - z*(S.x/x.x),0.0,1.0); if(b<=0.0||!e||j<0.001||f>af*1.5||f<-D*1.6)return k; vec2 aT=an(c).n; float aa=min(j*1.5,1.0); float co=f>0.0?exp(-f/(af*0.35)):exp(f/(D*0.8)); float dn=ay*f/af + a*7.0; vec2 dB=c/af; vec2 c6=vec2(sin(dB.y*1.7 + a*1.6)+ sin(dB.x*1.1 - a*1.2 + dB.y*0.6), cos(dB.x*1.9 - a*1.4)+ cos(dB.y*1.2 + a*1.1 + dB.x*0.7))*0.3; vec2 cJ=(aT*cos(dn)+ c6)*ej*co*aa; vec2 C=c - cJ; float b6=f + dot(cJ,aT); vec4 A=mix(F(H,l,c,C),F(I,m,c,C),smoothstep(-1.5,1.5,b6)); A +=k*(1.0 - A.a); vec3 bG=d(i(0.4 + f*0.0015/U + a*0.04)); vec3 bS=mix(A.rgb,A.rgb*bG*1.15,ek*co); vec2 es=c/(af*0.45)+ c6*2.0; float ci=sin(es.x + sin(es.y*1.3 + a*1.5))+ sin(es.y*1.1 + sin(es.x*0.9 - a*1.7)); float e3=pow(clamp(1.0 - abs(ci)*0.7,0.0,1.0),5.0); bS +=(e3*eh*0.4 + smoothstep(0.8,1.0,sin(dn + 0.9))*0.22*co)*co*A.a*mix(bG,vec3(1.0),0.5); float gj=bQ(c/5.0 + vec2(a*2.0,0.0))*0.6 + bQ(c/13.0 - a)*0.4; float fc=smoothstep(0.35,0.7,gj + 0.45 - abs(f + af*0.15)/max(af*0.35,1.0))*ei; bS=mix(bS,vec3(0.97,0.99,1.0)*A.a,clamp(fc,0.0,1.0)); return mix(k,vec4(bS,A.a),clamp(co*3.0,0.0,1.0)*aa*b); }
`;
var PRESET = { palette: "ocean", band: 0.4, rimStrength: 0.6 };
var WATER = {
  wavelength: 44,
  // distance between two ripples
  refraction: 9,
  // how far the ripples bend the content
  caustics: 1,
  // strength of the light patterns (0 = none)
  foam: 1,
  // foam on the front (0 = none)
  tint: 0.35
  // palette tint of the water (0 = clear)
};
var clamp = (x, a, b) => Math.min(Math.max(x, a), b);
var water = Object.freeze({
  name: "water",
  preset: Object.freeze({ ...PRESET }),
  tune(c, o) {
    const k = c.k, i = Math.max(0, o.intensity ?? 1);
    const v = (key) => o[key] ?? WATER[key];
    c.wavelength = Math.max(v("wavelength") * k, 10);
    c.refraction = v("refraction") * k * i;
    c.caustics = Math.max(v("caustics"), 0);
    c.foam = clamp(v("foam"), 0, 2);
    c.tint = clamp(v("tint"), 0, 1);
  },
  shader: Object.freeze({ key: "water", chunk: WATER_WAVE }),
  uniforms: (c) => ({ af: c.wavelength, ej: c.refraction, eh: c.caustics, ei: c.foam, ek: c.tint })
});
export {
  WATER,
  water
};
