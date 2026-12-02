/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/effects/christmas.js
var XMAS_WAVE = `
uniform float cB,bN,cC,dA,a1,bk,df,b3,el; float ar(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);} vec4 ag(vec4 k,vec4 aA,float aa){aA*=aa;return aA + k*(1.0 - aA.a);} float u(vec2 W,vec2 c){return 0.0;} vec4 ck(vec2 c,float R,float eI,float s,float fn,float Q,float aY){ float ap=a; vec2 W=c - vec2(sin(ap*0.7 + aY)*R*0.4,ap*eI); vec2 X=floor(W/R); float az=ar(X + aY),aR=ar(X + aY + 3.1),b8=ar(X + aY + 7.7); if(az>fn)return vec4(0.0); vec2 b4=(X + 0.2 + 0.6*vec2(aR,b8))*R + vec2(sin(ap*(1.0 + aR)+ az*6.28)*R*0.15,0.0); float fX=s*(0.6 + 0.6*b8),aw=length(W - b4); float T=(1.0 - smoothstep(fX*0.35,fX + Q,aw))*(0.75 + 0.25*aR); return vec4(vec3(0.97,0.98,1.0)*T,T); } vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX){ float ak=S.x/x.x,Q=1.0/ak; float b=clamp(0.5 - z*ak,0.0,1.0); if(!e||j<0.001)return k; float aa=min(j*1.5,1.0)*b,ap=a; if(b>0.0){ if(b3>0.0&&f>0.0&&f<p*1.2){ float q=exp(-f/max(p*0.35,1.0))*b3; k.rgb=mix(k.rgb,vec3(0.86,0.93,1.0)*k.a + vec3(0.0),q*0.45); vec2 as=floor(c/7.0),fe=c -(as + 0.5)*7.0; float gm=ar(as),cS=max(sin(ap*7.0 + ar(as + 1.3)*40.0),0.0); float fw=max(1.0 - abs(fe.x)*abs(fe.y)*0.9 - length(fe)*0.28,0.0); k +=vec4(vec3(1.0),1.0)*step(0.93,gm)*cS*fw*q*aa; } if(cC>0.0&&f<0.0&&f>-D*1.5){ float aH=(1.0 - clamp(-f/(D*1.5),0.0,1.0))*smoothstep(0.0,cB*3.0,-f); float dk=dA,fo=min(cC,2.0)*aH; k=ag(k,ck(c,dk*9.0,26.0*U,dk*0.7,0.55*fo,Q,0.0),aa); k=ag(k,ck(c,dk*6.5,40.0*U,dk,0.5*fo,Q,11.0),aa); k=ag(k,ck(c,dk*11.0,62.0*U,dk*1.5,0.35*fo,Q,23.0),aa); } float bd=cB,ac=f + bd*0.4; float dR=(1.0 - smoothstep(bd*0.6,bd*2.2,abs(ac + bd*1.1)))*0.3; k=ag(k,vec4(0.0,0.0,0.0,dR),aa); float y=clamp((bd - abs(ac))*ak + 0.5,0.0,1.0); if(y>0.0){ float a7=clamp(ac/bd,-1.0,1.0),eT=sqrt(1.0 - a7*a7); float A=O?atan(N.y,N.x)*G:N.x; float ci=(A + asin(a7)*bd*1.3)/bN; float dr=Q/bN*1.5; float fT=smoothstep(0.5 - dr,0.5 + dr,fract(ci))- smoothstep(1.0 - dr,1.0,fract(ci))+(1.0 - smoothstep(0.0,dr,fract(ci))); float fx=smoothstep(0.18 - dr,0.18,fract(ci))- smoothstep(0.26,0.26 + dr,fract(ci)); vec3 h=mix(vec3(0.97,0.96,0.94),vec3(0.8,0.06,0.12),clamp(fT,0.0,1.0)); h=mix(h,vec3(0.12,0.5,0.22),clamp(fx,0.0,1.0)); h*=0.45 + 0.6*eT; h +=vec3(1.0)*pow(max(1.0 - abs(a7 + 0.45)*3.0,0.0),3.0)*0.55; k=ag(k,vec4(h*y,y),aa); } } if(K<0.5&&Y>0.0&&b>0.0){ float v=1.0 - smoothstep(-p*0.6,p*0.4,f); float ai=smoothstep(-n,n,f +(G - at)/aX); float bp=min(Y*el,1.0)*v*ai*b; if(bp>0.001){ if(df>0.0){ float bm=B.y + g.w*0.5,eZ=df; float az=eZ*(0.7 + 0.2*sin(B.x/(eZ*1.9))+ 0.12*sin(B.x/(eZ*0.7)+ 1.3)); if(bm<eZ*3.0){ float cH=clamp((az - bm)*ak + 0.5,0.0,1.0); float dq=eZ*1.3,fm=floor(B.x/dq),fQ=B.x -(fm + 0.5)*dq; float cq=eZ*(0.4 + 1.4*ar(vec2(fm,5.0)))*step(0.35,ar(vec2(fm,8.0))); float gc=bm - az*0.85,f8=dq*0.16*(1.0 - gc/max(cq,1e-3)); float fM=gc>0.0&&cq>0.0?clamp((f8 - abs(fQ))*ak + 0.5,0.0,1.0):0.0; vec3 fN=mix(vec3(0.75,0.88,1.0),vec3(1.0),0.5 + 0.5*sin(fQ/max(f8,1e-3)*1.5)); k=ag(k,vec4(fN*fM*0.8,fM*0.8),bp); vec3 fu=mix(vec3(0.74,0.83,0.95),vec3(1.0),smoothstep(0.0,az*0.8,az - bm)); float eG=clamp((az + eZ*0.35 - bm)*ak,0.0,1.0)*(1.0 - cH)*0.25; k=ag(k,vec4(0.0,0.0,0.0,eG),bp); k=ag(k,vec4(fu*cH,cH),bp); } } if(a1>0.0){ float dj=bk*0.24,ae=dj*1.0 + 1.0; float dP=2.0*(g.z + g.w),A=(atan(B.y/g.w,B.x/g.z)/6.28318 + 0.5)*dP; float q=A/bk,cL=fract(q),f3=dj*0.9*4.0*cL*(1.0 - cL); float aw=z + ae + f3; if(aw>-dj*4.5){ float en=clamp((0.7 - abs(aw))*ak + 0.5,0.0,1.0)*0.9; vec4 M=vec4(vec3(0.07,0.2,0.1)*en,en); float J=floor(q + 0.5),cG=(q - J)*bk; float fC=-(z + ae); float cp=ar(vec2(J,2.0)),cS=0.55 + 0.45*sin(ap*(2.0 + 2.0*cp)+ cp*40.0); float cH=mod(J,4.0); vec3 fE=cH<1.0?vec3(1.0,0.16,0.14):cH<2.0?vec3(1.0,0.75,0.2):cH<3.0?vec3(0.2,0.85,0.35):vec3(0.3,0.55,1.0); vec2 er=vec2(cG,fC - dj*1.05); float ge=length(er/vec2(dj*0.42,dj*0.7))- 1.0; float dD=clamp(-ge*dj*0.5*ak + 0.5,0.0,1.0); float cR=clamp((dj*0.22 - abs(cG))*ak + 0.5,0.0,1.0)*clamp((dj*0.4 - abs(fC - dj*0.25))*ak + 0.5,0.0,1.0); vec3 e1=fE*(0.35 + 0.75*cS)+ vec3(1.0)*pow(max(1.0 - length(er/dj - vec2(-0.12,-0.2))*2.2,0.0),2.0)*0.8*cS; vec4 fF=vec4(e1*dD,dD); M=fF + M*(1.0 - fF.a); M=vec4(vec3(0.1,0.25,0.12)*cR,cR)+ M*(1.0 - cR); float aG=exp(-dot(er,er)/(dj*dj*2.2))*cS*0.75; k=ag(k,M,bp*a1); k +=vec4(fE*aG,0.0)*bp*min(a1,1.0); } } } } return k; }
`;
var XMAS_DOTS = `#version 300 es
precision highp float;in float ax;in float aD;in float aB;out vec4 k; void main(){ vec2 c=(gl_PointCoord - 0.5)*aB; float T=atan(c.y,c.x)+ ax*2.0 + aD,s=length(c),bd=aD*1.5; float A=mod(T,1.0471976)- 0.5235988; vec2 W=vec2(cos(A),sin(A))*s; float fD=abs(W.y); vec2 Z=vec2(W.x - bd*0.55,abs(W.y)); float gf=abs(dot(Z,vec2(-0.5,0.866))); float aw=min(fD,(W.x>bd*0.55&&W.x<bd*0.85)?gf:1e3); float y=clamp(0.9 - aw,0.0,1.0)*step(s,bd)+ clamp(bd*0.18 - s + 0.5,0.0,1.0); y=clamp(y,0.0,1.0)*ax; k=vec4(vec3(0.92,0.96,1.0)*y,y); }`;
var PRESET = { palette: ["#C8102E", "#F4F1EA", "#1E7B3C", "#E8B84A"], band: 0.3, rimStrength: 0.5, hairWidth: 0, particleSize: 5 };
var CHRISTMAS = {
  cane: 7,
  // radius of the candy cane on the front
  stripe: 16,
  // width of its stripes
  snow: 1,
  // snowfall behind the front (0 = none)
  flake: 3,
  // size of a snowflake
  lights: 1,
  // the string of lights on the outline (0 = none)
  bulbs: 30,
  // distance between two bulbs
  cap: 11,
  // snow on the top edge, with icicles (0 = none)
  frost: 0.6
  // frost and glints ahead of the front
};
var clamp = (x, a, b) => Math.min(Math.max(x, a), b);
var christmas = Object.freeze({
  name: "christmas",
  preset: Object.freeze({ ...PRESET }),
  tune(c, o) {
    const k = c.k, s = clamp(Math.sqrt(k), 0.55, 1.4);
    const v = (key) => o[key] ?? CHRISTMAS[key];
    c.cane = Math.max(v("cane") * s, 2);
    c.stripe = Math.max(v("stripe") * s, 3);
    c.snow = clamp(v("snow"), 0, 3);
    c.flake = Math.max(v("flake") * s, 1);
    c.lights = Math.max(v("lights"), 0);
    c.bulbs = Math.max(v("bulbs") * s, 10);
    c.cap = Math.max(v("cap") * s, 0);
    c.frost = Math.max(v("frost"), 0);
  },
  shader: Object.freeze({ key: "christmas", chunk: XMAS_WAVE, dots: XMAS_DOTS }),
  uniforms: (c) => ({
    cB: c.cane,
    bN: c.stripe,
    cC: c.snow,
    dA: c.flake,
    a1: c.lights,
    bk: c.bulbs,
    df: c.cap,
    b3: c.frost,
    el: 1 / Math.max(c.rimStrength, 0.05)
  })
});
export {
  CHRISTMAS,
  christmas
};
