/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/effects/glass.js
var GLASS_WAVE = `
uniform float ec,eb,dz,dy,ed; float x(vec2 Q,vec2 c){return 0.0;} vec4 cS(vec2 c,vec2 u,float aI){return mix(G(I,k,c,u),G(J,l,c,u),smoothstep(-1.5,1.5,aI));} vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY){ float b=clamp(0.5 - w*(U.x/A.x),0.0,1.0); float ae=dz*0.5,ad=(f + ae)/ae; if(b<=0.0||!e||i<0.001||abs(ad)>=1.0)return j; vec2 aE=am(c).n; float C=sqrt(1.0 - ad*ad),dI=ad/max(C,0.3),ac=min(i*1.5,1.0); vec2 cL=aE*(ec*dI*ac),dM=aE*(eb*dI*ac); float cb=f - dot(cL,aE); vec4 t=cS(c,c - cL - dM,cb - dot(dM,aE)),as=cS(c,c - cL,cb),aa=cS(c,c - cL + dM,cb + dot(dM,aE)); vec4 bA=vec4(t.r,as.g,aa.b,max(max(t.a,as.a),aa.a)); bA +=j*(1.0 - bA.a); float ak=(R?atan(P.y,P.x)/ay:P.x*0.003/V)+ a*0.08; vec3 bI=d(m(ak + ad*0.15)); bA.rgb=mix(bA.rgb,bA.rgb*bI,ed*C); float bH=exp(-pow((ad + 0.42)/0.11,2.0))*(0.75 + 0.25*sin(ak*40.0 + a*2.0))+ 0.45*exp(-pow((ad - 0.55)/0.08,2.0)); float fg=pow(1.0 - C,3.0); float gy=clamp((bH + fg*0.8)*dy,0.0,1.0)*bA.a; bA=vec4(mix(bA.rgb,mix(bI,vec3(1.0),0.75)*bA.a,gy),bA.a); return mix(j,bA,smoothstep(1.0,0.85,abs(ad))*ac*b); }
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
  uniforms: (c) => ({ ec: c.refraction, eb: c.dispersion, dz: c.thickness, dy: c.shine, ed: c.tint })
});
export {
  GLASS,
  glass
};
