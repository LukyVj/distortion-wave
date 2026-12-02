/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/effects/burn.js
var BURN_WAVE = `
uniform float ds,bV,cr,a8,bU,dt; float aO(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);} float cl(vec2 c){ vec2 J=floor(c),q=fract(c);q=q*q*(3.0 - 2.0*q); return mix(mix(aO(J),aO(J + vec2(1,0)),q.x),mix(aO(J + vec2(0,1)),aO(J + vec2(1,1)),q.x),q.y); } float e0(vec2 c){float A=0.0,T=0.5;for(int J=0;J<4;J++){A +=T*cl(c);c=c*2.07 + vec2(5.3,1.7);T*=0.5;}return A/0.9375;} float u(vec2 W,vec2 c){ if(!e)return 0.0; return(e0(c/bV + vec2(0.0,a*0.12))- 0.5)*2.0*ds; } vec3 aV(float ap){return vec3(smoothstep(0.0,0.45,ap),smoothstep(0.3,0.8,ap),smoothstep(0.65,1.0,ap));} vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX){ float b=clamp(0.5 - z*(S.x/x.x),0.0,1.0); if(b<=0.0||!e||j<0.001)return k; float aa=min(j*1.5,1.0),aT=cl(c/(bV*0.18)+ a*0.7); if(f>0.0&&f<cr){ float fG=pow(1.0 - f/cr,1.6)*(0.75 + 0.5*aT); k.rgb=mix(k.rgb,k.rgb*vec3(0.55,0.32,0.16),clamp(fG*1.6,0.0,1.0)*aa); k.rgb*=1.0 - smoothstep(0.45,0.95,fG)*0.92*aa; } if(f<0.0)k.rgb*=1.0 - dt*0.7*exp(f/(a8*2.5))*(0.6 + 0.4*aT)*aa; float dI=exp(-pow(f/a8,2.0))*(0.7 + 0.6*aT); float ap=clamp(dI,0.0,1.0); vec3 gn=mix(aV(ap),d(i(0.3 + aT*0.4 + a*0.1)),0.3*(1.0 - ap)); float dl=clamp(exp(-abs(f)/(a8*2.2))*0.6*(0.6 + 0.4*aT)*aa,0.0,1.0)*b; k=vec4(aV(0.42)*dl,dl*0.5)+ k*(1.0 - dl*0.5); float T=clamp(smoothstep(0.08,0.6,dI)*aa,0.0,1.0)*b; k=vec4(gn*T,T)+ k*(1.0 - T); if(bU>0.0&&f<a8&&f>-D){ float R=9.0*U + 4.0; vec2 as=(c + vec2(0.0,a*38.0*U))/R,X=floor(as),q=fract(as)- 0.5; float az=aO(X),aR=aO(X + 7.3); vec2 bl=(vec2(az,aR)- 0.5)*0.7 + vec2(0.12*sin(a*3.0 + az*9.0),0.0); float aw=length(q - bl)*R,s=0.8 + 1.5*aR; float fq=step(1.0 - bU*0.45*(1.0 - clamp(-f/D,0.0,1.0)),az); float cS=0.6 + 0.4*sin(a*12.0 + az*40.0); float cK=clamp(exp(-aw*aw/(s*s))*fq*cS*aa,0.0,1.0)*b; k=vec4(aV(0.45 + 0.3*aR)*cK,cK)+ k*(1.0 - cK); } return k; }
`;
var PRESET = { palette: "ember", band: 0.3, rimStrength: 0.6, hairWidth: 0 };
var BURN = {
  roughness: 32,
  // how ragged the burning edge is
  scale: 100,
  // one noise cell of the edge (smaller = more ragged)
  char: 70,
  // scorched zone ahead of the edge
  heat: 11,
  // width of the glowing edge
  embers: 1,
  // embers behind the edge (0 = none)
  smoke: 0.5
  // smoke behind the edge (0 = none)
};
var clamp = (x, a, b) => Math.min(Math.max(x, a), b);
var burn = Object.freeze({
  name: "burn",
  preset: Object.freeze({ ...PRESET }),
  tune(c, o) {
    const k = c.k, i = Math.max(0, o.intensity ?? 1);
    const v = (key) => o[key] ?? BURN[key];
    c.roughness = v("roughness") * k * i;
    c.scale = Math.max(v("scale") * k, 16);
    c.char = Math.max(v("char") * k, 6);
    c.heat = Math.max(v("heat") * clamp(k, 0.5, 1.4), 2);
    c.embers = clamp(v("embers"), 0, 3);
    c.smoke = clamp(v("smoke"), 0, 1);
  },
  shader: Object.freeze({ key: "burn", chunk: BURN_WAVE }),
  uniforms: (c) => ({ ds: c.roughness, bV: c.scale, cr: c.char, a8: c.heat, bU: c.embers, dt: c.smoke })
});
export {
  BURN,
  burn
};
