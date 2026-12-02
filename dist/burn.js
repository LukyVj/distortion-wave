/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/effects/burn.js
var BURN_WAVE = `
uniform float dt,bZ,cu,a8,bY,du; float aR(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);} float co(vec2 c){ vec2 D=floor(c),q=fract(c);q=q*q*(3.0 - 2.0*q); return mix(mix(aR(D),aR(D + vec2(1,0)),q.x),mix(aR(D + vec2(0,1)),aR(D + vec2(1,1)),q.x),q.y); } float e3(vec2 c){float C=0.0,O=0.5;for(int D=0;D<4;D++){C +=O*co(c);c=c*2.07 + vec2(5.3,1.7);O*=0.5;}return C/0.9375;} float x(vec2 Q,vec2 c){ if(!e)return 0.0; return(e3(c/bZ + vec2(0.0,a*0.12))- 0.5)*2.0*dt; } vec3 aX(float aw){return vec3(smoothstep(0.0,0.45,aw),smoothstep(0.3,0.8,aw),smoothstep(0.65,1.0,aw));} vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY){ float b=clamp(0.5 - w*(U.x/A.x),0.0,1.0); if(b<=0.0||!e||i<0.001)return j; float ac=min(i*1.5,1.0),aE=co(c/(bZ*0.18)+ a*0.7); if(f>0.0&&f<cu){ float fQ=pow(1.0 - f/cu,1.6)*(0.75 + 0.5*aE); j.rgb=mix(j.rgb,j.rgb*vec3(0.55,0.32,0.16),clamp(fQ*1.6,0.0,1.0)*ac); j.rgb*=1.0 - smoothstep(0.45,0.95,fQ)*0.92*ac; } if(f<0.0)j.rgb*=1.0 - du*0.7*exp(f/(a8*2.5))*(0.6 + 0.4*aE)*ac; float dM=exp(-pow(f/a8,2.0))*(0.7 + 0.6*aE); float aw=clamp(dM,0.0,1.0); vec3 gw=mix(aX(aw),d(m(0.3 + aE*0.4 + a*0.1)),0.3*(1.0 - aw)); float dl=clamp(exp(-abs(f)/(a8*2.2))*0.6*(0.6 + 0.4*aE)*ac,0.0,1.0)*b; j=vec4(aX(0.42)*dl,dl*0.5)+ j*(1.0 - dl*0.5); float O=clamp(smoothstep(0.08,0.6,dM)*ac,0.0,1.0)*b; j=vec4(gw*O,O)+ j*(1.0 - O); if(bY>0.0&&f<a8&&f>-S){ float T=9.0*V + 4.0; vec2 as=(c + vec2(0.0,a*38.0*V))/T,Y=floor(as),q=fract(as)- 0.5; float ae=aR(Y),aC=aR(Y + 7.3); vec2 bU=(vec2(ae,aC)- 0.5)*0.7 + vec2(0.12*sin(a*3.0 + ae*9.0),0.0); float aI=length(q - bU)*T,t=0.8 + 1.5*aC; float fu=step(1.0 - bY*0.45*(1.0 - clamp(-f/S,0.0,1.0)),ae); float cU=0.6 + 0.4*sin(a*12.0 + ae*40.0); float cM=clamp(exp(-aI*aI/(t*t))*fu*cU*ac,0.0,1.0)*b; j=vec4(aX(0.45 + 0.3*aC)*cM,cM)+ j*(1.0 - cM); } return j; }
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
  uniforms: (c) => ({ dt: c.roughness, bZ: c.scale, cu: c.char, a8: c.heat, bY: c.embers, du: c.smoke })
});
export {
  BURN,
  burn
};
