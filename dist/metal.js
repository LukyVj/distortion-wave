/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/effects/metal.js
var METAL_WAVE = `
uniform float bi,eQ,cV,dx,cx; float x(vec2 Q,vec2 c){ if(!e)return 0.0; float C=R?atan(Q.y,Q.x)*2.0:Q.x/(80.0*V); return eQ*(0.6*sin(C*1.3 + a*2.1)+ 0.4*sin(C*2.9 - a*2.7 + 1.3)); } vec3 fw(vec3 t,float bk){ float fI=-t.y; vec3 bX=mix(vec3(0.62,0.66,0.74),d(m(bk)),0.35); vec3 v=mix(vec3(0.05,0.055,0.07),bX,smoothstep(-0.25,0.35,fI)); v +=vec3(1.0)*exp(-pow((fI - 0.05)/0.07,2.0))*0.9; v +=vec3(0.9)*exp(-pow((fI - 0.75)/0.12,2.0))*0.5; return v; } vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY){ float b=clamp(0.5 - w*(U.x/A.x),0.0,1.0); float ae=bi*0.5,ad=(f + ae*0.9)/ae; if(b<=0.0||!e||i<0.001||abs(ad)>=1.0)return j; vec2 aE=am(c).n; float ac=min(i*1.5,1.0),C=sqrt(1.0 - ad*ad); float ga=R?atan(P.y,P.x)*9.0:P.x*0.07/V; float f4=0.6*sin(ga + a*3.0)+ 0.4*sin(ga*2.3 - a*2.1 + ad*2.0); vec3 gD=normalize(vec3(aE*ad + vec2(-aE.y,aE.x)*f4*cV*0.3,C)); vec3 aG=reflect(vec3(0.0,0.0,-1.0),gD); float ak=(R?atan(P.y,P.x)/ay:P.x*0.002/V)+ a*0.05; vec3 g=fw(aG,ak); vec2 u=c + aG.xy*bi*0.6; vec4 bc=mix(G(I,k,c,u),G(J,l,c,u),step(0.0,f + dot(aG.xy,aE)*bi*0.6)); g=mix(g,bc.rgb/max(bc.a,1e-3),cx*bc.a*(0.4 + 0.6*C)); vec3 ar=normalize(vec3(-0.35,-0.6,0.72)); g +=pow(max(dot(gD,ar),0.0),60.0)*dx*1.4; g*=mix(0.35,1.0,smoothstep(0.0,0.45,C)); float O=smoothstep(1.0,0.86,abs(ad))*ac*b; return vec4(clamp(g,0.0,1.0)*O,O)+ j*(1.0 - O); }
`;
var PRESET = { palette: ["#C9D6FF", "#F2F6FF", "#FFE3C2", "#B9F3FF", "#E3C9FF"], band: 0.25, rimStrength: 0.55 };
var METAL = {
  thickness: 46,
  // width of the metal bead
  wobble: 14,
  // slow liquid wobble of the front
  ripple: 0.6,
  // small ripples on the surface (0 = smooth)
  shine: 1,
  // strength of the specular highlight
  reflect: 0.35
  // how much of the content the metal mirrors (0 to 1)
};
var clamp = (x, a, b) => Math.min(Math.max(x, a), b);
var metal = Object.freeze({
  name: "metal",
  preset: Object.freeze({ ...PRESET }),
  tune(c, o) {
    const k = c.k, i = Math.max(0, o.intensity ?? 1);
    const v = (key) => o[key] ?? METAL[key];
    c.thickness = Math.max(v("thickness") * k, 10);
    c.wobble = v("wobble") * k * i;
    c.ripple = Math.max(v("ripple"), 0);
    c.shine = Math.max(v("shine"), 0);
    c.reflect = clamp(v("reflect"), 0, 1);
  },
  shader: Object.freeze({ key: "metal", chunk: METAL_WAVE }),
  uniforms: (c) => ({ bi: c.thickness, eQ: c.wobble, cV: c.ripple, dx: c.shine, cx: c.reflect })
});
export {
  METAL,
  metal
};
