/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/effects/vine.js
var VINE_WAVE = `
uniform float r,bO,cz,cB,av,ei,cm; float M(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);} float dh(float aw,float ar){return ar*0.29*pow(max(sin(3.14159*pow(clamp(aw,0.0,1.0),0.72)),0.0),0.62);} float bR(vec2 aU,float ar){return max(abs(aU.x)- dh(aU.y/ar,ar),max(-aU.y,aU.y - ar));} vec3 eq(float ae){return d(m(ae));} vec4 di(vec2 aU,float ar,float ae,float by,float E){ float aI=bR(aU,ar); float e0=max(abs(aU.x)- max(ar*0.016,E*0.45),max(aU.y - ar*0.1,-aU.y - ar*0.14)); float B=clamp(0.5 - min(aI,e0)/E,0.0,1.0); if(B<=0.0)return vec4(0.0); float aw=clamp(aU.y/ar,0.0,1.0),aW=max(dh(aw,ar),1e-3),cX=clamp(aU.x/aW,-1.0,1.0); vec3 X=eq(ae),g=X; g*=0.86 + 0.2*by*smoothstep(-0.3,0.3,cX); g*=1.0 - 0.22*cX*cX; g*=0.9 + 0.2*aw; float dL=smoothstep(14.0,34.0,ar/E); float f3=(1.0 - smoothstep(E*0.4,E*0.4 + ar*0.018,abs(aU.x)))*(1.0 - 0.7*aw); float bk=aw*6.5 - abs(cX)*1.6,gi=E*6.5/ar; float fH=(1.0 - smoothstep(gi*0.4,gi*1.4,abs(fract(bk + 0.5)- 0.5)))*smoothstep(0.08,0.25,abs(cX))*(1.0 - smoothstep(0.7,0.95,abs(cX)))*(1.0 - aw*0.6); vec3 ez=mix(X,vec3(0.85,0.92,0.55),0.45); g=mix(g,ez,max(f3*0.8,fH*0.35*dL)); g*=0.68 + 0.32*smoothstep(0.0,max(E*1.5,ar*0.035),-aI); g +=vec3(0.07,0.08,0.04)*smoothstep(0.55,0.0,length(vec2(cX + 0.4*by,(aw - 0.45)*2.2))); if(e0<aI)g=mix(X,vec3(0.32,0.36,0.16),0.5)*0.8; return vec4(g*B,B); } vec4 cF(vec2 c,vec2 ca,float ar,float O,float by,float ae,float E){ mat2 aG=bW(O);float fS=max(abs(by),0.18); vec2 aU=aG*(c - ca);aU.x/=fS;aU.y +=ar*0.5; vec4 az=di(aU,ar,ae,sign(by),E); vec2 u=aG*(c - ca - vec2(0.05,0.09)*ar);u.x/=fS;u.y +=ar*0.5; float dX=clamp(0.5 - bR(u,ar)/(E + ar*0.07),0.0,1.0)*0.3; return az + vec4(0.0,0.0,0.0,dX)*(1.0 - az.a); } vec4 bu(vec4 j,vec4 az,float ac){az*=ac;return az + j*(1.0 - az.a);} vec4 bQ(vec2 c,float f,vec2 aE,float T,float o,float E,float aZ){ vec2 as=c/T,aa=floor(as - 0.5); vec4 az[4];float eX[4]; for(int aD=0;aD<4;aD++){ vec2 Y=aa + vec2(float(aD&1),float(aD>>1))+ aZ; float ae=M(Y),aC=M(Y + 4.7),ce=M(Y + 9.1); vec2 ca=(Y - aZ + 0.5 +(vec2(aC,ce)- 0.5)*0.5)*T; float aB=f + dot(aE,ca - c); float fb=aB>0.0?1.0 - aB/(o*0.35):1.0 - smoothstep(o*0.15,o*1.5,-aB); float fi=clamp(1.0 - aB/(o*0.35),0.0,1.0); eX[aD]=ce; az[aD]=ae<fb*0.9?cF(c,ca,T*(0.95 + 0.45*ce)*(0.45 + 0.55*fi),ae*ay,0.75 + 0.25*aC,aC*0.85,E):vec4(0.0); } for(int D=0;D<3;D++)for(int aD=0;aD<3 - D;aD++)if(eX[aD]>eX[aD + 1]){float aw=eX[aD];eX[aD]=eX[aD + 1];eX[aD + 1]=aw;vec4 cE=az[aD];az[aD]=az[aD + 1];az[aD + 1]=cE;} vec4 N=vec4(0.0); for(int aD=0;aD<4;aD++)N=az[aD]+ N*(1.0 - az[aD].a); return N; } float x(vec2 Q,vec2 c){ if(!e)return 0.0; float C=(R?atan(Q.y,Q.x)*40.0*V:Q.x)/max(r*1.6,1.0); return ei*(abs(sin(C + a*0.6))*0.7 + abs(sin(C*2.3 - a*0.4 + 1.7))*0.3); } vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY){ float aq=U.x/A.x,E=1.0/aq; float b=clamp(0.5 - w*aq,0.0,1.0); if(!e||i<0.001)return j; float ac=min(i*1.5,1.0),o=max(p*bO,r*3.0); if(b>0.0){ vec2 aE=am(c).n; if(f<o*0.35 + r&&f>-o*1.5 - r){ j=bu(j,bQ(c,f,aE,r*0.95,o,E,0.0),ac*b); j=bu(j,bQ(c + r*0.41,f,aE,r*0.8,o*0.8,E,17.0),ac*b); } if(cz>0.0&&f<-o*0.2&&f>-S*1.4){ float aw=a,T=r*2.2; vec2 Q=c - vec2(0.0,aw*46.0*V); vec2 Y=floor(Q/T); float ae=M(Y + 31.0),aC=M(Y + 2.3),ce=M(Y + 5.9); float bf=1.0 - clamp(-f/(S*1.4),0.0,1.0); if(ae<cz*0.32*bf){ float dn=aw*(1.6 + aC)+ ae*ay; vec2 ca=(Y + 0.5)*T + vec2(sin(dn)*T*0.2,aw*46.0*V); float ar=r*(0.75 + 0.3*ce); j=bu(j,cF(c,ca,ar,ae*ay + sin(dn)*0.9,cos(dn*1.3),mix(aC*0.8,0.98,0.35*ce),E),ac*b); } } } if(cB>0.0&&K<0.5&&Z>0.0&&w>-av*6.0 - r*1.6){ float y=1.0 - smoothstep(-p*0.6,p*0.4,f); float ai=smoothstep(-n,n,f +(H - au)/aY); float bn=cB*min(Z*cm,1.0)*y*ai*b; if(bn>0.001){ float dV=2.0*(h.z + h.w),C=(atan(v.y/h.w,v.x/h.z)/ay + 0.5)*dV; float dE=av*(0.85 + 0.3*sin(C/(r*2.7))); float gf=sin(C/(r*1.3))*av*1.4 + sin(C/(r*0.55)+ 1.3)*av*0.4; float aI=w + av*2.5 + gf; float bx=aI + sin(C/(r*0.35))*dE*1.1; vec4 N=vec4(0.0); for(int aD=0;aD<2;aD++){ float cb=aD==0?bx:aI,gj=aD==0?dE*0.32:dE*0.5; float fR=clamp(gj - abs(cb)*1.0 + 0.5*E,0.0,E)/E; float bk=clamp(cb/max(gj,1e-3),-1.0,1.0); vec3 dq=vec3(0.24,0.33,0.13)*(0.55 + 0.55*sqrt(1.0 - bk*bk))+ vec3(0.05,0.05,0.02)*smoothstep(0.2,-0.6,bk); dq*=0.9 + 0.1*sin(C*1.7 + cb); vec4 dr=vec4(dq*fR,fR); N=dr + N*(1.0 - dr.a); } float dX=clamp(1.0 - abs(aI - dE*0.9)/(dE*1.4 + E),0.0,1.0)*0.25; N=N + vec4(0.0,0.0,0.0,dX)*(1.0 - N.a); float c6=r*1.15,q=C/c6,gx=floor(q); for(int aD=0;aD<2;aD++){ float D=gx +(aD==0?(fract(q)<0.5?-1.0:1.0):0.0); float dR=M(vec2(D,3.0)); if(dR<0.12)continue; float bG=mod(D,2.0)*2.0 - 1.0; vec2 Q=vec2(C -(D + 0.5)*c6,aI); float ar=r*(0.7 + 0.35*M(vec2(D,1.0))); float O=-0.55*bG - 0.25*(dR - 0.5); vec2 fv=bW(O)*vec2(Q.x,-Q.y); fv.y -=dE*0.4; vec4 ey=di(fv,ar,M(vec2(D,2.0))*0.85,bG,E); vec2 dY=fv - vec2(0.04,-0.07)*ar; float gz=clamp(0.5 - bR(dY,ar)/(E + ar*0.07),0.0,1.0)*0.28; ey=ey + vec4(0.0,0.0,0.0,gz)*(1.0 - ey.a); N=N + ey*(1.0 - N.a); } j=bu(j,N,bn); } } return j; }
`;
var VINE_DOTS = `#version 300 es
precision highp float;in float aF;in float aQ;in float aA;out vec4 j; void main(){ float O=aF*7.0 + aQ*2.0,v=cos(O),C=sin(O),q=max(abs(cos(aF*9.0 + aQ)),0.25); vec2 c=mat2(v,C,-C,v)*(gl_PointCoord - 0.5)*aA; float ar=aQ*2.6,aw=c.y/ar + 0.5; c.x/=q; float aW=ar*0.29*pow(max(sin(3.14159*pow(clamp(aw,0.0,1.0),0.72)),0.0),0.62); float aI=max(abs(c.x)- aW,max(-aw,aw - 1.0)*ar); float B=clamp(0.5 - aI,0.0,1.0)*aF; vec3 as=mix(vec3(0.24,0.5,0.2),vec3(0.5,0.72,0.28),fract(aQ*3.7)); as*=0.8 + 0.3*step(0.0,c.x*sign(cos(aF*9.0 + aQ))); as=mix(as,vec3(0.8,0.88,0.55),(1.0 - smoothstep(0.3,0.9,abs(c.x)))*0.5); j=vec4(as*B,B); }`;
var PRESET = { palette: ["#3E7B35", "#5C9A43", "#2B5E2B", "#7FAF4E", "#47853B"], band: 0.3, rimStrength: 0.5, hairWidth: 0, particleSize: 5 };
var VINE = {
  leaf: 26,
  // size of a leaf
  zone: 0.8,
  // width of the foliage around the front, × the band's lead
  bumps: 14,
  // leafy bumps of the front
  fall: 1,
  // falling leaves behind the front (0 = none)
  vine: 1,
  // strength of the vine on the outline (0 = none)
  vineWidth: 2.5
  // thickness of its stem
};
var clamp = (x, a, b) => Math.min(Math.max(x, a), b);
var vine = Object.freeze({
  name: "vine",
  preset: Object.freeze({ ...PRESET }),
  tune(c, o) {
    const k = c.k, i = Math.max(0, o.intensity ?? 1);
    const v = (key) => o[key] ?? VINE[key];
    c.leaf = Math.max(v("leaf") * clamp(Math.sqrt(k), 0.55, 1.4), 6);
    c.zone = v("zone");
    c.bumps = v("bumps") * k * i;
    c.fall = clamp(v("fall"), 0, 3);
    c.vine = Math.max(v("vine"), 0);
    c.vineWidth = Math.max(v("vineWidth") * clamp(k, 0.6, 1.4), 1);
  },
  shader: Object.freeze({ key: "vine", chunk: VINE_WAVE, dots: VINE_DOTS }),
  uniforms: (c) => ({
    r: c.leaf,
    bO: c.zone,
    cz: c.fall,
    cB: c.vine,
    av: c.vineWidth,
    ei: c.bumps,
    cm: 1 / Math.max(c.rimStrength, 0.05)
  })
});
export {
  VINE,
  vine
};
