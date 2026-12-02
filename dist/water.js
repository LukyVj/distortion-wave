/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/effects/water.js
var WATER_WAVE = `
uniform float af,en,el,em,eo; float bv(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);} float bS(vec2 c){ vec2 D=floor(c),q=fract(c);q=q*q*(3.0 - 2.0*q); return mix(mix(bv(D),bv(D + vec2(1,0)),q.x),mix(bv(D + vec2(0,1)),bv(D + vec2(1,1)),q.x),q.y); } float x(vec2 Q,vec2 c){ if(!e)return 0.0; return(bS(c/(af*2.5)+ a*0.3)- 0.5)*af*0.5; } vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY){ float b=clamp(0.5 - w*(U.x/A.x),0.0,1.0); if(b<=0.0||!e||i<0.001||f>af*1.5||f<-S*1.6)return j; vec2 aE=am(c).n; float ac=min(i*1.5,1.0); float cs=f>0.0?exp(-f/(af*0.35)):exp(f/(S*0.8)); float dn=ay*f/af + a*7.0; vec2 dD=c/af; vec2 c7=vec2(sin(dD.y*1.7 + a*1.6)+ sin(dD.x*1.1 - a*1.2 + dD.y*0.6), cos(dD.x*1.9 - a*1.4)+ cos(dD.y*1.2 + a*1.1 + dD.x*0.7))*0.3; vec2 cL=(aE*cos(dn)+ c7)*en*cs*ac; vec2 u=c - cL; float cb=f + dot(cL,aE); vec4 C=mix(G(I,k,c,u),G(J,l,c,u),smoothstep(-1.5,1.5,cb)); C +=j*(1.0 - C.a); vec3 bI=d(m(0.4 + f*0.0015/V + a*0.04)); vec3 bV=mix(C.rgb,C.rgb*bI*1.15,eo*cs); vec2 eu=c/(af*0.45)+ c7*2.0; float cE=sin(eu.x + sin(eu.y*1.3 + a*1.5))+ sin(eu.y*1.1 + sin(eu.x*0.9 - a*1.7)); float e7=pow(clamp(1.0 - abs(cE)*0.7,0.0,1.0),5.0); bV +=(e7*el*0.4 + smoothstep(0.8,1.0,sin(dn + 0.9))*0.22*cs)*cs*C.a*mix(bI,vec3(1.0),0.5); float gt=bS(c/5.0 + vec2(a*2.0,0.0))*0.6 + bS(c/13.0 - a)*0.4; float ff=smoothstep(0.35,0.7,gt + 0.45 - abs(f + af*0.15)/max(af*0.35,1.0))*em; bV=mix(bV,vec3(0.97,0.99,1.0)*C.a,clamp(ff,0.0,1.0)); return mix(j,vec4(bV,C.a),clamp(cs*3.0,0.0,1.0)*ac*b); }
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
  uniforms: (c) => ({ af: c.wavelength, en: c.refraction, el: c.caustics, em: c.foam, eo: c.tint })
});
export {
  WATER,
  water
};
