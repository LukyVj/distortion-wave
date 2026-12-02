/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/effects/vine.js
var VINE_WAVE = `
uniform float r,eg,cw,cA,av,ed,ch; float P(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);} float dg(float ap,float aE){return aE*0.29*pow(max(sin(3.14159*pow(clamp(ap,0.0,1.0),0.72)),0.0),0.62);} float bP(vec2 aS,float aE){return max(abs(aS.x)- dg(aS.y/aE,aE),max(-aS.y,aS.y - aE));} vec3 em(float az){return d(i(az));} vec4 dh(vec2 aS,float aE,float az,float bz,float Q){ float aw=bP(aS,aE); float eW=max(abs(aS.x)- max(aE*0.016,Q*0.45),max(aS.y - aE*0.1,-aS.y - aE*0.14)); float y=clamp(0.5 - min(aw,eW)/Q,0.0,1.0); if(y<=0.0)return vec4(0.0); float ap=clamp(aS.y/aE,0.0,1.0),aU=max(dg(ap,aE),1e-3),cV=clamp(aS.x/aU,-1.0,1.0); vec3 bf=em(az),h=bf; h*=0.86 + 0.2*bz*smoothstep(-0.3,0.3,cV); h*=1.0 - 0.22*cV*cV; h*=0.9 + 0.2*ap; float dH=smoothstep(14.0,34.0,aE/Q); float fU=(1.0 - smoothstep(Q*0.4,Q*0.4 + aE*0.018,abs(aS.x)))*(1.0 - 0.7*ap); float a7=ap*6.5 - abs(cV)*1.6,ga=Q*6.5/aE; float fA=(1.0 - smoothstep(ga*0.4,ga*1.4,abs(fract(a7 + 0.5)- 0.5)))*smoothstep(0.08,0.25,abs(cV))*(1.0 - smoothstep(0.7,0.95,abs(cV)))*(1.0 - ap*0.6); vec3 ex=mix(bf,vec3(0.85,0.92,0.55),0.45); h=mix(h,ex,max(fU*0.8,fA*0.35*dH)); h*=0.68 + 0.32*smoothstep(0.0,max(Q*1.5,aE*0.035),-aw); h +=vec3(0.07,0.08,0.04)*smoothstep(0.55,0.0,length(vec2(cV + 0.4*bz,(ap - 0.45)*2.2))); if(eW<aw)h=mix(bf,vec3(0.32,0.36,0.16),0.5)*0.8; return vec4(h*y,y); } vec4 cD(vec2 c,vec2 b4,float aE,float T,float bz,float az,float Q){ mat2 bd=bT(T);float fJ=max(abs(bz),0.18); vec2 aS=bd*(c - b4);aS.x/=fJ;aS.y +=aE*0.5; vec4 aA=dh(aS,aE,az,sign(bz),Q); vec2 C=bd*(c - b4 - vec2(0.05,0.09)*aE);C.x/=fJ;C.y +=aE*0.5; float dR=clamp(0.5 - bP(C,aE)/(Q + aE*0.07),0.0,1.0)*0.3; return aA + vec4(0.0,0.0,0.0,dR)*(1.0 - aA.a); } vec4 bw(vec4 k,vec4 aA,float aa){aA*=aa;return aA + k*(1.0 - aA.a);} vec4 bO(vec2 c,float f,vec2 aT,float R,float o,float Q,float aY){ vec2 as=c/R,Z=floor(as - 0.5); vec4 aA[4];float eT[4]; for(int aC=0;aC<4;aC++){ vec2 X=Z + vec2(float(aC&1),float(aC>>1))+ aY; float az=P(X),aR=P(X + 4.7),b8=P(X + 9.1); vec2 b4=(X - aY + 0.5 +(vec2(aR,b8)- 0.5)*0.5)*R; float aW=f + dot(aT,b4 - c); float e7=aW>0.0?1.0 - aW/(o*0.35):1.0 - smoothstep(o*0.15,o*1.5,-aW); float ff=clamp(1.0 - aW/(o*0.35),0.0,1.0); eT[aC]=b8; aA[aC]=az<e7*0.9?cD(c,b4,R*(0.95 + 0.45*b8)*(0.45 + 0.55*ff),az*ay,0.75 + 0.25*aR,aR*0.85,Q):vec4(0.0); } for(int J=0;J<3;J++)for(int aC=0;aC<3 - J;aC++)if(eT[aC]>eT[aC + 1]){float ap=eT[aC];eT[aC]=eT[aC + 1];eT[aC + 1]=ap;vec4 ci=aA[aC];aA[aC]=aA[aC + 1];aA[aC + 1]=ci;} vec4 M=vec4(0.0); for(int aC=0;aC<4;aC++)M=aA[aC]+ M*(1.0 - aA[aC].a); return M; } float u(vec2 W,vec2 c){ if(!e)return 0.0; float A=(O?atan(W.y,W.x)*40.0*U:W.x)/max(r*1.6,1.0); return ed*(abs(sin(A + a*0.6))*0.7 + abs(sin(A*2.3 - a*0.4 + 1.7))*0.3); } vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX){ float ak=S.x/x.x,Q=1.0/ak; float b=clamp(0.5 - z*ak,0.0,1.0); if(!e||j<0.001)return k; float aa=min(j*1.5,1.0),o=max(p*eg,r*3.0); if(b>0.0){ vec2 aT=an(c).n; if(f<o*0.35 + r&&f>-o*1.5 - r){ k=bw(k,bO(c,f,aT,r*0.95,o,Q,0.0),aa*b); k=bw(k,bO(c + r*0.41,f,aT,r*0.8,o*0.8,Q,17.0),aa*b); } if(cw>0.0&&f<-o*0.2&&f>-D*1.4){ float ap=a,R=r*2.2; vec2 W=c - vec2(0.0,ap*46.0*U); vec2 X=floor(W/R); float az=P(X + 31.0),aR=P(X + 2.3),b8=P(X + 5.9); float aH=1.0 - clamp(-f/(D*1.4),0.0,1.0); if(az<cw*0.32*aH){ float dn=ap*(1.6 + aR)+ az*ay; vec2 b4=(X + 0.5)*R + vec2(sin(dn)*R*0.2,ap*46.0*U); float aE=r*(0.75 + 0.3*b8); k=bw(k,cD(c,b4,aE,az*ay + sin(dn)*0.9,cos(dn*1.3),mix(aR*0.8,0.98,0.35*b8),Q),aa*b); } } } if(cA>0.0&&K<0.5&&Y>0.0&&z>-av*6.0 - r*1.6){ float v=1.0 - smoothstep(-p*0.6,p*0.4,f); float ai=smoothstep(-n,n,f +(G - at)/aX); float bp=cA*min(Y*ch,1.0)*v*ai*b; if(bp>0.001){ float dP=2.0*(g.z + g.w),A=(atan(B.y/g.w,B.x/g.z)/ay + 0.5)*dP; float ep=av*(0.85 + 0.3*sin(A/(r*2.7))); float f7=sin(A/(r*1.3))*av*1.4 + sin(A/(r*0.55)+ 1.3)*av*0.4; float aw=z + av*2.5 + f7; float cI=aw + sin(A/(r*0.35))*ep*1.1; vec4 M=vec4(0.0); for(int aC=0;aC<2;aC++){ float b6=aC==0?cI:aw,gb=aC==0?ep*0.32:ep*0.5; float fH=clamp(gb - abs(b6)*1.0 + 0.5*Q,0.0,Q)/Q; float a7=clamp(b6/max(gb,1e-3),-1.0,1.0); vec3 dQ=vec3(0.24,0.33,0.13)*(0.55 + 0.55*sqrt(1.0 - a7*a7))+ vec3(0.05,0.05,0.02)*smoothstep(0.2,-0.6,a7); dQ*=0.9 + 0.1*sin(A*1.7 + b6); vec4 dq=vec4(dQ*fH,fH); M=dq + M*(1.0 - dq.a); } float dR=clamp(1.0 - abs(aw - ep*0.9)/(ep*1.4 + Q),0.0,1.0)*0.25; M=M + vec4(0.0,0.0,0.0,dR)*(1.0 - M.a); float c5=r*1.15,q=A/c5,go=floor(q); for(int aC=0;aC<2;aC++){ float J=go +(aC==0?(fract(q)<0.5?-1.0:1.0):0.0); float cp=P(vec2(J,3.0)); if(cp<0.12)continue; float dS=mod(J,2.0)*2.0 - 1.0; vec2 W=vec2(A -(J + 0.5)*c5,aw); float aE=r*(0.7 + 0.35*P(vec2(J,1.0))); float T=-0.55*dS - 0.25*(cp - 0.5); vec2 fr=bT(T)*vec2(W.x,-W.y); fr.y -=ep*0.4; vec4 ew=dh(fr,aE,P(vec2(J,2.0))*0.85,dS,Q); vec2 dT=fr - vec2(0.04,-0.07)*aE; float gq=clamp(0.5 - bP(dT,aE)/(Q + aE*0.07),0.0,1.0)*0.28; ew=ew + vec4(0.0,0.0,0.0,gq)*(1.0 - ew.a); M=M + ew*(1.0 - M.a); } k=bw(k,M,bp); } } return k; }
`;
var VINE_DOTS = `#version 300 es
precision highp float;in float ax;in float aD;in float aB;out vec4 k; void main(){ float T=ax*7.0 + aD*2.0,B=cos(T),A=sin(T),q=max(abs(cos(ax*9.0 + aD)),0.25); vec2 c=mat2(B,A,-A,B)*(gl_PointCoord - 0.5)*aB; float aE=aD*2.6,ap=c.y/aE + 0.5; c.x/=q; float aU=aE*0.29*pow(max(sin(3.14159*pow(clamp(ap,0.0,1.0),0.72)),0.0),0.62); float aw=max(abs(c.x)- aU,max(-ap,ap - 1.0)*aE); float y=clamp(0.5 - aw,0.0,1.0)*ax; vec3 as=mix(vec3(0.24,0.5,0.2),vec3(0.5,0.72,0.28),fract(aD*3.7)); as*=0.8 + 0.3*step(0.0,c.x*sign(cos(ax*9.0 + aD))); as=mix(as,vec3(0.8,0.88,0.55),(1.0 - smoothstep(0.3,0.9,abs(c.x)))*0.5); k=vec4(as*y,y); }`;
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
    eg: c.zone,
    cw: c.fall,
    cA: c.vine,
    av: c.vineWidth,
    ed: c.bumps,
    ch: 1 / Math.max(c.rimStrength, 0.05)
  })
});
export {
  VINE,
  vine
};
