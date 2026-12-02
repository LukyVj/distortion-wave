/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/effects/halftone.js
var HALFTONE_WAVE = `
uniform float aN,bX,d0,dZ,eM; float u(vec2 W,vec2 c){return 0.0;} vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX){ float b=clamp(0.5 - z*(S.x/x.x),0.0,1.0); float o=max(p*d0,aN*3.0); if(b<=0.0||!e||j<0.001||f>o*1.2||f<-o*2.0)return k; vec2 as=bT(bX)*c/aN,X=floor(as)+ 0.5,bo=bT(-bX)*(X*aN); float dG=an(bo).d; vec4 be=dG>0.0?F(I,m,bo,bo):F(H,l,bo,bo); if(be.a<0.01)be=dG>0.0?F(I,m,c,c):F(H,l,c,c); vec3 h=be.rgb/max(be.a,1e-3); float aA=dot(h,vec3(0.299,0.587,0.114)); float aU=1.0 - smoothstep(o*0.1,o,dG>0.0?dG:-dG/1.6),aa=min(j*1.5,1.0); bool cN=aA>0.5; float s=aN*0.5*dZ*sqrt(clamp((cN?1.0 - aA:aA)*0.9 + 0.1,0.0,1.0))*(0.55 + 0.75*aU); float aw=length((fract(as)- 0.5)*aN),Q=x.x/S.x; float y=clamp((s - aw)/Q + 0.5,0.0,1.0); vec3 fO=d(i(X.x*0.021 + X.y*0.034 + a*0.15)); vec3 e9=mix(cN?h*0.2:h,fO,eM*aU*aU),fK=cN?mix(h,vec3(1.0),0.4):h*0.14; vec4 az=vec4(mix(fK,e9,y)*be.a,be.a); return mix(k,az,smoothstep(0.0,0.35,aU)*aa*b); }
`;
var PRESET = { palette: ["#00AEEF", "#EC008C", "#FFF200", "#FF6A3D"], band: 0.3, rimStrength: 0.55 };
var HALFTONE = {
  cell: 7,
  // px: one cell of the screen
  angle: 45,
  // degrees: angle of the screen
  zone: 1.1,
  // width of the screen around the front, × the band's lead
  size: 1.2,
  // largest dot, × the cell (above 1 the dots merge)
  ink: 0.7
  // palette ink at the front (0 = the content's own colours)
};
var clamp = (x, a, b) => Math.min(Math.max(x, a), b);
var halftone = Object.freeze({
  name: "halftone",
  preset: Object.freeze({ ...PRESET }),
  tune(c, o) {
    const v = (key) => o[key] ?? HALFTONE[key];
    c.cell = Math.max(v("cell") * clamp(Math.sqrt(c.k), 0.7, 1.3), 3);
    c.angle = v("angle") * Math.PI / 180;
    c.zone = v("zone");
    c.size = clamp(v("size"), 0.2, 2);
    c.ink = clamp(v("ink"), 0, 1);
  },
  shader: Object.freeze({ key: "halftone", chunk: HALFTONE_WAVE }),
  uniforms: (c) => ({ aN: c.cell, bX: c.angle, d0: c.zone, dZ: c.size, eM: c.ink })
});
export {
  HALFTONE,
  halftone
};
