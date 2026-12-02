/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/effects/pixel.js
var PIXEL_WAVE = `
uniform float V,eP,d5,bn,d4,da,db,cv; float c2(vec2 B){return fract(sin(dot(B,vec2(127.1,311.7)))*43758.5453);} float u(vec2 W,vec2 c){return 0.0;} vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX){ float b=clamp(0.5 - z*(S.x/x.x),0.0,1.0); if(b<=0.0)return k; vec2 X=floor(c/V),bo=(X + 0.5)*V,cL=fract(c/V)*V; float as=eP*0.5; float dT=step(as,cL.x)*step(cL.x,V - as)*step(as,cL.y)*step(cL.y,V - as); vec2 a5=g.zw*0.5; float eX=t(bo -(g.xy + a5),a5,L); if(eX>0.0)return k; float dW=floor(a*d4); float az=c2(X + vec2(dW*0.371,dW*0.137)),aR=c2(X*1.731 + 3.1); a2 aW=an(bo); float o=max(p*d5,V*3.0); vec3 dN=d(i(0.5 + X.x*0.021 + X.y*0.013 + a*0.2)); if(e&&j>0.001){ if(aW.d<o&&aW.d>-o*1.8){ bool ev=aW.d +(aR - 0.5)*V*3.0>0.0; vec4 be=ev?F(I,m,bo,bo):F(H,l,bo,bo); float aU=(1.0 - smoothstep(o*0.25,o,abs(aW.d)))*smoothstep(0.0,0.3,j); float cO=step(1.0 - bn*(0.35 + 0.65*aU),az)*da*min(j*1.5,1.0); vec4 ak=mix(be,vec4(dN,1.0),cO); ak=vec4(ak.rgb*mix(0.55,1.0,dT),ak.a); k=mix(k,ak,aU*b); }else if(aW.d<=-o*1.8&&aW.d>-D*1.3){ float gt=1.0 - clamp(-aW.d/(D*1.3),0.0,1.0); float cO=step(1.0 - bn*0.3*gt,az)*da*j; k=mix(k,vec4(dN,1.0),cO*dT*b); } } if(db>0.0&&K<0.5&&Y>0.0&&eX>-V*1.2){ float v=1.0 - smoothstep(-p*0.6,p*0.4,aW.d); float ai=smoothstep(-n,n,aW.d +(G - at)/aW.g); float aa=db*min(Y*cv,1.0)*v*ai; k=mix(k,vec4(dN,1.0),step(az,aa)*dT*b); } return k; }
`;
var PRESET = { palette: "pixel", band: 0.35, rimStrength: 0.4, hairWidth: 0 };
var PIXEL = {
  cell: 6,
  // px: size of a pixel
  gap: 1,
  // px: gap between pixels (0 = a plain mosaic)
  zone: 1,
  // width of the pixel zone around the front, × the band's lead
  density: 0.45,
  // share of lit pixels at the front (0 to 1)
  rate: 14,
  // flicker, changes per second
  lit: 1,
  // strength of the lit pixels (0 = only the mosaic)
  rimPixels: 1
  // strength of the pixels on the outline (0 = none)
};
var clamp = (x, a, b) => Math.min(Math.max(x, a), b);
var pixel = Object.freeze({
  name: "pixel",
  preset: Object.freeze({ ...PRESET }),
  tune(c, o) {
    const v = (key) => o[key] ?? PIXEL[key];
    c.cell = Math.max(v("cell") * clamp(Math.sqrt(c.k), 0.7, 1.3), 2);
    c.gap = clamp(v("gap"), 0, c.cell * 0.6);
    c.zone = v("zone");
    c.density = clamp(v("density"), 0, 1);
    c.rate = v("rate");
    c.lit = v("lit");
    c.rimPixels = v("rimPixels");
  },
  shader: Object.freeze({ key: "pixel", chunk: PIXEL_WAVE, dots: "square" }),
  uniforms: (c) => ({
    V: c.cell,
    eP: c.gap,
    d5: c.zone,
    bn: c.density,
    d4: c.rate,
    da: c.lit,
    db: c.rimPixels,
    cv: 1 / Math.max(c.rimStrength, 0.05)
  })
});
export {
  PIXEL,
  pixel
};
