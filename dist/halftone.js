/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/effects/halftone.js
var HALFTONE_WAVE = `
uniform float aP,b1,d5,d4,eO; float x(vec2 Q,vec2 c){return 0.0;} vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY){ float b=clamp(0.5 - w*(U.x/A.x),0.0,1.0); float o=max(p*d5,aP*3.0); if(b<=0.0||!e||i<0.001||f>o*1.2||f<-o*2.0)return j; vec2 as=bW(b1)*c/aP,Y=floor(as)+ 0.5,bm=bW(-b1)*(Y*aP); float dK=am(bm).d; vec4 bc=dK>0.0?G(J,l,bm,bm):G(I,k,bm,bm); if(bc.a<0.01)bc=dK>0.0?G(J,l,c,c):G(I,k,c,c); vec3 g=bc.rgb/max(bc.a,1e-3); float az=dot(g,vec3(0.299,0.587,0.114)); float aW=1.0 - smoothstep(o*0.1,o,dK>0.0?dK:-dK/1.6),ac=min(i*1.5,1.0); bool cQ=az>0.5; float t=aP*0.5*d4*sqrt(clamp((cQ?1.0 - az:az)*0.9 + 0.1,0.0,1.0))*(0.55 + 0.75*aW); float aI=length((fract(as)- 0.5)*aP),E=A.x/U.x; float B=clamp((t - aI)/E + 0.5,0.0,1.0); vec3 fW=d(m(Y.x*0.021 + Y.y*0.034 + a*0.15)); vec3 fd=mix(cQ?g*0.2:g,fW,eO*aW*aW),dO=cQ?mix(g,vec3(1.0),0.4):g*0.14; vec4 ae=vec4(mix(dO,fd,B)*bc.a,bc.a); return mix(j,ae,smoothstep(0.0,0.35,aW)*ac*b); }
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
  uniforms: (c) => ({ aP: c.cell, b1: c.angle, d5: c.zone, d4: c.size, eO: c.ink })
});
export {
  HALFTONE,
  halftone
};
