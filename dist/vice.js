/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/effects/vice.js
var VICE_WAVE = `
uniform float au,bM,cy,bc,cz,cx,ef,ee; float P(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);} vec3 cj(float a7){vec3 ad=i(a7);ad.yz*=1.25;return clamp(d(ad),0.0,1.0);} float di(float ci,float aU){float aw=abs(fract(ci + 0.5)- 0.5);return clamp(1.0 - aw/(aU*1.2),0.0,1.0)+ 0.3*exp(-aw/(aU*4.0));} float u(vec2 W,vec2 c){return 0.0;} vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX){ float ak=S.x/x.x; float b=clamp(0.5 - z*ak,0.0,1.0); if(!e||j<0.001)return k; float aa=min(j*1.5,1.0)*b,ap=a; float A=O?atan(N.y,N.x)*G:N.x; if(b>0.0){ if(f<0.0&&f>-D*1.6){ float s=-f,aH=(1.0 - clamp(s/(D*1.6),0.0,1.0))*smoothstep(0.0,au*2.0,s); float cc=aH*aa; k.rgb*=1.0 - 0.35*cc; k.rgb*=1.0 - ef*0.18*cc*(0.5 + 0.5*sin(c.y*2.0944)); if(cy>0.0){ float fI=bc*(1.0 + s/(bc*6.0)),fW=log(1.0 + s/bc)*3.2 - ap*1.4,h=A/fI; float as=max(di(fW,3.2/((bc + s)*ak)),di(h,1.0/(fI*ak))*0.8)*cy*cc*exp(-s/(D*0.9)); vec3 gk=cj(0.55 + s/(D*3.0)+ ap*0.05); k +=vec4(gk*as*0.85,as*0.5); } } float ac=f + au*0.5; float bg=exp(-ac*ac/(au*au*0.09)); float b9=exp(-abs(ac)/max(bM,1.0))*0.9 + exp(-abs(ac)/max(bM*3.0,1.0))*0.35; vec3 f5=cj(A*0.0025/U + ap*0.12); float e2=0.92 + 0.08*sin(ap*90.0); k.rgb=mix(k.rgb,k.rgb*0.7,min(b9,1.0)*0.25*aa); k +=vec4(f5*b9*e2 + mix(f5,vec3(1.0),0.75)*bg*1.2,bg*0.9)*aa; } if(K<0.5&&Y>0.0&&cz>0.0&&b>0.0){ float v=1.0 - smoothstep(-p*0.6,p*0.4,f); float ai=smoothstep(-n,n,f +(G - at)/aX); float bp=min(Y*ee,1.0)*v*ai*b; if(bp>0.001){ float ep=au*0.45,ae=au*0.9 + 1.0,aw=z + ae; float a7=(atan(B.y/g.w,B.x/g.z)/6.28318 + 0.5); float eY=floor(a7*6.0),cp=P(vec2(eY,3.0)); float bl=step(P(vec2(eY,floor(ap*9.0))),0.07*cx)*step(0.5,cp); float cO=(1.0 - 0.8*bl)*(0.9 + 0.1*sin(ap*70.0 + cp*30.0)); vec3 dQ=cj(a7*2.0 + ap*0.06); float c4=exp(-aw*aw/(ep*ep*0.25)),eF=exp(-abs(aw)/max(bM*0.45,1.0))*0.7; k +=vec4(dQ*eF*cO + mix(dQ,vec3(1.0),0.7)*c4*cO,c4*0.8*cO)*bp*min(cz,1.5); } } return k; }
`;
var VICE_DOTS = `#version 300 es
precision highp float;in float ax;in float aD;in float aB;out vec4 k; void main(){ vec2 c=(gl_PointCoord - 0.5)*aB; float s=length(c),T=atan(c.y,c.x)+ ax*1.5 + aD*3.0,bd=aD*1.6; float fa=bd*(0.42 + 0.58*pow(abs(cos(2.5*T)),5.0)); float y=clamp(fa - s + 0.5,0.0,1.0); float aG=exp(-s/max(bd*0.45,0.5))*0.6; vec3 h=fract(aD*7.31)<0.5?vec3(1.0,0.25,0.62):vec3(0.25,0.92,1.0); vec3 B=mix(h,vec3(1.0),y*0.55)*y + h*aG*(1.0 - y); float cG=max(y,aG*0.6)*ax; k=vec4(B*ax,cG); }`;
var PRESET = { palette: ["#FF2E97", "#B14CFF", "#22E5FF", "#FF9F45"], band: 0.25, rimStrength: 0.55, hairWidth: 0, particleSize: 5 };
var VICE = {
  tube: 6,
  // thickness of the neon tube on the front
  glow: 14,
  // reach of its halo
  grid: 1,
  // the grid behind the front (0 = none)
  cell: 26,
  // size of a grid cell, near the front
  sign: 1,
  // the neon sign on the outline (0 = none)
  flicker: 1,
  // how often a segment of the sign flickers (0 = never)
  scanlines: 1
  // scanlines behind the front (0 = none)
};
var clamp = (x, a, b) => Math.min(Math.max(x, a), b);
var vice = Object.freeze({
  name: "vice",
  preset: Object.freeze({ ...PRESET }),
  tune(c, o) {
    const k = c.k, s = clamp(Math.sqrt(k), 0.55, 1.4);
    const v = (key) => o[key] ?? VICE[key];
    c.tube = Math.max(v("tube") * s, 2);
    c.glow = Math.max(v("glow") * s, 2);
    c.grid = clamp(v("grid"), 0, 2);
    c.cell = Math.max(v("cell") * s, 6);
    c.sign = Math.max(v("sign"), 0);
    c.flicker = clamp(v("flicker"), 0, 5);
    c.scanlines = clamp(v("scanlines"), 0, 2);
  },
  shader: Object.freeze({ key: "vice", chunk: VICE_WAVE, dots: VICE_DOTS }),
  uniforms: (c) => ({
    au: c.tube,
    bM: c.glow,
    cy: c.grid,
    bc: c.cell,
    cz: c.sign,
    cx: c.flicker,
    ef: c.scanlines,
    ee: 1 / Math.max(c.rimStrength, 0.05)
  })
});
export {
  VICE,
  vice
};
