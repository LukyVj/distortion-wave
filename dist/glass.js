/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/effects/glass.js
var GLASS_WAVE = `
uniform float d7,d6,dy,dx,d8; float u(vec2 W,vec2 c){return 0.0;} vec4 cQ(vec2 c,vec2 C,float aw){return mix(F(H,l,c,C),F(I,m,c,C),smoothstep(-1.5,1.5,aw));} vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX){ float b=clamp(0.5 - z*(S.x/x.x),0.0,1.0); float az=dy*0.5,ac=(f + az)/az; if(b<=0.0||!e||j<0.001||abs(ac)>=1.0)return k; vec2 aT=an(c).n; float A=sqrt(1.0 - ac*ac),dE=ac/max(A,0.3),aa=min(j*1.5,1.0); vec2 cJ=aT*(d7*dE*aa),dI=aT*(d6*dE*aa); float b6=f - dot(cJ,aT); vec4 s=cQ(c,c - cJ - dI,b6 - dot(dI,aT)),as=cQ(c,c - cJ,b6),Z=cQ(c,c - cJ + dI,b6 + dot(dI,aT)); vec4 bA=vec4(s.r,as.g,Z.b,max(max(s.a,as.a),Z.a)); bA +=k*(1.0 - bA.a); float al=(O?atan(N.y,N.x)/ay:N.x*0.003/U)+ a*0.08; vec3 bG=d(i(al + ac*0.15)); bA.rgb=mix(bA.rgb,bA.rgb*bG,d8*A); float dU=exp(-pow((ac + 0.42)/0.11,2.0))*(0.75 + 0.25*sin(al*40.0 + a*2.0))+ 0.45*exp(-pow((ac - 0.55)/0.08,2.0)); float fd=pow(1.0 - A,3.0); float gp=clamp((dU + fd*0.8)*dx,0.0,1.0)*bA.a; bA=vec4(mix(bA.rgb,mix(bG,vec3(1.0),0.75)*bA.a,gp),bA.a); return mix(k,bA,smoothstep(1.0,0.85,abs(ac))*aa*b); }
`;
var PRESET = { palette: ["#DFF6FF", "#9FDCFF", "#C9B8FF", "#FFFFFF", "#B8FFF0"], band: 0.3, rimStrength: 0.55 };
var GLASS = {
  thickness: 90,
  // width of the slab behind the front
  refraction: 26,
  // how far the slab bends what's under it
  dispersion: 5,
  // RGB split at the slab's slopes
  shine: 1,
  // strength of the highlights (0 = none)
  tint: 0.25
  // palette tint of the glass (0 = clear)
};
var glass = Object.freeze({
  name: "glass",
  preset: Object.freeze({ ...PRESET }),
  tune(c, o) {
    const k = c.k, i = Math.max(0, o.intensity ?? 1);
    const v = (key) => o[key] ?? GLASS[key];
    c.thickness = Math.max(v("thickness") * k, 14);
    c.refraction = v("refraction") * k * i;
    c.dispersion = v("dispersion") * Math.min(k, 1.2) * i;
    c.shine = v("shine");
    c.tint = v("tint");
  },
  shader: Object.freeze({ key: "glass", chunk: GLASS_WAVE }),
  uniforms: (c) => ({ d7: c.refraction, d6: c.dispersion, dy: c.thickness, dx: c.shine, d8: c.tint })
});
export {
  GLASS,
  glass
};
