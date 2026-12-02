/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/effects/vice.js
var VICE_WAVE = `
uniform float eU,b7,b8,bO,cA,ej,ek; float M(float aE){return fract(sin(aE*127.1)*43758.5453);} vec2 fG(vec2 c,float O){float v=cos(O),C=sin(O);return vec2(v*c.x + C*c.y,-C*c.x + v*c.y);} float eW(vec2 c,vec2 X,float ae,float cP,float E){ float aw=clamp((X.y - c.y)/ae,0.0,1.0); float gr=X.x + cP*ae*aw*aw,aW=ae*(0.035 - 0.015*aw); float eK=(c.y<=X.y&&c.y>=X.y - ae)?clamp((aW - abs(c.x - gr))/E + 0.5,0.0,1.0):0.0; vec2 aV=vec2(X.x + cP*ae,X.y - ae); float bz=0.0,ar=ae*0.55; for(int D=0;D<7;D++){ float O=-0.2 + float(D)*0.52 + cP*0.4; vec2 Q=fG(c - aV,O); Q.y -=0.55*Q.x*Q.x/ar; float bk=clamp(Q.x/ar,0.0,1.0),fk=ar*0.1*sin(3.14159*pow(bk,0.7)); float aI=abs(Q.y)- fk; bz=max(bz,(Q.x>0.0&&Q.x<ar)?clamp(-aI/E + 0.5,0.0,1.0):0.0); } return max(eK,bz); } vec3 dC(vec2 v,vec2 gE,float E){ float cJ=gE.y,dE=gE.x,fI=(v.y + cJ*0.5)/cJ,ew=0.64; vec3 bX=mix(vec3(0.20,0.08,0.38),vec3(0.93,0.27,0.58),smoothstep(0.0,ew*0.75,fI)); bX=mix(bX,vec3(1.0,0.62,0.30),smoothstep(ew*0.55,ew,fI)); float aG=min(dE,cJ)*0.3*eU,cg=(ew - 0.5)*cJ; vec2 u=v - vec2(dE*0.12,cg); float w=length(u)- aG; float as=clamp((u.y + aG)/(2.0*aG),0.0,1.0); float e4=fract((u.y/aG)*3.5),dO=smoothstep(0.35,1.0,as)*0.55; float gd=clamp(-w/E + 0.5,0.0,1.0)*(u.y<0.0||e4>dO?1.0:0.0)*step(u.y,0.0); vec3 dq=mix(vec3(1.0,0.93,0.45),vec3(1.0,0.32,0.55),as); vec3 g=mix(bX,dq,gd)+ vec3(1.0,0.5,0.4)*exp(-max(w,0.0)/(aG*0.6))*0.35*step(v.y,cg); if(v.y>cg){ float cq=(v.y - cg)/max(cJ*0.5 - cg,1.0); vec3 gc=mix(vec3(0.10,0.30,0.42),vec3(0.04,0.12,0.22),cq); float e1=floor((v.y - cg)/(2.0 + cq*6.0)),cI=sin(e1*1.7 + a*3.0)*aG*0.15; float bH=step(abs(u.x + cI),aG*(1.0 - cq*0.6)*(0.4 + 0.6*M(e1)))*step(0.35,fract((v.y - cg)/(2.0 + cq*6.0))); g=mix(gc,mix(vec3(1.0,0.55,0.45),vec3(1.0,0.8,0.5),1.0 - cq),bH*(1.0 - cq*0.7)); g=mix(g,bX,exp(-(v.y - cg)/1.5)*0.6); } if(b7>0.0){ float fz=0.0,aE=floor(b7 + 0.5); for(int D=0;D<4;D++){ if(float(D)>=aE)break; float cd=float(D),bG=mod(cd,2.0)<1.0?-1.0:1.0; float ad=bG*dE*(0.30 + 0.12*floor(cd/2.0))+ dE*0.04*M(cd); float ae=cJ*(0.42 + 0.12*M(cd + 3.0)); fz=max(fz,eW(v,vec2(ad,cg + cJ*0.04),ae,-bG*0.18,E)); } g=mix(g,vec3(0.10,0.04,0.16),fz); } return g; } float x(vec2 Q,vec2 c){return 0.0;} vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY){ float aq=U.x/A.x,E=1.0/aq; float b=clamp(0.5 - w*aq,0.0,1.0); if(!e||i<0.001)return j; float ac=min(i*1.5,1.0)*b; if(b>0.0){ float gm=S*1.4*bO,t=-f; if(b8>0.0&&t>0.0&&t<gm){ float O=(1.0 - smoothstep(gm*0.45,gm,t))*smoothstep(0.0,4.0,t)*min(b8,1.0)*ac; vec3 dq=dC(v,h.zw,E); float f0=max(j.a,b); j=mix(j,vec4(dq*f0,f0),O); } float ad=f + 2.0,C=R?atan(P.y,P.x)*H:P.x; vec3 aB=mix(vec3(1.0,0.62,0.25),vec3(1.0,0.25,0.6),0.5 + 0.5*sin(C*0.012/V + a*0.8)); float bd=exp(-ad*ad/6.0),cO=exp(-abs(ad)/max(ej,1.0)); j +=vec4(aB*cO*0.8 + mix(aB,vec3(1.0,0.95,0.85),0.6)*bd,bd*0.8)*ac; } if(K<0.5&&Z>0.0&&cA>0.0&&b>0.0){ float y=1.0 - smoothstep(-p*0.6,p*0.4,f); float ai=smoothstep(-n,n,f +(H - au)/aY); float bn=min(Z*ek,1.0)*y*ai*b*min(cA,1.5); if(bn>0.001){ float e6=0.93 + 0.07*sin(a*80.0); float be=w + 4.0,bx=w + 9.0; float fO=exp(-be*be/1.4),fP=exp(-bx*bx/1.4); float gv=exp(-abs(be)/5.0)*0.6,aC=exp(-abs(bx)/5.0)*0.6; vec3 dW=vec3(1.0,0.24,0.65),d0=vec3(0.18,0.9,0.8); j +=vec4(dW*gv + mix(dW,vec3(1.0),0.6)*fO + d0*aC + mix(d0,vec3(1.0),0.6)*fP,(fO + fP)*0.8)*bn*e6; } } return j; }
`;
var VICE_DOTS = `#version 300 es
precision highp float;in float aF;in float aQ;in float aA;out vec4 j; void main(){ float t=length(gl_PointCoord - 0.5)*aA,aG=aQ*1.2; float B=clamp(aG*0.55 - t + 0.5,0.0,1.0),aJ=exp(-t/max(aG*0.5,0.5))*0.7; float ae=fract(aQ*7.31); vec3 g=ae<0.4?vec3(1.0,0.3,0.65):ae<0.75?vec3(1.0,0.65,0.3):vec3(0.25,0.92,0.82); vec3 v=mix(g,vec3(1.0,0.97,0.9),B*0.6)*B + g*aJ*(1.0 - B); j=vec4(v*aF,max(B,aJ*0.6)*aF); }`;
var PRESET = { palette: ["#FF3EA5", "#2DE2C8", "#FF9A3C", "#7A3CFF"], band: 0.25, rimStrength: 0.55, hairWidth: 0, particleSize: 4 };
var VICE = {
  scene: 1,
  // the sunset behind the front (0 = none, 1 = opaque)
  zone: 1,
  // how far behind the front it lasts (× the wave's tail)
  sun: 1,
  // size of the sun
  palms: 3,
  // palm trees on the horizon (0 to 4)
  neon: 1,
  // the pink and turquoise neon on the outline (0 = none)
  glow: 10
  // reach of the front's glow
};
var clamp = (x, a, b) => Math.min(Math.max(x, a), b);
var vice = Object.freeze({
  name: "vice",
  preset: Object.freeze({ ...PRESET }),
  tune(c, o) {
    const k = c.k, s = clamp(Math.sqrt(k), 0.55, 1.4);
    const v = (key) => o[key] ?? VICE[key];
    c.scene = clamp(v("scene"), 0, 1);
    c.zone = clamp(v("zone"), 0.2, 3);
    c.sun = clamp(v("sun"), 0.2, 2);
    c.palms = clamp(Math.round(v("palms")), 0, 4);
    c.neon = Math.max(v("neon"), 0);
    c.glow = Math.max(v("glow") * s, 1);
  },
  shader: Object.freeze({ key: "vice", chunk: VICE_WAVE, dots: VICE_DOTS }),
  uniforms: (c) => ({
    eU: c.sun,
    b7: c.palms,
    b8: c.scene,
    bO: c.zone,
    cA: c.neon,
    ej: c.glow,
    ek: 1 / Math.max(c.rimStrength, 0.05)
  })
});
export {
  VICE,
  vice
};
