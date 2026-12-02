/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/effects/pixel.js
var PIXEL_WAVE = `
uniform float W,eR,ea,bl,d9,db,dc,cy; float c4(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);} float x(vec2 Q,vec2 c){return 0.0;} vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY){ float b=clamp(0.5 - w*(U.x/A.x),0.0,1.0); if(b<=0.0)return j; vec2 Y=floor(c/W),bm=(Y + 0.5)*W,bz=fract(c/W)*W; float as=eR*0.5; float dY=step(as,bz.x)*step(bz.x,W - as)*step(as,bz.y)*step(bz.y,W - as); vec2 a6=h.zw*0.5; float e2=s(bm -(h.xy + a6),a6,L); if(e2>0.0)return j; float d1=floor(a*d9); float ae=c4(Y + vec2(d1*0.371,d1*0.137)),aC=c4(Y*1.731 + 3.1); a3 aB=am(bm); float o=max(p*ea,W*3.0); vec3 dT=d(m(0.5 + Y.x*0.021 + Y.y*0.013 + a*0.2)); if(e&&i>0.001){ if(aB.d<o&&aB.d>-o*1.8){ bool ex=aB.d +(aC - 0.5)*W*3.0>0.0; vec4 bc=ex?G(J,l,bm,bm):G(I,k,bm,bm); float aW=(1.0 - smoothstep(o*0.25,o,abs(aB.d)))*smoothstep(0.0,0.3,i); float fy=step(1.0 - bl*(0.35 + 0.65*aW),ae)*db*min(i*1.5,1.0); vec4 aq=mix(bc,vec4(dT,1.0),fy); aq=vec4(aq.rgb*mix(0.55,1.0,dY),aq.a); j=mix(j,aq,aW*b); }else if(aB.d<=-o*1.8&&aB.d>-S*1.3){ float gC=1.0 - clamp(-aB.d/(S*1.3),0.0,1.0); float fy=step(1.0 - bl*0.3*gC,ae)*db*i; j=mix(j,vec4(dT,1.0),fy*dY*b); } } if(dc>0.0&&K<0.5&&Z>0.0&&e2>-W*1.2){ float y=1.0 - smoothstep(-p*0.6,p*0.4,aB.d); float ai=smoothstep(-n,n,aB.d +(H - au)/aB.g); float ac=dc*min(Z*cy,1.0)*y*ai; j=mix(j,vec4(dT,1.0),step(ae,ac)*dY*b); } return j; }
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
    W: c.cell,
    eR: c.gap,
    ea: c.zone,
    bl: c.density,
    d9: c.rate,
    db: c.lit,
    dc: c.rimPixels,
    cy: 1 / Math.max(c.rimStrength, 0.05)
  })
});
export {
  PIXEL,
  pixel
};
