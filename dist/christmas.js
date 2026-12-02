/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/effects/christmas.js
var XMAS_WAVE = `
uniform float cC,bP,cD,dB,a2,bj,dg,b9,ep; float ap(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);} vec4 ag(vec4 j,vec4 az,float ac){az*=ac;return az + j*(1.0 - az.a);} float x(vec2 Q,vec2 c){return 0.0;} vec4 cn(vec2 c,float T,float eJ,float t,float fr,float E,float aZ){ float aw=a; vec2 Q=c - vec2(sin(aw*0.7 + aZ)*T*0.4,aw*eJ); vec2 Y=floor(Q/T); float ae=ap(Y + aZ),aC=ap(Y + aZ + 3.1),ce=ap(Y + aZ + 7.7); if(ae>fr)return vec4(0.0); vec2 ca=(Y + 0.2 + 0.6*vec2(aC,ce))*T + vec2(sin(aw*(1.0 + aC)+ ae*6.28)*T*0.15,0.0); float f5=t*(0.6 + 0.6*ce),aI=length(Q - ca); float O=(1.0 - smoothstep(f5*0.35,f5 + E,aI))*(0.75 + 0.25*aC); return vec4(vec3(0.97,0.98,1.0)*O,O); } vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY){ float aq=U.x/A.x,E=1.0/aq; float b=clamp(0.5 - w*aq,0.0,1.0); if(!e||i<0.001)return j; float ac=min(i*1.5,1.0)*b,aw=a; if(b>0.0){ if(b9>0.0&&f>0.0&&f<p*1.2){ float q=exp(-f/max(p*0.35,1.0))*b9; j.rgb=mix(j.rgb,vec3(0.86,0.93,1.0)*j.a + vec3(0.0),q*0.45); vec2 as=floor(c/7.0),fh=c -(as + 0.5)*7.0; float gu=ap(as),cU=max(sin(aw*7.0 + ap(as + 1.3)*40.0),0.0); float fC=max(1.0 - abs(fh.x)*abs(fh.y)*0.9 - length(fh)*0.28,0.0); j +=vec4(vec3(1.0),1.0)*step(0.93,gu)*cU*fC*q*ac; } if(cD>0.0&&f<0.0&&f>-S*1.5){ float bf=(1.0 - clamp(-f/(S*1.5),0.0,1.0))*smoothstep(0.0,cC*3.0,-f); float dk=dB,fs=min(cD,2.0)*bf; j=ag(j,cn(c,dk*9.0,26.0*V,dk*0.7,0.55*fs,E,0.0),ac); j=ag(j,cn(c,dk*6.5,40.0*V,dk,0.5*fs,E,11.0),ac); j=ag(j,cn(c,dk*11.0,62.0*V,dk*1.5,0.35*fs,E,23.0),ac); } float aG=cC,ad=f + aG*0.4; float dX=(1.0 - smoothstep(aG*0.6,aG*2.2,abs(ad + aG*1.1)))*0.3; j=ag(j,vec4(0.0,0.0,0.0,dX),ac); float B=clamp((aG - abs(ad))*aq + 0.5,0.0,1.0); if(B>0.0){ float bk=clamp(ad/aG,-1.0,1.0),eX=sqrt(1.0 - bk*bk); float C=R?atan(P.y,P.x)*H:P.x; float cE=(C + asin(bk)*aG*1.3)/bP; float ds=E/bP*1.5; float f2=smoothstep(0.5 - ds,0.5 + ds,fract(cE))- smoothstep(1.0 - ds,1.0,fract(cE))+(1.0 - smoothstep(0.0,ds,fract(cE))); float fD=smoothstep(0.18 - ds,0.18,fract(cE))- smoothstep(0.26,0.26 + ds,fract(cE)); vec3 g=mix(vec3(0.97,0.96,0.94),vec3(0.8,0.06,0.12),clamp(f2,0.0,1.0)); g=mix(g,vec3(0.12,0.5,0.22),clamp(fD,0.0,1.0)); g*=0.45 + 0.6*eX; g +=vec3(1.0)*pow(max(1.0 - abs(bk + 0.45)*3.0,0.0),3.0)*0.55; j=ag(j,vec4(g*B,B),ac); } } if(K<0.5&&Z>0.0&&b>0.0){ float y=1.0 - smoothstep(-p*0.6,p*0.4,f); float ai=smoothstep(-n,n,f +(H - au)/aY); float bn=min(Z*ep,1.0)*y*ai*b; if(bn>0.001){ if(dg>0.0){ float aV=v.y + h.w*0.5,cJ=dg; float ae=cJ*(0.7 + 0.2*sin(v.x/(cJ*1.9))+ 0.12*sin(v.x/(cJ*0.7)+ 1.3)); if(aV<cJ*3.0){ float cK=clamp((ae - aV)*aq + 0.5,0.0,1.0); float dr=cJ*1.3,fq=floor(v.x/dr),fY=v.x -(fq + 0.5)*dr; float ct=cJ*(0.4 + 1.4*ap(vec2(fq,5.0)))*step(0.35,ap(vec2(fq,8.0))); float gk=aV - ae*0.85,gg=dr*0.16*(1.0 - gk/max(ct,1e-3)); float fU=gk>0.0&&ct>0.0?clamp((gg - abs(fY))*aq + 0.5,0.0,1.0):0.0; vec3 fV=mix(vec3(0.75,0.88,1.0),vec3(1.0),0.5 + 0.5*sin(fY/max(gg,1e-3)*1.5)); j=ag(j,vec4(fV*fU*0.8,fU*0.8),bn); vec3 fA=mix(vec3(0.74,0.83,0.95),vec3(1.0),smoothstep(0.0,ae*0.8,ae - aV)); float eH=clamp((ae + cJ*0.35 - aV)*aq,0.0,1.0)*(1.0 - cK)*0.25; j=ag(j,vec4(0.0,0.0,0.0,eH),bn); j=ag(j,vec4(fA*cK,cK),bn); } } if(a2>0.0){ float dj=bj*0.24,ax=dj*1.0 + 1.0; float dV=2.0*(h.z + h.w),C=(atan(v.y/h.w,v.x/h.z)/6.28318 + 0.5)*dV; float q=C/bj,bz=fract(q),gb=dj*0.9*4.0*bz*(1.0 - bz); float aI=w + ax + gb; if(aI>-dj*4.5){ float er=clamp((0.7 - abs(aI))*aq + 0.5,0.0,1.0)*0.9; vec4 N=vec4(vec3(0.07,0.2,0.1)*er,er); float D=floor(q + 0.5),dF=(q - D)*bj; float fK=-(w + ax); float dR=ap(vec2(D,2.0)),cU=0.55 + 0.45*sin(aw*(2.0 + 2.0*dR)+ dR*40.0); float cK=mod(D,4.0); vec3 fM=cK<1.0?vec3(1.0,0.16,0.14):cK<2.0?vec3(1.0,0.75,0.2):cK<3.0?vec3(0.2,0.85,0.35):vec3(0.3,0.55,1.0); vec2 et=vec2(dF,fK - dj*1.05); float go=length(et/vec2(dj*0.42,dj*0.7))- 1.0; float dH=clamp(-go*dj*0.5*aq + 0.5,0.0,1.0); float cT=clamp((dj*0.22 - abs(dF))*aq + 0.5,0.0,1.0)*clamp((dj*0.4 - abs(fK - dj*0.25))*aq + 0.5,0.0,1.0); vec3 e5=fM*(0.35 + 0.75*cU)+ vec3(1.0)*pow(max(1.0 - length(et/dj - vec2(-0.12,-0.2))*2.2,0.0),2.0)*0.8*cU; vec4 fN=vec4(e5*dH,dH); N=fN + N*(1.0 - fN.a); N=vec4(vec3(0.1,0.25,0.12)*cT,cT)+ N*(1.0 - cT); float aJ=exp(-dot(et,et)/(dj*dj*2.2))*cU*0.75; j=ag(j,N,bn*a2); j +=vec4(fM*aJ,0.0)*bn*min(a2,1.0); } } } } return j; }
`;
var XMAS_DOTS = `#version 300 es
precision highp float;in float aF;in float aQ;in float aA;out vec4 j; void main(){ vec2 c=(gl_PointCoord - 0.5)*aA; float O=atan(c.y,c.x)+ aF*2.0 + aQ,t=length(c),aG=aQ*1.5; float C=mod(O,1.0471976)- 0.5235988; vec2 Q=vec2(cos(C),sin(C))*t; float fL=abs(Q.y); vec2 aa=vec2(Q.x - aG*0.55,abs(Q.y)); float gp=abs(dot(aa,vec2(-0.5,0.866))); float aI=min(fL,(Q.x>aG*0.55&&Q.x<aG*0.85)?gp:1e3); float B=clamp(0.9 - aI,0.0,1.0)*step(t,aG)+ clamp(aG*0.18 - t + 0.5,0.0,1.0); B=clamp(B,0.0,1.0)*aF; j=vec4(vec3(0.92,0.96,1.0)*B,B); }`;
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
    cC: c.cane,
    bP: c.stripe,
    cD: c.snow,
    dB: c.flake,
    a2: c.lights,
    bj: c.bulbs,
    dg: c.cap,
    b9: c.frost,
    ep: 1 / Math.max(c.rimStrength, 0.05)
  })
});
export {
  CHRISTMAS,
  christmas
};
