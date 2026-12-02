/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/effects/ink.js
var INK_WAVE = `
uniform float b2,b3,bM,dw,d6,eP; float br(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);} float bB(vec2 c){ vec2 D=floor(c),q=fract(c);q=q*q*(3.0 - 2.0*q); return mix(mix(br(D),br(D + vec2(1,0)),q.x),mix(br(D + vec2(0,1)),br(D + vec2(1,1)),q.x),q.y); } float fm(vec2 c){float C=0.0,O=0.5;for(int D=0;D<4;D++){C +=O*bB(c);c=c*2.11 + vec2(3.1,8.7);O*=0.5;}return C/0.9375;} float x(vec2 Q,vec2 c){ if(!e)return 0.0; return(fm(c/b3 + a*0.04)- 0.5)*2.0*b2 +(bB(c/(b3*0.12))- 0.5)*b2*0.35; } vec4 dS(vec2 c,float aI){return mix(G(I,k,c,c),G(J,l,c,c),step(0.0,aI));} vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY){ float b=clamp(0.5 - w*(U.x/A.x),0.0,1.0); float o=max(p*d6,24.0*V); if(b<=0.0||!e||i<0.001||f>o||f<-o*1.6)return j; float ac=min(i*1.5,1.0); vec2 aE=am(c).n,bU=vec2(bM,bM*0.55); vec4 O=dS(c + bU,f + dot(bU,aE)),aa=dS(c - bU,f - dot(bU,aE)); float a5=mix(0.5,0.25 + 0.3*c3(floor(c*1.2))+ 0.2*bB(c*0.5),dw); vec3 dJ=O.a>0.0?O.rgb/O.a:vec3(1.0),gq=aa.a>0.0?aa.rgb/aa.a:vec3(1.0); float e8=smoothstep(a5 - 0.12,a5 + 0.12,(1.0 - dJ.g)*1.05); float e9=smoothstep(a5 - 0.12,a5 + 0.12,(1.0 - gq.r)*1.05); vec3 fn=d(a1[0]),fo=d(a1[1%ao]); vec3 eD=vec3(0.965,0.945,0.9); vec3 g=eD*mix(vec3(1.0),fn,e8*0.95)*mix(vec3(1.0),fo,e9*0.85); float fB=(1.0 - smoothstep(0.0,eP,-f))*step(f,0.0)*smoothstep(0.15,0.55,a5 + 0.25); vec3 fp=d(m((R?atan(P.y,P.x)/ay:P.x*0.002/V)+ a*0.05)); g*=mix(vec3(1.0),fp,fB*0.9); float dF=max(max(O.a,aa.a),j.a); float aW=(1.0 - smoothstep(o*0.35,o,f>0.0?f:-f/1.6))*ac*b; return mix(j,vec4(g*dF,dF),aW); }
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
  uniforms: (c) => ({ b2: c.bleed, b3: c.scale, bM: c.misregister, dw: c.grain, d6: c.zone, eP: c.ink })
});
export {
  INK,
  ink
};
