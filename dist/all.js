/*! distortion-wave · MIT © Lucas Bonomi · https://github.com/LukyVj/distortion-wave */

// src/capture.js
var HTML_NS = "http://www.w3.org/1999/xhtml";
var SVG_NS = "http://www.w3.org/2000/svg";
var XLINK_NS = "http://www.w3.org/1999/xlink";
var IGNORE_TAGS = /* @__PURE__ */ new Set(["script", "style", "link", "meta", "template", "noscript", "source", "track", "base", "title"]);
var URL_PROPS = /* @__PURE__ */ new Set(["background-image", "mask-image", "-webkit-mask-image", "border-image-source", "list-style-image"]);
var TRANSPARENT_PX = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
var skipProp = (p) => p.startsWith("--") || p.startsWith("transition") || p.startsWith("animation") || p === "cursor" || p === "will-change" || p === "view-transition-name" || p === "pointer-events";
var sandbox = null;
var defaultsCache = /* @__PURE__ */ new Map();
function sandboxDoc() {
  if (sandbox?.isConnected) return sandbox.contentDocument;
  sandbox = document.createElement("iframe");
  sandbox.setAttribute("aria-hidden", "true");
  sandbox.setAttribute("data-dw-ignore", "");
  sandbox.tabIndex = -1;
  sandbox.style.cssText = "position:fixed;left:-99999px;top:0;width:16px;height:16px;border:0;opacity:0;pointer-events:none";
  document.documentElement.appendChild(sandbox);
  const d = sandbox.contentDocument;
  d.open();
  d.write("<!doctype html><html><head></head><body></body></html>");
  d.close();
  return d;
}
function defaultsFor(el) {
  const svg = el.namespaceURI === SVG_NS;
  const key = (svg ? "svg:" : "") + el.localName + (el.localName === "input" ? ":" + (el.type || "text") : "");
  let d = defaultsCache.get(key);
  if (d) return d;
  const doc = sandboxDoc();
  const probe = svg ? doc.createElementNS(SVG_NS, el.localName) : doc.createElement(el.localName);
  if (el.localName === "input") try {
    probe.type = el.type;
  } catch {
  }
  doc.body.appendChild(probe);
  const cs = sandbox.contentWindow.getComputedStyle(probe);
  d = /* @__PURE__ */ new Map();
  for (let i = 0; i < cs.length; i++) d.set(cs[i], cs.getPropertyValue(cs[i]));
  probe.remove();
  defaultsCache.set(key, d);
  return d;
}
function styleText(cs, def, parentCS, isRoot, onUrl) {
  let out = "";
  for (let i = 0; i < cs.length; i++) {
    const p = cs[i];
    if (skipProp(p)) continue;
    const v = cs.getPropertyValue(p);
    if (!v) continue;
    if (v === def.get(p) && (isRoot || !parentCS || parentCS.getPropertyValue(p) === v)) continue;
    if (onUrl && URL_PROPS.has(p) && v.includes("url(")) onUrl(p, v);
    out += `${p}:${v};`;
  }
  return out;
}
var dataUrlCache = /* @__PURE__ */ new Map();
function fetchDataURL(url) {
  if (url.startsWith("data:")) return Promise.resolve(url);
  let p = dataUrlCache.get(url);
  if (!p) {
    p = fetch(url, { mode: "cors", credentials: "same-origin" }).then((r) => {
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      return r.blob();
    }).then((b) => new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => res(fr.result);
      fr.onerror = rej;
      fr.readAsDataURL(b);
    }));
    p.catch(() => dataUrlCache.delete(url));
    dataUrlCache.set(url, p);
  }
  return p;
}
async function inlineUrls(value) {
  const urls = [...value.matchAll(/url\((['"]?)(.*?)\1\)/g)].map((m) => m[2]).filter((u) => !u.startsWith("data:"));
  let out = value;
  for (const u of urls) {
    try {
      out = out.split(u).join(await fetchDataURL(new URL(u, document.baseURI).href));
    } catch {
    }
  }
  return out;
}
function drawableToDataURL(el) {
  if (el.localName === "canvas") return el.toDataURL();
  const c = document.createElement("canvas");
  c.width = el.videoWidth || el.clientWidth;
  c.height = el.videoHeight || el.clientHeight;
  c.getContext("2d").drawImage(el, 0, 0, c.width, c.height);
  return c.toDataURL();
}
async function inlineImage(img, url) {
  try {
    return await fetchDataURL(url);
  } catch {
  }
  try {
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    c.getContext("2d").drawImage(img, 0, 0);
    return c.toDataURL();
  } catch {
    return TRANSPARENT_PX;
  }
}
var fontKey = "";
var fontCss = null;
function embeddedFonts() {
  const faces = [...document.fonts].filter((f) => f.status === "loaded");
  const key = faces.map((f) => `${f.family}|${f.style}|${f.weight}|${f.unicodeRange}`).join(";");
  if (fontCss && key === fontKey) return fontCss;
  fontKey = key;
  fontCss = buildFontCss(faces);
  return fontCss;
}
async function buildFontCss(faces) {
  if (!faces.length) return "";
  const norm = (s) => String(s || "").replace(/["']/g, "").replace(/\s+/g, "").toLowerCase();
  const weightOk = (a, b) => {
    const n = (x) => {
      x = String(x || "400").trim().toLowerCase();
      return { normal: "400", bold: "700" }[x] || x;
    };
    a = n(a);
    b = n(b);
    return a === b || a.includes(" ") || b.includes(" ");
  };
  const wanted = (st) => faces.some((f) => norm(f.family) === norm(st.getPropertyValue("font-family")) && norm(f.style) === norm(st.getPropertyValue("font-style") || "normal") && weightOk(f.weight, st.getPropertyValue("font-weight") || "400") && norm(f.unicodeRange) === norm(st.getPropertyValue("unicode-range") || "U+0-10FFFF"));
  const rules = [];
  const walk = (list, base) => {
    for (const r of list) {
      if (r instanceof CSSFontFaceRule) rules.push([r, base]);
      else if (r instanceof CSSImportRule) {
        try {
          if (r.styleSheet) walk(r.styleSheet.cssRules, r.styleSheet.href || base);
        } catch {
        }
      } else if (r.cssRules) walk(r.cssRules, base);
    }
  };
  for (const sheet of [...document.styleSheets, ...document.adoptedStyleSheets || []]) {
    const base = sheet.href || document.baseURI;
    try {
      walk(sheet.cssRules, base);
    } catch {
      if (!sheet.href) continue;
      try {
        const txt = await (await fetch(sheet.href)).text();
        const s = new CSSStyleSheet();
        s.replaceSync(txt.replace(/@import[^;]+;/g, ""));
        walk(s.cssRules, sheet.href);
      } catch {
      }
    }
  }
  const out = [];
  for (const [r, base] of rules) {
    if (!wanted(r.style)) continue;
    const m = r.style.getPropertyValue("src").match(/url\((['"]?)(.*?)\1\)/);
    if (!m) continue;
    try {
      const data = await fetchDataURL(new URL(m[2], base).href);
      const desc = [...r.style].filter((p) => p !== "src").map((p) => `${p}:${r.style.getPropertyValue(p)};`).join("");
      out.push(`@font-face{${desc}src:url("${data}");}`);
    } catch {
    }
  }
  return out.join("\n");
}
function* composedChildren(node) {
  const root = node.shadowRoot || node;
  for (const ch of root.childNodes) {
    if (ch.nodeType === 1 && ch.localName === "slot") {
      const assigned = ch.assignedNodes({ flatten: true });
      if (assigned.length) {
        yield* assigned;
        continue;
      }
    }
    yield ch;
  }
}
var spanProbe = null;
function cloneTree(src, parentCS, isRoot, ctx) {
  if (src.nodeType === 3) return document.createTextNode(src.data);
  if (src.nodeType !== 1) return null;
  const tag = src.localName;
  if (IGNORE_TAGS.has(tag) || src.hasAttribute("data-dw-ignore")) return null;
  const cs = getComputedStyle(src);
  if (cs.display === "none") return null;
  let clone;
  if (tag === "canvas" || tag === "video") {
    clone = document.createElement("img");
    try {
      clone.setAttribute("src", drawableToDataURL(src));
    } catch {
      clone = document.createElement("div");
    }
  } else if (tag === "iframe" || tag === "embed" || tag === "object") {
    clone = document.createElement("div");
  } else {
    clone = src.cloneNode(false);
  }
  for (const a of [...clone.attributes]) {
    const n = a.name.toLowerCase();
    if (n.startsWith("on") || n === "srcset" || n === "sizes" || n === "loading" || n === "style" || n === "class") clone.removeAttribute(a.name);
  }
  if (tag === "img") {
    const url = src.currentSrc || src.src;
    clone.setAttribute("src", TRANSPARENT_PX);
    if (url) ctx.tasks.push(inlineImage(src, url).then((d) => clone.setAttribute("src", d)));
  }
  if (src.namespaceURI === SVG_NS && tag === "image") {
    const href = src.getAttribute("href") || src.getAttributeNS(XLINK_NS, "href");
    if (href && !href.startsWith("data:")) {
      clone.removeAttribute("href");
      clone.removeAttributeNS(XLINK_NS, "href");
      ctx.tasks.push(fetchDataURL(new URL(href, document.baseURI).href).then((d) => clone.setAttribute("href", d)).catch(() => {
      }));
    }
  }
  const urlProps = [];
  let st = styleText(cs, defaultsFor(src), parentCS, isRoot, (p, v) => urlProps.push([p, v]));
  if (isRoot) st += ctx.rootOverrides(cs);
  st += "transition:none;animation:none;";
  clone.setAttribute("style", st);
  for (const [p, v] of urlProps) ctx.tasks.push(inlineUrls(v).then((nv) => {
    if (nv !== v) clone.setAttribute("style", clone.getAttribute("style").replace(`${p}:${v};`, `${p}:${nv};`));
  }));
  if (src.namespaceURI === HTML_NS || !src.namespaceURI) {
    for (const ps of ["::before", "::after"]) {
      const pcs = getComputedStyle(src, ps);
      const content = pcs.getPropertyValue("content");
      if (!content || content === "none" || content === "normal") continue;
      const cls = "dw" + (ctx.n++).toString(36);
      clone.classList.add(cls);
      spanProbe ??= document.createElement("span");
      ctx.css += `.${cls}${ps}{${styleText(pcs, defaultsFor(spanProbe), cs, false, null)}}`;
    }
  }
  if (tag === "input") {
    if (src.type === "checkbox" || src.type === "radio") {
      if (src.checked) clone.setAttribute("checked", "");
      else clone.removeAttribute("checked");
    } else if (src.type === "password") clone.setAttribute("value", "\u2022".repeat(src.value.length));
    else if (src.type !== "file") clone.setAttribute("value", src.value);
  }
  if (tag === "textarea") {
    clone.textContent = src.value;
    return clone;
  }
  if (tag === "canvas" || tag === "video" || tag === "iframe" || tag === "embed" || tag === "object") return clone;
  for (const ch of composedChildren(src)) {
    const c = cloneTree(ch, cs, false, ctx);
    if (c) clone.appendChild(c);
  }
  if (tag === "select") [...clone.querySelectorAll("option")].forEach((o, i) => {
    if (i === src.selectedIndex) o.setAttribute("selected", "");
    else o.removeAttribute("selected");
  });
  return clone;
}
var escapeXml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
async function snapshotElement(el, { dpr = 1, clip = null, rootOpacity = null } = {}) {
  const t0 = performance.now();
  await document.fonts.ready;
  const r = el.getBoundingClientRect();
  const w = el.offsetWidth ?? r.width, h = el.offsetHeight ?? r.height;
  const c = clip ?? { x: 0, y: 0, w, h };
  const ctx = {
    tasks: [],
    css: "",
    n: 0,
    rootOverrides: (cs) => `margin:0!important;position:relative!important;inset:auto!important;float:none!important;transform:none!important;translate:none!important;rotate:none!important;scale:none!important;box-sizing:border-box!important;width:${w}px!important;height:${h}px!important;` + (cs.display.startsWith("inline") && cs.display !== "inline-block" && cs.display !== "inline-flex" && cs.display !== "inline-grid" ? "display:inline-block!important;" : "") + (rootOpacity != null ? `opacity:${rootOpacity}!important;` : "")
  };
  const clone = cloneTree(el, null, true, ctx);
  if (!clone) throw new Error("distortion-wave: element is not rendered (display:none?)");
  await Promise.all(ctx.tasks);
  const fonts = await embeddedFonts();
  const xml = new XMLSerializer().serializeToString(clone);
  const cw = Math.max(1, Math.round(c.w)), ch = Math.max(1, Math.round(c.h));
  const svg = `<svg xmlns="${SVG_NS}" width="${cw}" height="${ch}"><foreignObject x="0" y="0" width="${cw}" height="${ch}"><div xmlns="${HTML_NS}" style="position:relative;width:${cw}px;height:${ch}px;overflow:hidden;margin:0;padding:0"><style>${escapeXml(fonts + ctx.css)}</style><div style="position:absolute;left:${-c.x}px;top:${-c.y}px;width:${w}px;height:${h}px">${xml}</div></div></foreignObject></svg>`;
  const img = new Image();
  img.decoding = "async";
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(cw * dpr));
  canvas.height = Math.max(1, Math.round(ch * dpr));
  const g = canvas.getContext("2d", { willReadFrequently: false });
  g.drawImage(img, 0, 0, canvas.width, canvas.height);
  g.getImageData(0, 0, 1, 1);
  return { canvas, w: cw, h: ch, dpr, ms: performance.now() - t0, bytes: svg.length };
}

// src/core.js
var TAU = Math.PI * 2;
var clamp = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b);
var lerp = (a, b, t) => a + (b - a) * t;
var fract = (x) => x - Math.floor(x);
var smooth = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0 || 1e-6));
  return t * t * (3 - 2 * t);
};
function cubicBezier(x1, y1, x2, y2) {
  const b = (t, p1, p2) => {
    const u = 1 - t;
    return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t;
  };
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1;
    for (let i = 0; i < 22; i++) {
      const m = (lo + hi) / 2;
      if (b(m, x1, x2) < x) lo = m;
      else hi = m;
    }
    return b((lo + hi) / 2, y1, y2);
  };
}
var easeLaunch = cubicBezier(0.2, 1, 0.3, 1);
var easeClear = cubicBezier(0.45, 0, 0.55, 1);
function hexToOklab(hex) {
  const n = parseInt(hex.replace("#", ""), 16);
  const [r, g, b] = [n >> 16 & 255, n >> 8 & 255, n & 255].map((v) => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function colorAlpha(c) {
  if (!c || c === "transparent") return 0;
  const m = String(c).match(/\(([^)]*)\)/);
  if (!m) return 1;
  const parts = m[1].includes("/") ? [m[1].split("/")[1]] : m[1].split(",").length === 4 ? [m[1].split(",")[3]] : null;
  if (!parts) return 1;
  const v = parts[0].trim();
  return v.endsWith("%") ? parseFloat(v) / 100 : parseFloat(v);
}
function hasVisibleBox(cs) {
  if (colorAlpha(cs.backgroundColor) > 0.02) return true;
  if (cs.backgroundImage && cs.backgroundImage !== "none") return true;
  if (cs.boxShadow && cs.boxShadow !== "none") return true;
  return ["Top", "Right", "Bottom", "Left"].some((s) => parseFloat(cs[`border${s}Width`]) > 0 && cs[`border${s}Style`] !== "none" && cs[`border${s}Style`] !== "hidden" && colorAlpha(cs[`border${s}Color`]) > 0.02);
}
var PALETTES = {
  aurora: ["#FF4FD8", "#A35BFF", "#5B7CFF", "#38D9FF", "#FFD36B", "#FF7A5C"],
  ocean: ["#3A7BFF", "#2EE6D6", "#7C5CFF", "#1FB6FF", "#B8F2FF"],
  mint: ["#2BD67B", "#B6FF5C", "#1FC8A9", "#E8FFB0", "#3CE0C0"],
  ember: ["#FF5A3C", "#FFB23C", "#FF3C8E", "#FFE07A", "#FF7F50"],
  electric: ["#8FF7FF", "#3FA9FF", "#6B7CFF", "#C6FBFF"],
  pixel: ["#FF6B2C", "#FFA15E", "#FFE2C9", "#FF4F2E"]
};
var BASE = {
  type: "vertical",
  speed: 1,
  anticipation: 0.45,
  travel: 2.2,
  linger: -0.3,
  rimFade: 2.8,
  hairDelay: 0.45,
  hairFade: 2.8,
  pull: 22,
  inhale: 50,
  gatherGlow: 0.35,
  gatherDots: 1,
  amplitude: 32,
  lensWidth: 140,
  aberration: 0.75,
  swell: 20,
  blur: 18,
  blurNear: 6,
  blurAhead: 90,
  blurBehind: 230,
  lead: 120,
  tail: 280,
  band: 0.9,
  rimWidth: 14,
  rimSoftness: 320,
  rimStrength: 0.85,
  uneven: 1,
  hairWidth: 1.5,
  lean: 0.9,
  margin: 60,
  seam: 48,
  particles: 64,
  particleSize: 1.8,
  particleLife: 2.1,
  reach: 140,
  spread: 1,
  palette: "aurora"
};
var PRESETS = {
  vertical: BASE,
  horizontal: { ...BASE, type: "horizontal" },
  center: {
    ...BASE,
    type: "center",
    anticipation: 0.25,
    travel: 3.2,
    linger: -0.2,
    rimFade: 2.4,
    hairDelay: 0.9,
    pull: 14,
    inhale: 32,
    gatherGlow: 0.2,
    gatherDots: 0,
    amplitude: 20,
    lensWidth: 90,
    aberration: 0.35,
    swell: 13,
    blur: 11,
    blurAhead: 54,
    blurBehind: 140,
    lead: 80,
    tail: 180,
    band: 0.75,
    rimStrength: 0.7,
    rimSoftness: 200,
    particles: 90,
    particleLife: 3,
    reach: 90,
    spread: 0.65
  }
};
var PX_KEYS = [
  "pull",
  "inhale",
  "amplitude",
  "lensWidth",
  "swell",
  "blur",
  "blurNear",
  "blurAhead",
  "blurBehind",
  "lead",
  "tail",
  "rimWidth",
  "rimSoftness",
  "reach",
  "margin",
  "seam"
];
var T_KEYS = ["anticipation", "travel", "linger", "rimFade", "hairDelay", "hairFade", "particleLife"];
function scaleConfig(c, w, h) {
  const k = clamp(Math.sqrt(w * h) / 516, 0.12, 1.8);
  const ts = clamp(0.45 + 0.55 * Math.sqrt(k), 0.6, 1.15) / (c.speed || 1);
  const o = { ...c, k };
  for (const key of PX_KEYS) o[key] = c[key] * k;
  for (const key of T_KEYS) o[key] = c[key] * ts;
  o.blurNear = Math.max(o.blurNear, 1.2);
  o.blur = Math.max(o.blur, o.blurNear);
  o.rimWidth = Math.max(o.rimWidth, 2.5);
  o.seam = Math.max(o.seam, 4);
  o.anticipation = Math.max(o.anticipation, 0.2 / (c.speed || 1));
  o.pull = Math.min(o.pull, Math.min(w, h) * 0.065);
  o.particles = Math.round(c.particles * clamp(k, 0.3, 1.5));
  o.particleSize = c.particleSize * clamp(0.6 + 0.4 * k, 0.7, 1.3);
  return o;
}
var totalDuration = (c) => c.anticipation + Math.max(c.travel * 0.6, c.linger + c.rimFade, c.linger + c.hairDelay + c.hairFade, c.particleLife);
function retime(c, seconds) {
  const f = seconds / totalDuration(c);
  for (const key of T_KEYS) c[key] *= f;
  return c;
}
var EASINGS = { linear: [0, 0, 1, 1], ease: [0.25, 0.1, 0.25, 1], "ease-in": [0.42, 0, 1, 1], "ease-out": [0, 0, 0.58, 1], "ease-in-out": [0.42, 0, 0.58, 1] };
function parseEasing(e) {
  if (typeof e === "function") return e;
  let v = Array.isArray(e) ? e : EASINGS[e];
  if (!v && typeof e === "string") {
    const m = e.match(/cubic-bezier\(([^)]+)\)/);
    if (m) v = m[1].split(",").map(Number);
  }
  return v && v.length === 4 && v.every(Number.isFinite) ? cubicBezier(...v) : null;
}
var INTENSITY_KEYS = ["amplitude", "swell", "pull", "inhale", "aberration"];
function resolveConfig(preset, o, w, h) {
  const base = { ...preset };
  for (const k of Object.keys(o)) if (k in BASE && k !== "type" && k !== "particles" && o[k] != null) base[k] = o[k];
  if (o.particles === false) base.particles = 0;
  else if (typeof o.particles === "number") base.particles = o.particles;
  if (o.intensity != null) for (const k of INTENSITY_KEYS) base[k] *= Math.max(0, o.intensity);
  const c = scaleConfig(base, w, h);
  if (o.duration > 0) retime(c, o.duration / 1e3);
  c.ease = parseEasing(o.easing);
  return c;
}
function farthestCorner(ox, oy, tilt, squash, w, h) {
  const c = Math.cos(tilt), s = Math.sin(tilt);
  let best = 0;
  for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) {
    const dx = x - ox, dy = y - oy;
    best = Math.max(best, Math.hypot((c * dx + s * dy) * squash, -s * dx + c * dy));
  }
  return best;
}
function frameState(t, c, g) {
  const ring = c.type === "center", horiz = c.type === "horizontal";
  const T = totalDuration(c), time = clamp(t, 0, T);
  const fly = time - c.anticipation, pre = smooth(0, c.anticipation, time);
  const prog = clamp(fly / c.travel), e = (c.ease || easeLaunch)(prog);
  const s = g.src, cx = s.x + s.w / 2, cy = s.y + s.h / 2;
  const r0 = Math.max(Math.min(s.w, s.h) / 2, 1);
  const half = (horiz ? s.h : s.w) / 2, perp = (horiz ? s.w : s.h) / 2;
  const base = horiz ? Math.PI / 2 : 0, ax = Math.cos(base), ay = Math.sin(base);
  const dir = (g.w / 2 - cx) * Math.sin(base) + (g.h / 2 - cy) * -Math.cos(base) >= 0 ? 1 : -1;
  let lean = 0;
  if (!ring && g.touch) lean = clamp(((g.touch.x - cx) * ax + (g.touch.y - cy) * ay) / Math.max(half, 1), -1, 1) * c.lean;
  const settle = smooth(0, 0.45, e);
  const ox = cx + ax * lean * half * settle, oy = cy + ay * lean * half * settle;
  const tilt = base + dir * lean * 0.45 * settle;
  const squashMax = ring ? 1 : 1.4;
  const reach = farthestCorner(ox, oy, tilt, squashMax, g.w, g.h) + c.swell * squashMax + c.margin;
  const radius = fly < 0 ? r0 + c.inhale * (1 - pre) : r0 + (reach + c.margin * 1.6 - r0) * e;
  const fade = 1 - smooth(0.2, 0.55, prog);
  const lift = c.gatherGlow * 0.5;
  const energy = smooth(0, 0.05, prog) * fade;
  const covered = fly > 0 && radius - c.swell > reach;
  return {
    time,
    fly,
    pre,
    prog,
    moved: e,
    ring,
    dir,
    r0,
    half,
    perp,
    cx,
    cy,
    ox,
    oy,
    tilt,
    squash: lerp(1, squashMax, smooth(0, 0.5, e)),
    spine: ring ? 0 : Math.max(0, half - r0) * (1 - settle),
    lx: Math.cos(tilt),
    ly: Math.sin(tilt),
    fx: dir * Math.sin(tilt),
    fy: -dir * Math.cos(tilt),
    radius,
    swell: c.swell * smooth(0, 0.3, e),
    energy,
    pull: c.pull * pre * (1 - smooth(0, 0.22, fly)),
    glow: fly < 0 ? lift * pre : lerp(lift, 1, smooth(0, 0.07, prog)) * fade,
    clear: lerp(r0 - c.rimSoftness, reach + c.rimSoftness, easeClear((fly - c.linger) / c.rimFade)),
    hairClear: lerp(r0 - c.rimSoftness, reach + c.rimSoftness, easeClear((fly - c.linger - c.hairDelay) / c.hairFade)),
    rim: c.rimStrength * smooth(0, 0.1, prog) * (1 - smooth(0.9, 1, time / T)),
    hold: ring && g.hold ? r0 : 0,
    launched: fly > 0,
    covered,
    settled: covered && prog >= 0.55
    // no more lens or blur → the live DOM can take over
  };
}
function makeParticles(n, c) {
  return Array.from({ length: n }, (_, i) => {
    const h = (k) => fract((i + 1) * k);
    return {
      col: h(0.6180339887) * 2 - 1,
      gy: h(0.7071067812),
      head: h(0.1618033989) * TAU,
      pace: 0.4 + 0.65 * Math.sqrt(h(0.7548776662)),
      drift: 12 + 45 * h(0.569840291),
      sway: 3 + 10 * h(0.4142135624),
      swayHz: 2 + 3 * h(0.7320508076),
      tw: 7 + 10 * h(0.2360679775),
      ph: h(0.3819660113) * TAU,
      hop: h(0.5497004779),
      life: c.particleLife * (0.45 + 0.55 * h(0.6457513111)),
      size: c.particleSize * (0.55 + 0.45 * h(0.8774) ** 2),
      bright: 0.35 + 0.65 * h(0.6055512755)
    };
  });
}
function particleAt(P, s, c) {
  const tw = 0.75 + 0.25 * Math.sin(s.time * P.tw + P.ph), k = c.k;
  if (!s.launched) {
    if (!c.gatherDots) return null;
    const cyc = s.time / 0.32 + P.hop, f = fract(cyc);
    const a2 = smooth(0, 0.3, f) * (1 - smooth(0.6, 1, f)) * P.bright * tw * smooth(0, c.anticipation * 0.35, s.time) * (1 - smooth(c.anticipation * 0.75, c.anticipation, s.time));
    const fall = c.reach * (1 - f * f);
    if (s.ring) {
      const ang = P.head + Math.floor(cyc) * 2.399963;
      const rr = s.r0 + 12 * k + fall;
      return { x: s.cx + Math.cos(ang) * rr, y: s.cy + Math.sin(ang) * rr, a: a2 };
    }
    const lat2 = P.col * (s.half + 16 * k) * (1 - 0.35 * (1 - f)), fwd2 = s.perp + 10 * k + fall * (0.45 + 0.55 * P.gy);
    return { x: s.cx + s.lx * lat2 + s.fx * fwd2, y: s.cy + s.ly * lat2 + s.fy * fwd2, a: a2 };
  }
  const fly = s.fly;
  const a = (1 - smooth(P.life * 0.55, P.life, fly)) * P.bright * tw * smooth(0, 0.08, fly);
  const sway = P.sway * Math.max(k, 0.3) * Math.sin(P.swayHz * fly + P.ph) * Math.min(fly / 0.25, 1);
  const travel = (s.radius - s.r0) * P.pace * c.spread;
  if (s.ring) {
    const rr = s.r0 + travel + P.drift * k * fly, co = Math.cos(P.head), si = Math.sin(P.head);
    return { x: s.ox + co * rr - si * sway, y: s.oy + si * rr + co * sway, a };
  }
  const lat = P.col * s.half * (1 + 0.25 * s.moved * P.pace) + sway;
  const fwd = (s.r0 + travel) * (1 - 0.3 * P.col * P.col) + P.drift * k * fly;
  return { x: s.ox + s.lx * lat + s.fx * fwd, y: s.oy + s.ly * lat + s.fy * fwd, a };
}

// src/gl.js
var VS_FULL = `#version 300 es
out vec2 cG; void main(){vec2 c=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));cG=c;gl_Position=vec4(c*2.0 - 1.0,0.0,1.0);}`;
function program(gl, vs, fs) {
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "compile");
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
  const locs = /* @__PURE__ */ new Map();
  return { p, u: (n) => {
    if (!locs.has(n)) locs.set(n, gl.getUniformLocation(p, n));
    return locs.get(n);
  } };
}

// src/renderer.js
var FS_COPY = `#version 300 es
precision highp float;in vec2 cG;uniform sampler2D cW;uniform float fF;out vec4 j; void main(){j=textureLod(cW,cG,fF);}`;
var FS_BLUR = `#version 300 es
precision highp float;in vec2 cG;uniform sampler2D cW;uniform vec2 eT;uniform float bN;out vec4 j; void main(){ float aG=min(ceil(bN*3.0),32.0);vec4 N=vec4(0.0);float gh=0.0; for(int D=-32;D<=32;D++){float cd=float(D);if(abs(cd)>aG)continue; float aW=exp(-0.5*cd*cd/(bN*bN));N +=textureLod(cW,cG + eT*cd,0.0)*aW;gh +=aW;} j=N/gh; }`;
var FS_MAIN = `#version 300 es
precision highp float;precision highp int; uniform vec2 A,U; uniform sampler2D J,bt,bb,I,bs,ba; uniform vec4 l,k,h,L; uniform int aT; uniform bool eM; uniform float eN,K; uniform bool e,R; uniform vec2 b5; uniform float df,ef,H,b6,a,eg,b0,eS,i,Z,au,ck,cl,V,de; uniform float fE,d7,d2,a0,aN,cj,bT; uniform float p,S,eL,dd,n,dA,cw; uniform vec3 a1[8];uniform int ao; out vec4 aj; const float ay=6.28318530718;
#ifdef FX
float x(vec2 Q,vec2 c); vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY);
#endif
mat2 bW(float O){float v=cos(O),C=sin(O);return mat2(v,C,-C,v);} float c3(vec2 c){return fract(52.9829189*fract(dot(c,vec2(0.06711056,0.00583715))));} float dQ(float ad){return fract(sin(ad*127.1)*43758.5453);} float cH(float ad){float D=floor(ad),q=fract(ad);return mix(dQ(D),dQ(D + 1.0),q*q*(3.0 - 2.0*q))*2.0 - 1.0;} float s(vec2 c,vec2 aa,vec4 t){ t.xy=(c.x>0.0)?t.xy:t.zw;t.x=(c.y>0.0)?t.x:t.y; vec2 Q=abs(c)- aa + t.x;return min(max(Q.x,Q.y),0.0)+ length(max(Q,0.0))- t.x; } struct a3{float d;vec2 n;vec2 q;float g;}; a3 am(vec2 c){ vec2 Q=bW(-df)*(c - b5);float fZ=Q.x*b6; vec2 cE=vec2(max(abs(fZ)- ef,0.0),Q.y);float ct=max(length(cE),1e-3); vec2 dP=vec2(cE.x*sign(Q.x)*b6,cE.y)/ct;float as=max(length(dP),1e-3); float cI; if(R){float O=atan(Q.y,Q.x);cI=0.5*sin(3.0*O + a*1.3)+ 0.3*sin(5.0*O - a*0.9 + 2.1)+ 0.2*sin(2.0*O + a*2.0);} else{float C=fZ*0.005/V;cI=0.7*cH(C + a*0.8)+ 0.3*cH(C*2.3 - a*1.1 + 5.0);} a3 q;q.d=(ct - H)/as + eg*cI;q.n=bW(df)*(dP/as);q.q=Q;q.g=as;
#ifdef FX
q.d +=x(Q,c);
#endif
return q; } vec2 dm(vec2 u){ vec2 a6=h.zw*0.5,v=u -(h.xy + a6); float aI=s(v,a6,L); if(aI<-2.0)return u; vec2 as=vec2(s(v + vec2(0.5,0.0),a6,L)- s(v - vec2(0.5,0.0),a6,L), s(v + vec2(0.0,0.5),a6,L)- s(v - vec2(0.0,0.5),a6,L)); return u - as/max(length(as),1e-4)*(aI + 2.0); } vec4 G(sampler2D C,vec4 aK,vec2 c,vec2 u){ vec2 Q=(c - aK.xy)/aK.zw; if(Q.x<0.0||Q.y<0.0||Q.x>1.0||Q.y>1.0)return vec4(0.0); if(u!=c&&K<0.5)u=dm(u); return textureLod(C,clamp((u - aK.xy)/aK.zw,0.0,1.0),0.0); } vec4 ab(sampler2D gA,sampler2D eF,sampler2D eG,vec4 aK,vec2 c,vec2 u,float aM,float aL){ vec4 v=G(gA,aK,c,u); if(aM>0.0)v=mix(v,G(eF,aK,c,u),aM); if(aL>0.0)v=mix(v,G(eG,aK,c,u),aL); return v; } vec4 bD(vec2 c,vec2 u,vec2 a7,float aM,float aL){ if(dot(a7,a7)<0.01)return ab(J,bt,bb,l,c,u,aM,aL); vec4 t=ab(J,bt,bb,l,c,u + a7,aM,aL),as=ab(J,bt,bb,l,c,u,aM,aL),aa=ab(J,bt,bb,l,c,u - a7,aM,aL); return vec4(t.r,as.g,aa.b,max(max(t.a,as.a),aa.a)); } vec4 bC(vec2 c,vec2 u,vec2 a7,float aM,float aL){ if(dot(a7,a7)<0.01)return ab(I,bs,ba,k,c,u,aM,aL); vec4 t=ab(I,bs,ba,k,c,u + a7,aM,aL),as=ab(I,bs,ba,k,c,u,aM,aL),aa=ab(I,bs,ba,k,c,u - a7,aM,aL); return vec4(t.r,as.g,aa.b,max(max(t.a,as.a),aa.a)); } vec3 m(float bk){ float ad=fract(bk)*float(ao);int D=min(int(floor(ad)),ao - 1);int aD=(D + 1)%ao; return mix(a1[D],a1[aD],smoothstep(0.0,1.0,fract(ad))); } vec3 d(vec3 v){ float az=v.x + 0.3963377774*v.y + 0.2158037573*v.z,bc=v.x - 0.1055613458*v.y - 0.0638541728*v.z,C=v.x - 0.0894841775*v.y - 1.2914855480*v.z; az=az*az*az;bc=bc*bc*bc;C=C*C*C; vec3 bE=clamp(vec3(4.0767416621*az - 3.3077115913*bc + 0.2309699292*C,-1.2684380046*az + 2.6097574011*bc - 0.3413193965*C,-0.0041960863*az - 0.7034186147*bc + 1.7076147010*C),0.0,1.0); return mix(12.92*bE,1.055*pow(bE,vec3(1.0/2.4))- 0.055,step(vec3(0.0031308),bE)); } 
/*@FX*/
 vec4 eZ(vec4 j,vec2 c,vec2 v,float w,a3 q){
#ifdef FX
j=F(j,c,v,w,q.d,q.q,q.g);
#endif
return j; } void main(){ vec2 c=vec2(gl_FragCoord.x,U.y - gl_FragCoord.y)*(A.x/U.x); float fc=(c3(gl_FragCoord.xy)- 0.5)/255.0; vec2 v=c -(h.xy + h.zw*0.5); float w=s(v,h.zw*0.5,L); float ch=clamp(0.5 - w*(U.x/A.x),0.0,1.0); float c0=eM?ch:1.0; if(aT==0||aT==2||aT==3){ vec4 O=G(J,l,c,c),aa=G(I,k,c,c); vec4 cE=(aT==0?O:aT==2?aa:mix(O,aa,eN))*c0; aj=vec4(cE.rgb + fc*cE.a,cE.a);return; } a3 q=am(c); vec2 t=c - b5;float dp=max(length(t),1.0); float cf=cl>0.0?smoothstep(cl*0.9,cl*1.8,dp):1.0; vec4 g=vec4(0.0); if(aT==1){ float ac=q.d/(d7*(q.d>0.0?0.8:1.6)); vec2 cZ=q.n*(b0*fE*exp(-ac*ac)*cf); vec2 dZ=(t/dp)*(eS*(dp/(dp + 60.0*V))*exp(-dp/(700.0*V))*cf); vec2 u=c - cZ + dZ; vec2 a7=(cZ*0.5 - dZ*exp(-dp/(240.0*V)))*d2; float fX=q.d/(q.d>0.0?cj:bT); float eY=b0*a0*exp(-fX*fX)*cf; float aM=smoothstep(0.0,aN,eY); float aL=a0>aN?smoothstep(aN,a0,eY):0.0; float bo=e?smoothstep(-de,de,q.d):1.0; if(bo>=0.999)g=bD(c,u,a7,aM,aL); else if(bo<=0.001)g=bC(c,u,a7,aM,aL); else g=mix(bC(c,u,a7,aM,aL),bD(c,u,a7,aM,aL),bo); float gn=mix(G(I,k,c,c).a,G(J,l,c,c).a,bo); g*=min(1.0,gn/max(g.a,1e-4))*c0; } if(K>0.5){ float eI=max(G(I,k,c,c).a,G(J,l,c,c).a); float cO=max(G(ba,k,c,c).a,G(bb,l,c,c).a); ch*=max(eI,smoothstep(0.02,0.5,cO)*0.8); } float ax=max(-w,0.0); float ak=q.q.x*0.0065/V,dG=atan(q.q.y,q.q.x); float eA=R?0.5 + 0.5*sin(2.0*dG + a*1.4)*cos(dG - a*0.6 + 0.8) :0.5 + 0.5*sin(ak*1.4 + a*1.3)*cos(ak*0.7 - a*0.6 + 0.8); float a4=0.0; if(i>0.0&&q.d<p){ if(q.d>=0.0){float ad=q.d/p;a4=exp(-4.5*ad*ad);} else{float ad=clamp(-q.d/(S*mix(0.55,1.35,eA)),0.0,1.0);a4=pow(1.0 - ad,2.4);} a4*=i*eL*cf; } float aH=atan(v.y/h.w,v.x/h.z); float ci=0.0,bq=0.0,bg=0.5; if(Z>0.0&&K<0.5&&ax<dd*4.5){ float eB=0.5*sin(aH*3.0 + a*0.7)+ 0.3*sin(aH*5.0 - a*1.2 + 2.0)+ 0.2*sin(aH*9.0 + a*2.3 + 4.0); float c8=max(1.0 + dA*0.55*eB,0.15); float fT=ax/(dd*c8); float y=1.0 - smoothstep(-p*0.6,p*0.4,q.d); float ai=smoothstep(-n,n,q.d +(H - au)/q.g); bg=0.5 + 0.5*sin(a*3.2 - aH*4.0); ci=exp(-fT*fT)*y*ai*Z*(0.72 + 0.28*bg); float ft=1.0 - smoothstep(cw*0.5,cw*0.5 + 0.8,ax); float cN=smoothstep(-n,n,q.d +(H - ck)/q.g); bq=ft*y*cN*Z*0.85*mix(0.55,1.0,smoothstep(0.2,1.4,c8)); } float O=(1.0 -(1.0 - a4)*(1.0 - ci))*ch; bq*=ch; if(O + bq<0.0005){aj=eZ(vec4(g.rgb + fc*g.a,g.a),c,v,w,q);return;} float fe=0.6 +(R?dG/ay:ak*0.22)+ a*0.12 + q.d*0.0016/V; vec3 at=m(fe); at.x +=0.10*exp(-pow((q.d - 28.0*V)/(48.0*V),2.0))- 0.12*exp(-pow((q.d + 90.0*V)/(70.0*V),2.0)); at.yz*=1.2; at=mix(at,vec3(0.985,0.0,0.0),0.65*exp(-pow((q.d + 6.0*V)/max(24.0*V,3.0),2.0))); vec3 bF=m(aH/ay + a*0.25 + ax*0.0012/V);bF.yz*=1.1; at=mix(at,bF,ci/(ci + a4 + 1e-4)); float cM=clamp(O,0.0,1.0); vec4 j=vec4(d(at)*cM,cM)+ g*(1.0 - cM); float fj=clamp(bq,0.0,1.0); j=vec4(mix(d(bF),vec3(1.0),0.6 + 0.35*bg)*fj,fj)+ j*(1.0 - fj); aj=eZ(vec4(j.rgb + fc*2.0*j.a,j.a),c,v,w,q); }`;
var VS_DOTS = `#version 300 es
layout(location=0)in vec4 bw;uniform vec2 A;uniform float bL;out float aF;out float aQ;out float aA; void main(){gl_Position=vec4(bw.x/A.x*2.0 - 1.0,1.0 - bw.y/A.y*2.0,0.0,1.0); aA=ceil((bw.z + 1.0)*bL)+ 2.0;gl_PointSize=aA;aQ=bw.z*0.5*bL;aF=bw.w;}`;
var FS_DOTS = `#version 300 es
precision highp float;in float aF;in float aQ;in float aA;out vec4 j; void main(){float t=length(gl_PointCoord - 0.5)*aA;float B=clamp(aQ - t + 0.5,0.0,1.0);j=vec4(vec3(B*aF),B*aF);}`;
var FS_DOTS_SQUARE = `#version 300 es
precision highp float;in float aF;in float aQ;in float aA;out vec4 j; void main(){vec2 aI=abs(gl_PointCoord - 0.5)*aA;float B=clamp(aQ - max(aI.x,aI.y)+ 0.5,0.0,1.0);j=vec4(vec3(B*aF),B*aF);}`;
var Renderer = class {
  constructor() {
    this.canvas = document.createElement("canvas");
    this.canvas.setAttribute("data-dw-ignore", "");
    this.canvas.setAttribute("aria-hidden", "true");
    this.canvas.style.cssText = "position:fixed;left:0;top:0;pointer-events:none;z-index:2147483000;contain:strict;";
    this.layers = {};
    this.pal = new Float32Array(24);
    this.palKey = "";
    this.ok = false;
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.ok = false;
    });
    const gl = this.canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false });
    if (!gl) return;
    this.gl = gl;
    this.main = program(gl, VS_FULL, FS_MAIN);
    this.blur = program(gl, VS_FULL, FS_BLUR);
    this.copy = program(gl, VS_FULL, FS_COPY);
    this.dots = program(gl, VS_DOTS, FS_DOTS);
    this.vao = gl.createVertexArray();
    this.dvao = gl.createVertexArray();
    this.dbuf = gl.createBuffer();
    this.dcap = 0;
    gl.bindVertexArray(this.dvao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.dbuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
    gl.bindVertexArray(null);
    this.maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    this.ok = true;
  }
  tex(w, h, src, mips = false) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  }
  target(w, h) {
    const gl = this.gl, tex = this.tex(w, h, null), fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb };
  }
  pass(prog, fb, w, h) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.viewport(0, 0, w, h);
    gl.useProgram(prog.p);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  blurred(sharp, w, h, sigma) {
    const gl = this.gl, scale = Math.max(1, Math.round(sigma / 4));
    const bw = Math.max(1, Math.round(w / scale)), bh = Math.max(1, Math.round(h / scale));
    const A = this.target(bw, bh), B = this.target(bw, bh);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, sharp);
    gl.useProgram(this.copy.p);
    gl.uniform1i(this.copy.u("cW"), 0);
    gl.uniform1f(this.copy.u("fF"), Math.log2(scale));
    this.pass(this.copy, A.fb, bw, bh);
    gl.useProgram(this.blur.p);
    gl.uniform1i(this.blur.u("cW"), 0);
    gl.uniform1f(this.blur.u("bN"), Math.max(sigma / scale, 0.01));
    gl.bindTexture(gl.TEXTURE_2D, A.tex);
    gl.uniform2f(this.blur.u("eT"), 1 / bw, 0);
    this.pass(this.blur, B.fb, bw, bh);
    gl.bindTexture(gl.TEXTURE_2D, B.tex);
    gl.uniform2f(this.blur.u("eT"), 0, 1 / bh);
    this.pass(this.blur, A.fb, bw, bh);
    gl.deleteFramebuffer(B.fb);
    gl.deleteTexture(B.tex);
    gl.deleteFramebuffer(A.fb);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return A.tex;
  }
  /** Builds sharp + 2 blur levels (once per capture, never per frame). */
  setLayer(name, src, sigmaNear, sigmaFar) {
    if (!this.ok) return;
    this.dropLayer(name);
    const sharp = this.tex(src.width, src.height, src, true);
    this.layers[name] = sigmaFar == null ? { sharp, near: sharp, far: sharp } : { sharp, near: this.blurred(sharp, src.width, src.height, sigmaNear), far: this.blurred(sharp, src.width, src.height, sigmaFar) };
  }
  dropLayer(name) {
    const L = this.layers[name];
    if (!L || !this.gl) return;
    for (const t of /* @__PURE__ */ new Set([L.sharp, L.near, L.far])) this.gl.deleteTexture(t);
    delete this.layers[name];
  }
  clear() {
    for (const n of Object.keys(this.layers)) this.dropLayer(n);
  }
  palette(prog, palette) {
    const gl = this.gl, cols = Array.isArray(palette) ? palette : PALETTES[palette] || PALETTES.aurora;
    const key = cols.join();
    if (this.palKey !== key) {
      this.palKey = key;
      this.pal.fill(0);
      cols.slice(0, 8).forEach((h, i) => this.pal.set(hexToOklab(h), i * 3));
    }
    gl.uniform3fv(prog.u("a1[0]"), this.pal);
    gl.uniform1i(prog.u("ao"), Math.min(cols.length, 8));
  }
  /** shape: none (round), 'square', or an effect's own fragment shader for the sparks (vA, vR, vPt in, o out). */
  drawDots(f, shape) {
    if (!(f.dotCount > 0)) return;
    const gl = this.gl, d = shape ? (this.dotShapes ||= {})[shape] ||= program(gl, VS_DOTS, shape === "square" ? FS_DOTS_SQUARE : shape) : this.dots;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(d.p);
    gl.uniform2f(d.u("A"), f.w, f.h);
    gl.uniform1f(d.u("bL"), f.dpr);
    gl.bindVertexArray(this.dvao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.dbuf);
    if (this.dcap < f.dots.length) {
      gl.bufferData(gl.ARRAY_BUFFER, f.dots.byteLength, gl.DYNAMIC_DRAW);
      this.dcap = f.dots.length;
    }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, f.dots, 0, f.dotCount * 4);
    gl.drawArrays(gl.POINTS, 0, f.dotCount);
    gl.disable(gl.BLEND);
  }
  /** variant: { key, chunk, uniforms } from an effect: the wave shader compiled with that effect's GLSL. */
  shader(variant) {
    if (!variant) return this.main;
    this.variants ||= {};
    return this.variants[variant.key] ||= program(
      this.gl,
      VS_FULL,
      FS_MAIN.replace("#version 300 es", "#version 300 es\n#define FX").replace("/*@FX*/", () => variant.chunk)
    );
  }
  render(f, variant) {
    if (!this.ok) return;
    const gl = this.gl, W = this.canvas.width, H = this.canvas.height, m = this.shader(variant), u = m.u;
    const old = this.layers.old || this.layers.new, nxt = this.layers.new || this.layers.old;
    if (!old) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.disable(gl.BLEND);
    gl.useProgram(m.p);
    [["J", old.sharp], ["bt", old.near], ["bb", old.far], ["I", nxt.sharp], ["bs", nxt.near], ["ba", nxt.far]].forEach(([n, t], i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1i(u(n), i);
    });
    const R = f.rects, v4 = (n, r) => gl.uniform4f(u(n), r.x, r.y, r.w, r.h);
    gl.uniform2f(u("A"), f.w, f.h);
    gl.uniform2f(u("U"), W, H);
    v4("l", R.old);
    v4("k", R.new || R.old);
    v4("h", R.shape);
    gl.uniform4f(u("L"), R.radii.br, R.radii.tr, R.radii.bl, R.radii.tl);
    gl.uniform1i(u("aT"), f.mode);
    gl.uniform1f(u("eN"), f.fade || 0);
    gl.uniform1f(u("K"), R.boxless ? 1 : 0);
    gl.uniform1i(u("eM"), R.clipped ? 1 : 0);
    const s = f.s, c = f.cfg;
    if (s) {
      gl.uniform1i(u("e"), s.launched ? 1 : 0);
      gl.uniform1i(u("R"), s.ring ? 1 : 0);
      gl.uniform2f(u("b5"), s.ox, s.oy);
      const fl = {
        df: s.tilt,
        ef: s.spine,
        H: s.radius,
        b6: s.squash,
        a: s.time,
        eg: s.swell,
        b0: s.energy,
        eS: s.pull,
        i: s.glow,
        Z: s.rim,
        au: s.clear,
        ck: s.hairClear,
        cl: s.hold,
        V: c.k,
        de: c.seam,
        fE: c.amplitude,
        d7: c.lensWidth,
        d2: c.aberration,
        a0: c.blur,
        aN: c.blurNear,
        cj: c.blurAhead,
        bT: c.blurBehind,
        p: c.lead,
        S: c.tail,
        eL: c.band,
        dd: c.rimWidth,
        n: c.rimSoftness,
        dA: c.uneven,
        cw: c.hairWidth
      };
      for (const k in fl) gl.uniform1f(u(k), fl[k]);
      this.palette(m, c.palette);
      if (variant?.uniforms) for (const k in variant.uniforms) gl.uniform1f(u(k), variant.uniforms[k]);
    }
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.drawDots(f, variant?.dots);
    gl.bindVertexArray(null);
  }
};
var pool = [];
var alive = 0;
var MAX_CONTEXTS = 4;
function acquire() {
  while (pool.length) {
    const r = pool.pop();
    if (r.ok) return r;
    alive--;
  }
  if (alive >= MAX_CONTEXTS) return null;
  try {
    const r = new Renderer();
    if (!r.ok) return null;
    alive++;
    return r;
  } catch (e) {
    console.warn("[distortion-wave]", e);
    return null;
  }
}
function release(r) {
  r.clear();
  r.canvas.remove();
  if (r.ok) pool.push(r);
  else alive--;
}
function warmupWave() {
  const r = acquire();
  if (r) release(r);
  return !!r;
}

// src/focus.js
var FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[contenteditable="true"],[tabindex]:not([tabindex="-1"])';
function captureFocus(root) {
  const el = document.activeElement;
  if (!el || el === document.body || !root.contains(el)) return null;
  const path = [];
  for (let n = el; n && n !== root; n = n.parentElement) path.unshift([...n.parentElement.children].indexOf(n));
  const sel = "selectionStart" in el ? (() => {
    try {
      return [el.selectionStart, el.selectionEnd];
    } catch {
      return null;
    }
  })() : null;
  return {
    el,
    id: el.id,
    key: el.getAttribute("data-focus-key") || el.getAttribute("name"),
    tag: el.localName,
    path,
    order: [...root.querySelectorAll(FOCUSABLE)].indexOf(el),
    sel
  };
}
function restoreFocus(info, root) {
  if (!info || info.el.isConnected) return;
  const now = document.activeElement;
  if (now && now !== document.body && now !== document.documentElement) return;
  let c = null;
  if (info.id) c = root.querySelector("#" + CSS.escape(info.id));
  if (!c && info.key) c = root.querySelector(`[data-focus-key="${CSS.escape(info.key)}"],[name="${CSS.escape(info.key)}"]`);
  if (!c) {
    let n = root;
    for (const i of info.path) n = n?.children[i];
    if (n && n !== root && n.localName === info.tag && n.matches(FOCUSABLE)) c = n;
  }
  if (!c && info.order >= 0) {
    const f = root.querySelectorAll(FOCUSABLE);
    c = f[Math.min(info.order, f.length - 1)] || null;
  }
  if (!c && root.matches(FOCUSABLE)) c = root;
  if (!c) return;
  c.focus({ preventScroll: true });
  if (info.sel && typeof c.setSelectionRange === "function") try {
    c.setSelectionRange(info.sel[0], info.sel[1]);
  } catch {
  }
}

// src/index.js
var fit = (side, a, b) => a + b > 0 ? side / (a + b) : Infinity;
function parseRadii(cs, w, h) {
  const one = (v, side) => {
    const t = String(v).trim().split(/\s+/)[0];
    const n = parseFloat(t) || 0;
    return t.endsWith("%") ? n / 100 * side : n;
  };
  let tl = one(cs.borderTopLeftRadius, w), tr = one(cs.borderTopRightRadius, w), br = one(cs.borderBottomRightRadius, w), bl = one(cs.borderBottomLeftRadius, w);
  const f = Math.min(1, fit(w, tl, tr), fit(w, bl, br), fit(h, tl, bl), fit(h, tr, br));
  return { tl: tl * f, tr: tr * f, br: br * f, bl: bl * f };
}
function clippedShape(el, rect, radii) {
  let x0 = rect.left, y0 = rect.top, x1 = rect.right, y1 = rect.bottom, changed = false;
  const r = { ...radii };
  for (let n = el, cs = getComputedStyle(el); n.parentElement && n.parentElement !== document.body; ) {
    if (cs.position === "fixed") break;
    n = n.parentElement;
    cs = getComputedStyle(n);
    const clips = cs.overflowX !== "visible" || cs.overflowY !== "visible" || /paint|strict|content/.test(cs.contain);
    if (!clips) continue;
    const b = n.getBoundingClientRect();
    const bl = parseFloat(cs.borderLeftWidth) || 0, bt = parseFloat(cs.borderTopWidth) || 0, br = parseFloat(cs.borderRightWidth) || 0, bb = parseFloat(cs.borderBottomWidth) || 0;
    const px0 = b.left + bl, py0 = b.top + bt, px1 = b.right - br, py1 = b.bottom - bb;
    if (px0 > x0 + 0.5 || py0 > y0 + 0.5 || px1 < x1 - 0.5 || py1 < y1 - 0.5) changed = true;
    x0 = Math.max(x0, px0);
    y0 = Math.max(y0, py0);
    x1 = Math.min(x1, px1);
    y1 = Math.min(y1, py1);
    const R = parseRadii(cs, b.width, b.height);
    const inner = { tl: Math.max(0, R.tl - Math.max(bl, bt)), tr: Math.max(0, R.tr - Math.max(br, bt)), br: Math.max(0, R.br - Math.max(br, bb)), bl: Math.max(0, R.bl - Math.max(bl, bb)) };
    const corner = (k, dx, dy) => {
      const v = inner[k] - Math.max(dx, dy);
      if (v > r[k] + 0.5) {
        r[k] = v;
        changed = true;
      }
    };
    corner("tl", x0 - px0, y0 - py0);
    corner("tr", px1 - x1, y0 - py0);
    corner("br", px1 - x1, py1 - y1);
    corner("bl", x0 - px0, py1 - y1);
  }
  const w = Math.max(x1 - x0, 0), h = Math.max(y1 - y0, 0);
  const f = Math.min(1, fit(w, r.tl, r.tr), fit(w, r.bl, r.br), fit(h, r.tl, r.bl), fit(h, r.tr, r.br));
  return { x: x0, y: y0, w, h, radii: { tl: r.tl * f, tr: r.tr * f, br: r.br * f, bl: r.bl * f }, clipped: changed };
}
function isFixed(el) {
  for (let n = el; n && n !== document.documentElement; n = n.parentElement) if (getComputedStyle(n).position === "fixed") return true;
  return false;
}
function measure(el) {
  const rect = el.getBoundingClientRect(), cs = getComputedStyle(el);
  const w = el.offsetWidth ?? rect.width, h = el.offsetHeight ?? rect.height;
  const x0 = Math.max(rect.left, 0), y0 = Math.max(rect.top, 0), x1 = Math.min(rect.right, innerWidth), y1 = Math.min(rect.bottom, innerHeight);
  const fixed = isFixed(el), sx = fixed ? 0 : scrollX, sy = fixed ? 0 : scrollY;
  const radii = parseRadii(cs, w, h), sh = clippedShape(el, rect, radii);
  return {
    w,
    h,
    fixed,
    opacity: cs.opacity,
    radii,
    boxless: !hasVisibleBox(cs),
    visible: x1 > x0 && y1 > y0,
    shape: { x: sh.x + sx, y: sh.y + sy, w: sh.w, h: sh.h },
    shapeRadii: sh.radii,
    clipped: sh.clipped,
    // what is actually visible
    clip: { x: x0 - rect.left, y: y0 - rect.top, w: x1 - x0, h: y1 - y0 },
    // visible part, element space
    page: { x: x0 + sx, y: y0 + sy, w: x1 - x0, h: y1 - y0 },
    // same, page space (scroll-stable)
    el: { x: rect.left + sx, y: rect.top + sy, w: rect.width, h: rect.height }
  };
}
var union = (a, b) => {
  const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
};
var rel = (r, o) => ({ x: r.x - o.x, y: r.y - o.y, w: r.w, h: r.h });
var nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
function deferred() {
  let res, rej;
  const p = new Promise((a, b) => {
    res = a;
    rej = b;
  });
  p.catch(() => {
  });
  return { p, res, rej };
}
function pickDpr(m, maxTex) {
  const area = Math.max(m.clip.w * m.clip.h, 1);
  return Math.max(0.5, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(42e5 / area), maxTex / Math.max(m.clip.w, m.clip.h, 1)));
}
var prepared = /* @__PURE__ */ new WeakMap();
function prepareWave(target) {
  if (prepared.get(target)?.pending) return prepared.get(target).pending;
  const m = measure(target);
  if (!m.visible) return Promise.resolve(null);
  const entry = { dirty: false, m, dpr: pickDpr(m, 8192), at: performance.now() };
  entry.mo = new MutationObserver(() => {
    entry.dirty = true;
  });
  entry.mo.observe(target, { subtree: true, childList: true, attributes: true, characterData: true });
  entry.pending = snapshotElement(target, { dpr: entry.dpr, clip: m.clip }).then((s) => entry.shot = s, () => null);
  prepared.set(target, entry);
  return entry.pending;
}
function takePrepared(target, m) {
  const e = prepared.get(target);
  if (!e) return null;
  prepared.delete(target);
  e.mo.disconnect();
  const same = (a, b) => Math.abs(a.x - b.x) < 0.5 && Math.abs(a.y - b.y) < 0.5 && Math.abs(a.w - b.w) < 0.5 && Math.abs(a.h - b.h) < 0.5;
  if (e.dirty || !e.shot || performance.now() - e.at > 8e3 || !same(e.m.page, m.page)) return null;
  return e.shot;
}
var WAVE = {
  name: "wave",
  resolve(o, m, tr) {
    const fx = tr.fx, base = { ...PRESETS[tr._variant(m)] || BASE, ...fx.preset || {} };
    const c = resolveConfig(base, o, m.clip.w, m.clip.h);
    fx.tune?.(c, o);
    return c;
  },
  render(r, f, fx) {
    r.render(f, fx.shader ? { key: fx.shader.key, chunk: fx.shader.chunk, dots: fx.shader.dots, uniforms: fx.uniforms?.(f.cfg, f.s) } : null);
  }
};
function effectOf(e) {
  if (e && typeof e === "object" && e.shader) return { ...WAVE, ...e, resolve: WAVE.resolve, render: WAVE.render };
  if (e && e !== "wave") console.warn(`[distortion-wave] unknown effect "${e}": import it from its entry, e.g. import { electric } from 'distortion-wave/electric'`);
  return WAVE;
}
var ACTIVE = /* @__PURE__ */ new WeakMap();
var DEFAULTS = { effect: "wave", variant: "auto", speed: 1, particles: true, reducedMotion: null, timeout: 3e3, preserveFocus: true };
var USER_DEFAULTS = {};
var merge = (...objs) => {
  const out = {};
  for (const o of objs) for (const k in o) if (o[k] !== void 0) out[k] = o[k];
  return out;
};
function setWaveDefaults(options) {
  USER_DEFAULTS = options ? merge(USER_DEFAULTS, options) : {};
  return { ...USER_DEFAULTS };
}
var WaveTransition = class {
  constructor(target, update, opts) {
    this.target = target;
    this.update = update || (() => {
    });
    this.o = merge(DEFAULTS, USER_DEFAULTS, opts);
    this._d = { ready: deferred(), update: deferred(), covered: deferred(), finished: deferred() };
    this.ready = this._d.ready.p;
    this.updateCallbackDone = this._d.update.p;
    this.covered = this._d.covered.p;
    this.finished = this._d.finished.p;
    this.metrics = {};
    this._updated = false;
    this._skipped = false;
    this._done = false;
    this._run().catch((err) => this._abort(err));
  }
  skip() {
    this._skipped = true;
    if (this._loopStarted) this._finish();
  }
  async _runUpdate() {
    if (this._updated) return this._updatePromise;
    this._updated = true;
    const focus = this.o.preserveFocus === false ? null : captureFocus(this.target);
    this._updatePromise = (async () => {
      await this.update();
      restoreFocus(focus, this.target);
    })();
    this._updatePromise.then(() => this._d.update.res(), (e) => this._d.update.rej(e));
    return this._updatePromise;
  }
  async _run() {
    const prev = ACTIVE.get(this.target);
    ACTIVE.set(this.target, this);
    if (prev) {
      prev.skip();
      await prev.finished;
    }
    const o = this.o, target = this.target;
    const reduced = o.reducedMotion ?? matchMedia("(prefers-reduced-motion: reduce)").matches;
    const before = measure(target);
    const r = before.visible && target !== document.body && target !== document.documentElement ? acquire() : null;
    this.r = r;
    if (!r || this._skipped) return this._plain();
    const dpr = pickDpr(before, r.maxTex);
    let t0 = performance.now();
    const oldShot = takePrepared(target, before) || await snapshotElement(target, { dpr: Math.min(dpr, 2), clip: before.clip });
    this.metrics.captureBefore = Math.round(performance.now() - t0);
    if (this._skipped) return this._plain();
    const fx = this.fx = effectOf(o.effect);
    const cfg = fx.resolve(o, before, this);
    this.cfg = cfg;
    this.before = before;
    this.dpr = oldShot.dpr;
    this.particles = makeParticles(cfg.particles, cfg);
    this.dots = new Float32Array(Math.max(this.particles.length, 1) * 4);
    this.origin = this._originPage(before);
    this.canvasPage = before.page;
    this.rects = { old: rel(before.page, this.canvasPage), new: null, shape: rel(before.shape, this.canvasPage), radii: before.shapeRadii, boxless: before.boxless, clipped: before.clipped };
    t0 = performance.now();
    const layer = (name, shot) => r.setLayer(name, shot.canvas, cfg.blurNear * this.dpr, cfg.blur * this.dpr);
    layer("old", oldShot);
    this.metrics.upload = Math.round(performance.now() - t0);
    this._mount();
    this._hide();
    this.mode = reduced ? 0 : 1;
    this.fadeOnly = reduced;
    this._d.ready.res();
    this._startLoop();
    await this._runUpdate();
    await nextFrame();
    for (const a of target.getAnimations?.({ subtree: true }) || []) if (a instanceof CSSTransition) try {
      a.finish();
    } catch {
    }
    await Promise.all([...target.querySelectorAll("img")].map((i) => i.decode?.().catch(() => {
    })));
    if (this._done) return;
    const after = measure(target);
    t0 = performance.now();
    const newShot = after.visible ? await snapshotElement(target, { dpr: this.dpr, clip: after.clip, rootOpacity: before.opacity }) : null;
    this.metrics.captureAfter = Math.round(performance.now() - t0);
    if (this._done) return;
    if (!newShot) {
      this._finish();
      return;
    }
    layer("new", newShot);
    this.after = after;
    this.canvasPage = union(before.page, after.page);
    this.rects = { old: rel(before.page, this.canvasPage), new: rel(after.page, this.canvasPage), shape: rel(before.shape, this.canvasPage), radii: before.shapeRadii, boxless: before.boxless && after.boxless, clipped: before.clipped || after.clipped };
    this.shapes = { from: rel(before.shape, this.canvasPage), to: rel(after.shape, this.canvasPage), r0: before.shapeRadii, r1: after.shapeRadii };
    this._resizeCanvas();
    this.gateOpen = true;
    if (this.fadeOnly) {
      this.mode = 3;
      this.fadeStart = this.now;
    }
  }
  _variant(m) {
    if (this.o.variant !== "auto") return this.o.variant;
    const s = this.o.source;
    if (!(s instanceof Element) || s === this.target) return "center";
    const r = s.getBoundingClientRect();
    return r.width >= r.height * 1.4 ? "vertical" : r.height >= r.width * 1.4 ? "horizontal" : "center";
  }
  _originPage(m) {
    const sx = m.fixed ? 0 : scrollX, sy = m.fixed ? 0 : scrollY, o = this.o;
    const pt = (v) => v && "clientX" in v ? { x: v.clientX, y: v.clientY } : v && "x" in v ? { x: v.x, y: v.y } : null;
    let touch = pt(o.focus);
    if (o.focus instanceof KeyboardEvent || o.focus && o.focus.detail === 0 && o.focus.type === "click") touch = null;
    let src;
    if (o.source instanceof Element && o.source !== this.target) {
      const r = o.source.getBoundingClientRect();
      src = { x: r.left, y: r.top, w: r.width, h: r.height };
    } else if (o.source && "width" in o.source) src = { x: o.source.x, y: o.source.y, w: o.source.width, h: o.source.height };
    else {
      const p = !(o.source instanceof Element) && pt(o.source) || touch || { x: m.el.x - sx + m.w / 2, y: m.el.y - sy + m.h / 2 };
      const d = Math.max(8, Math.min(m.w, m.h) * 0.08);
      src = { x: p.x - d, y: p.y - d, w: 2 * d, h: 2 * d };
    }
    return {
      src: { x: src.x + sx, y: src.y + sy, w: src.w, h: src.h },
      touch: touch && { x: touch.x + sx, y: touch.y + sy },
      hold: o.source instanceof Element && o.source !== this.target && this.target.contains(o.source)
    };
  }
  _mount() {
    const c = this.r.canvas;
    document.body.appendChild(c);
    this._resizeCanvas();
  }
  _resizeCanvas() {
    const c = this.r.canvas, p = this.canvasPage;
    c.width = Math.max(1, Math.round(p.w * this.dpr));
    c.height = Math.max(1, Math.round(p.h * this.dpr));
    c.style.width = p.w + "px";
    c.style.height = p.h + "px";
    this._place();
  }
  _place() {
    const p = this.canvasPage, f = this.before.fixed;
    this.r.canvas.style.transform = `translate3d(${p.x - (f ? 0 : scrollX)}px,${p.y - (f ? 0 : scrollY)}px,0)`;
  }
  _hide() {
    const s = this.target.style;
    this._saved = ["opacity", "transition"].map((k) => [k, s.getPropertyValue(k), s.getPropertyPriority(k)]);
    s.setProperty("transition", "none", "important");
    s.setProperty("opacity", "0", "important");
  }
  _show() {
    if (!this._saved) return;
    for (const [k, v, pr] of this._saved) {
      if (v) this.target.style.setProperty(k, v, pr);
      else this.target.style.removeProperty(k);
    }
    this._saved = null;
  }
  _startLoop() {
    this._loopStarted = true;
    this.held = 0;
    this.start = performance.now();
    this.now = this.start;
    this.last = this.start;
    const tick = (now) => {
      if (this._done) return;
      const dt = Math.min(now - this.last, 100);
      this.last = now;
      this.now = now;
      this.metrics.worstFrame = Math.max(this.metrics.worstFrame || 0, dt);
      this._place();
      let t = (now - this.start - this.held) / 1e3;
      const gateAt = this.cfg.anticipation - 1e-3;
      if (!this.gateOpen && t >= gateAt) {
        this.held += t * 1e3 - gateAt * 1e3;
        t = gateAt;
        if (now - this.start > this.o.timeout) {
          this._finish();
          return;
        }
      }
      this.t = t;
      if (this.mode === 3) {
        const k = clamp((now - this.fadeStart) / 220);
        this.r.render({ mode: 3, fade: k, w: this.canvasPage.w, h: this.canvasPage.h, rects: this.rects, dpr: this.dpr, dotCount: 0 });
        if (k >= 1) {
          this._finish();
          return;
        }
      } else if (this.mode === 0) {
        this.r.render({ mode: 0, w: this.canvasPage.w, h: this.canvasPage.h, rects: this.rects, dpr: this.dpr, dotCount: 0 });
      } else {
        const g = {
          w: this.canvasPage.w,
          h: this.canvasPage.h,
          src: rel(this.origin.src, this.canvasPage),
          touch: this.origin.touch && rel({ ...this.origin.touch, w: 0, h: 0 }, this.canvasPage),
          hold: this.origin.hold
        };
        const s = frameState(t, this.cfg, g);
        if (this.shapes) {
          const k = s.moved, A = this.shapes.from, B = this.shapes.to, ra = this.shapes.r0, rb = this.shapes.r1;
          this.rects.shape = { x: lerp(A.x, B.x, k), y: lerp(A.y, B.y, k), w: lerp(A.w, B.w, k), h: lerp(A.h, B.h, k) };
          this.rects.radii = { tl: lerp(ra.tl, rb.tl, k), tr: lerp(ra.tr, rb.tr, k), br: lerp(ra.br, rb.br, k), bl: lerp(ra.bl, rb.bl, k) };
        }
        if (s.launched && !this._launched) {
          this._launched = true;
          this.o.onLaunch?.();
        }
        if (s.covered && !this._covered) {
          this._covered = true;
          this._d.covered.res();
          this.o.onCovered?.();
        }
        if (s.settled && this.mode === 1) {
          this.mode = 4;
          this._show();
          this.o.onSettled?.();
        }
        let n = 0;
        for (const P of this.particles) {
          const q = particleAt(P, s, this.cfg);
          if (!q || q.a <= 2e-3) continue;
          this.dots[n * 4] = q.x;
          this.dots[n * 4 + 1] = q.y;
          this.dots[n * 4 + 2] = P.size;
          this.dots[n * 4 + 3] = Math.min(q.a, 1);
          n++;
        }
        const frame2 = { mode: this.mode, s, cfg: this.cfg, w: this.canvasPage.w, h: this.canvasPage.h, rects: this.rects, dpr: this.dpr, dots: this.dots, dotCount: n };
        this.fx.render(this.r, frame2, this.fx);
        if (t >= totalDuration(this.cfg)) {
          this._finish();
          return;
        }
      }
      if (this._skipped) {
        this._finish();
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  async _plain() {
    try {
      await this._runUpdate();
    } finally {
      this._done = true;
      this._release();
      this._d.ready.res();
      this._d.covered.res();
      this._d.finished.res();
    }
  }
  async _finish() {
    if (this._done) return;
    this._done = true;
    try {
      await this._runUpdate();
    } catch {
    }
    this._show();
    this._release();
    if (!this._covered) this._d.covered.res();
    this._d.finished.res();
    this.o.onEnd?.(this.metrics);
  }
  _release() {
    if (this.r) {
      release(this.r);
      this.r = null;
    }
    if (ACTIVE.get(this.target) === this) ACTIVE.delete(this.target);
  }
  _abort(err) {
    console.warn("[distortion-wave] falling back to a plain update:", err);
    this._done = true;
    this._show();
    this._release();
    (this._updated ? Promise.resolve() : this._runUpdate()).catch(() => {
    }).finally(() => {
      this._d.ready.res();
      this._d.covered.res();
      this._d.finished.res();
    });
  }
};
function distortionWave(target, update, options = {}) {
  return new WaveTransition(target, update, options);
}
function waveOnClick(trigger, target, update, options = {}) {
  const prep = () => prepareWave(target);
  trigger.addEventListener("pointerenter", prep);
  trigger.addEventListener("focus", prep);
  trigger.addEventListener("click", (e) => distortionWave(target, () => update(e), { source: trigger, focus: e, ...options }));
}

// src/shaders.js
var COMMON = `
const float cY=1.5707963; float c3(vec2 c){return fract(52.9829189*fract(dot(c,vec2(0.06711056,0.00583715))));} float dQ(float ad){return fract(sin(ad*127.1)*43758.5453);} float s(vec2 c,vec2 aa,vec4 t){ t.xy=(c.x>0.0)?t.xy:t.zw;t.x=(c.y>0.0)?t.x:t.y; vec2 Q=abs(c)- aa + t.x;return min(max(Q.x,Q.y),0.0)+ length(max(Q,0.0))- t.x; } float cR(vec2 aa,vec4 t){ return 4.0*(aa.x + aa.y)- 2.0*(t.x + t.y + t.z + t.w)+ cY*(t.x + t.y + t.z + t.w); } float eE(vec2 c,vec2 aa,vec4 t){ float aV=2.0*aa.x - t.w - t.y,c5=2.0*aa.y - t.y - t.x,cp=2.0*aa.x - t.x - t.z,bf=2.0*aa.y - t.z - t.w; float eF=aV,eG=eF + cY*t.y,f6=eG + c5,f7=f6 + cY*t.x,f8=f7 + cp,f9=f8 + cY*t.z,gB=f9 + bf; if(c.x>aa.x - t.y&&c.y<-aa.y + t.y)return eF +(clamp(atan(c.y + aa.y - t.y,c.x - aa.x + t.y),-cY,0.0)+ cY)*t.y; if(c.x>aa.x - t.x&&c.y>aa.y - t.x)return f6 + clamp(atan(c.y - aa.y + t.x,c.x - aa.x + t.x),0.0,cY)*t.x; if(c.x<-aa.x + t.z&&c.y>aa.y - t.z)return f8 +(clamp(atan(c.y - aa.y + t.z,c.x + aa.x - t.z),cY,2.0*cY)- cY)*t.z; if(c.x<-aa.x + t.w&&c.y<-aa.y + t.w){ float O=atan(c.y + aa.y - t.w,c.x + aa.x - t.w);if(O>0.0)O -=4.0*cY; return gB +(clamp(O,-2.0*cY,-cY)+ 2.0*cY)*t.w; } float gs=aa.x - abs(c.x),cq=aa.y - abs(c.y); if(cq<gs)return c.y<0.0?clamp(c.x + aa.x - t.w,0.0,aV):f7 + clamp(aa.x - t.x - c.x,0.0,cp); return c.x>0.0?eG + clamp(c.y + aa.y - t.y,0.0,c5):f9 + clamp(aa.y - t.z - c.y,0.0,bf); } float an(vec3 c){c=fract(c*0.3183099 + vec3(0.1,0.2,0.3));c*=17.0;return fract(c.x*c.y*c.z*(c.x + c.y + c.z));} float dU(vec3 ad){ vec3 D=floor(ad),q=fract(ad);q=q*q*(3.0 - 2.0*q); return mix(mix(mix(an(D),an(D + vec3(1,0,0)),q.x),mix(an(D + vec3(0,1,0)),an(D + vec3(1,1,0)),q.x),q.y), mix(mix(an(D + vec3(0,0,1)),an(D + vec3(1,0,1)),q.x),mix(an(D + vec3(0,1,1)),an(D + vec3(1,1,1)),q.x),q.y),q.z); } float dN(vec3 c){float C=0.0,O=0.5;for(int D=0;D<5;D++){C +=O*dU(c);c=c*2.03 + vec3(13.1,7.7,3.3);O*=0.5;}return C/0.96875;} uniform vec3 a1[8];uniform int ao; vec3 m(float bk){ float ad=fract(bk)*float(ao);int D=min(int(floor(ad)),ao - 1);int aD=(D + 1)%ao; return mix(a1[D],a1[aD],smoothstep(0.0,1.0,fract(ad))); } vec3 d(vec3 v){ float az=v.x + 0.3963377774*v.y + 0.2158037573*v.z,bc=v.x - 0.1055613458*v.y - 0.0638541728*v.z,C=v.x - 0.0894841775*v.y - 1.2914855480*v.z; az=az*az*az;bc=bc*bc*bc;C=C*C*C; vec3 bE=clamp(vec3(4.0767416621*az - 3.3077115913*bc + 0.2309699292*C,-1.2684380046*az + 2.6097574011*bc - 0.3413193965*C,-0.0041960863*az - 0.7034186147*bc + 1.7076147010*C),0.0,1.0); return mix(12.92*bE,1.055*pow(bE,vec3(1.0/2.4))- 0.055,step(vec3(0.0031308),bE)); } uniform float eh,a9,bJ,ee,bK,b4; vec4 es(float w,float C,float fJ,float aw,float ac,float c2){ if(ac<=0.001||abs(w - b4)>a9*6.0 + bJ*3.0)return vec4(0.0); float ge=6.2831853*C/fJ,aG=fJ/(6.2831853*ee); vec3 Q=vec3(cos(ge)*aG,sin(ge)*aG,aw*bK); float eC=dN(Q)- 0.5,fx=dN(Q*1.9 + vec3(4.1,1.7,aw*bK*0.7))- 0.5; float fa=w - b4,be=fa + eC*2.4*bJ,bx=fa + fx*2.0*bJ; float aW=max(eh,0.6); float bd=exp(-(be*be)/(aW*aW))+ 0.55*exp(-(bx*bx)/(aW*aW*0.5)); float aJ=0.6*exp(-(be*be)/(a9*a9))+ 0.28*exp(-abs(fa)/(a9*2.2)); vec3 at=m(C/fJ + eC*0.4 + aw*0.03);at.yz*=1.15; vec3 X=d(at); vec3 fl=mix(X,vec3(1.0),0.72 + 0.28*c2); float dl=clamp(aJ*ac,0.0,1.0),dJ=clamp(bd*ac*(1.0 + c2),0.0,1.0); vec4 j=vec4(X*dl,dl); return vec4(fl*dJ,dJ)+ j*(1.0 - dJ); }
`;
var FS_BORDER = `#version 300 es
precision highp float;precision highp int; uniform vec2 eV; uniform float bL,a,d8; uniform vec4 h,L; out vec4 aj;
${COMMON}
void main(){ vec2 c=vec2(gl_FragCoord.x,eV.y*bL - gl_FragCoord.y)/bL; vec2 a6=h.zw*0.5,v=c -(h.xy + a6); float w=s(v,a6,L); float fJ=cR(a6,L),C=eE(v,a6,L); vec4 dM=es(w,C,fJ,a,d8,0.0); aj=vec4(dM.rgb +(c3(gl_FragCoord.xy)- 0.5)/255.0*dM.a,dM.a); }`;
var ELECTRIC_WAVE = `
uniform float c9,bh,aO,dv,z,ah,d3,da,cv; float al(vec3 c){c=fract(c*0.3183099 + vec3(0.1,0.2,0.3));c*=17.0;return fract(c.x*c.y*c.z*(c.x + c.y + c.z));} float cr(vec3 ad){ vec3 D=floor(ad),q=fract(ad);q=q*q*(3.0 - 2.0*q); return mix(mix(mix(al(D),al(D + vec3(1,0,0)),q.x),mix(al(D + vec3(0,1,0)),al(D + vec3(1,1,0)),q.x),q.y), mix(mix(al(D + vec3(0,0,1)),al(D + vec3(1,0,1)),q.x),mix(al(D + vec3(0,1,1)),al(D + vec3(1,1,1)),q.x),q.y),q.z); } float cc(vec3 c,int f1){ float C=0.0,O=0.5,aE=0.0; for(int D=0;D<5;D++){if(D>=f1)break;C +=O*cr(c);aE +=O;c=c*2.03 + vec3(13.1,7.7,3.3);O*=0.5;} return C/aE; } float x(vec2 Q,vec2 c){ if(!e)return 0.0; return(cc(vec3(Q/bh,a*aO),3)- 0.5)*2.0*c9; } vec3 aS(float bk,float c2){vec3 at=m(bk);at.yz*=1.15;return mix(d(at),vec3(1.0),c2);} vec4 bp(vec3 bV,float O,vec4 j){O=clamp(O,0.0,1.0);return vec4(bV*O,O)+ j*(1.0 - O);} vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY){ float b=clamp(0.5 - w*(U.x/A.x),0.0,1.0); if(b<=0.0)return j; float c1=0.7 + 0.3*cr(vec3(a*19.0,3.7,0.0)); float aW=max(dv,0.5); if(e&&i>0.001&&abs(f)<ah*3.0 + z*3.0 + c9){ vec3 ad=vec3(P/(bh*0.55),a*aO*1.6); float eC=cc(ad,4)- 0.5,fx=cc(ad*1.7 + vec3(7.3,2.1,0.0),4)- 0.5; float be=f + eC*2.0*ah,bx=f + 0.7*ah + fx*1.8*ah; float bd=exp(-be*be/(aW*aW))+ 0.6*exp(-bx*bx/(aW*aW*0.5)); float aJ=0.55*exp(-be*be/(z*z))+ 0.22*exp(-abs(f)/(z*2.2)); float ac=d3*i*c1*b; float bk=0.55 +(R?atan(P.y,P.x)/ay:P.x*0.004/V)+ a*0.1; j=bp(aS(bk,0.0),aJ*ac,j); j=bp(aS(bk,0.8),bd*ac,j); } if(da>0.0&&K<0.5&&Z>0.0&&w>-(z*2.5 + ah*2.0 + aW*3.0)){ float y=1.0 - smoothstep(-p*0.6,p*0.4,f); float ai=smoothstep(-n,n,f +(H - au)/aY); float ac=da*min(Z*cv,1.0)*y*ai*c1*b; if(ac>0.001){ float aE=cc(vec3(v/bh,a*aO),4)- 0.5; float ev=w + aW*2.0 + aE*2.0*ah*0.7; float bk=atan(v.y/h.w,v.x/h.z)/ay + a*0.2; j=bp(aS(bk,0.0),(0.5*exp(-ev*ev/(z*z*0.6))+ 0.2*exp(-abs(w)/(z*2.0)))*ac,j); j=bp(aS(bk,0.75),exp(-ev*ev/(aW*aW*0.8))*ac,j); } } return j; }
`;

// src/ambient.js
var BORDER = {
  thickness: 1.6,
  glow: 14,
  chaos: 5,
  scale: 34,
  crackle: 1,
  offset: 0,
  intensity: 1,
  palette: "electric",
  trigger: "always",
  fadeIn: 220,
  fadeOut: 380
};
var items = /* @__PURE__ */ new Set();
var stage = null;
var raf = 0;
var lastNow = 0;
function makeStage() {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("data-dw-ignore", "");
  canvas.setAttribute("data-dw-ambient", "");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2147482000;contain:strict;";
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return { ok: false };
  let prog;
  try {
    prog = program(gl, VS_FULL, FS_BORDER);
  } catch (e) {
    console.warn("[distortion-wave]", e);
    return { ok: false };
  }
  const s = { ok: true, canvas, gl, prog, vao: gl.createVertexArray(), pal: new Float32Array(24), lost: false };
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    s.lost = true;
  });
  return s;
}
function radiiOf(cs, w, h) {
  const one = (v, side) => {
    const t = String(v).trim().split(/\s+/)[0];
    const n = parseFloat(t) || 0;
    return t.endsWith("%") ? n / 100 * side : n;
  };
  const r = { tl: one(cs.borderTopLeftRadius, w), tr: one(cs.borderTopRightRadius, w), br: one(cs.borderBottomRightRadius, w), bl: one(cs.borderBottomLeftRadius, w) };
  const fit2 = (side, a, b) => a + b > 0 ? side / (a + b) : Infinity;
  const f = Math.min(1, fit2(w, r.tl, r.tr), fit2(w, r.bl, r.br), fit2(h, r.tl, r.bl), fit2(h, r.tr, r.br));
  return { tl: r.tl * f, tr: r.tr * f, br: r.br * f, bl: r.bl * f };
}
function frame(now) {
  raf = 0;
  const dt = lastNow ? Math.min(now - lastNow, 100) : 16;
  lastNow = now;
  const s = stage;
  if (!s || !s.ok || s.lost) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2), vw = innerWidth, vh = innerHeight;
  const W = Math.round(vw * dpr), H = Math.round(vh * dpr);
  if (s.canvas.width !== W || s.canvas.height !== H) {
    s.canvas.width = W;
    s.canvas.height = H;
  }
  const gl = s.gl, u = s.prog.u;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.disable(gl.SCISSOR_TEST);
  gl.viewport(0, 0, W, H);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.SCISSOR_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(s.prog.p);
  gl.bindVertexArray(s.vao);
  gl.uniform2f(u("eV"), vw, vh);
  gl.uniform1f(u("bL"), dpr);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let alive2 = false;
  for (const it of items) {
    const o = it.o, goal = it.on ? 1 : 0, rate = dt / (goal > it.level ? o.fadeIn : o.fadeOut);
    it.level = goal > it.level ? Math.min(goal, it.level + rate) : Math.max(goal, it.level - rate);
    if (it.level > 0 || goal > 0) alive2 = true;
    if (it.level <= 1e-3 || !it.el.isConnected) {
      if (it.dead) items.delete(it);
      continue;
    }
    if (!still) it.time += dt / 1e3;
    const b = it.el.getBoundingClientRect();
    if (b.width < 1 || b.height < 1) continue;
    if (it.dirty || Math.abs(b.width - it.w) > 0.5 || Math.abs(b.height - it.h) > 0.5) {
      it.w = b.width;
      it.h = b.height;
      it.dirty = false;
      it.radii = radiiOf(getComputedStyle(it.el), b.width, b.height);
    }
    const m = o.glow * 6 + o.chaos * 3 + Math.abs(o.offset) + 2;
    const x0 = Math.max(0, Math.floor((b.left - m) * dpr)), y0 = Math.max(0, Math.floor((vh - b.bottom - m) * dpr));
    const x1 = Math.min(W, Math.ceil((b.right + m) * dpr)), y1 = Math.min(H, Math.ceil((vh - b.top + m) * dpr));
    if (x1 <= x0 || y1 <= y0) continue;
    gl.viewport(0, 0, W, H);
    gl.scissor(x0, y0, x1 - x0, y1 - y0);
    gl.uniform4f(u("h"), b.left, b.top, b.width, b.height);
    gl.uniform4f(u("L"), it.radii.br, it.radii.tr, it.radii.bl, it.radii.tl);
    gl.uniform1f(u("a"), it.time);
    gl.uniform1f(u("d8"), it.level * o.intensity);
    const f = { eh: o.thickness, a9: o.glow, bJ: o.chaos, ee: o.scale, bK: o.crackle, b4: o.offset };
    for (const k in f) gl.uniform1f(u(k), f[k]);
    gl.uniform3fv(u("a1[0]"), it.pal);
    gl.uniform1i(u("ao"), it.palN);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.disable(gl.SCISSOR_TEST);
  gl.disable(gl.BLEND);
  if (alive2) raf = requestAnimationFrame(frame);
  else {
    s.canvas.remove();
    lastNow = 0;
  }
}
function wake() {
  if (!stage) stage = makeStage();
  if (!stage.ok) return false;
  if (!stage.canvas.isConnected) document.body.appendChild(stage.canvas);
  if (!raf) raf = requestAnimationFrame(frame);
  return true;
}
function setPalette(it) {
  const p = it.o.color ? [it.o.color] : Array.isArray(it.o.palette) ? it.o.palette : PALETTES[it.o.palette] || PALETTES.electric;
  it.pal = new Float32Array(24);
  p.slice(0, 8).forEach((h, i) => it.pal.set(hexToOklab(h), i * 3));
  it.palN = Math.min(p.length, 8);
}
function electricBorder(el, options = {}) {
  const it = { el, o: { ...BORDER, ...options }, level: 0, on: false, time: Math.random() * 20, w: 0, h: 0, dirty: true, dead: false };
  if (it.o.zIndex != null && stage?.canvas) stage.canvas.style.zIndex = String(it.o.zIndex);
  setPalette(it);
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => {
    it.dirty = true;
  }) : null;
  ro?.observe(el);
  const triggers = String(it.o.trigger);
  const listeners = [];
  const on = (type, fn) => {
    el.addEventListener(type, fn);
    listeners.push([type, fn]);
  };
  let hover = false, focus = false;
  const sync = () => {
    it.on = triggers.includes("always") || triggers.includes("hover") && hover || triggers.includes("focus") && focus;
    if (it.on) wake();
  };
  if (triggers.includes("hover")) {
    on("pointerenter", () => {
      hover = true;
      sync();
    });
    on("pointerleave", () => {
      hover = false;
      sync();
    });
  }
  if (triggers.includes("focus")) {
    on("focusin", () => {
      focus = true;
      sync();
    });
    on("focusout", () => {
      focus = el.matches(":focus-within");
      sync();
    });
  }
  items.add(it);
  sync();
  const ctl = {
    get active() {
      return it.on;
    },
    start() {
      it.on = true;
      wake();
      return ctl;
    },
    stop() {
      it.on = false;
      return ctl;
    },
    set(options2) {
      Object.assign(it.o, options2);
      if ("color" in options2 || "palette" in options2) setPalette(it);
      wake();
      return ctl;
    },
    destroy() {
      it.on = false;
      it.dead = true;
      ro?.disconnect();
      for (const [t, f] of listeners) el.removeEventListener(t, f);
      if (it.level <= 1e-3) items.delete(it);
    }
  };
  return ctl;
}

// src/effects/electric.js
var PRESET = { palette: "electric", band: 0.6, rimStrength: 0.45, hairWidth: 0 };
var ELECTRIC = {
  jag: 8,
  // how jagged the front is
  scale: 46,
  // one noise cell along the front (smaller = more jagged)
  crackle: 1.8,
  // speed of the crackle
  chaos: 6,
  // how far the bolts stray from the front
  boltWidth: 1.5,
  // bright core of a bolt
  boltGlow: 14,
  // glow around it
  bolts: 1.2,
  // strength of the bolts on the front (0 = none)
  rimBolts: 1.3
  // strength of the arcs on the outline (0 = none)
};
var clamp2 = (x, a, b) => Math.min(Math.max(x, a), b);
var electric = Object.freeze({
  name: "electric",
  preset: Object.freeze({ ...PRESET }),
  tune(c, o) {
    const k = c.k, i = Math.max(0, o.intensity ?? 1);
    const v = (key) => o[key] ?? ELECTRIC[key];
    c.jag = v("jag") * k * i;
    c.chaos = v("chaos") * k * i;
    c.scale = Math.max(v("scale") * k, 10);
    c.crackle = v("crackle");
    c.boltWidth = Math.max(v("boltWidth") * clamp2(k, 0.6, 1.3), 0.6);
    c.boltGlow = Math.max(v("boltGlow") * k, 3);
    c.bolts = v("bolts");
    c.rimBolts = v("rimBolts");
  },
  shader: Object.freeze({ key: "electric", chunk: ELECTRIC_WAVE }),
  uniforms: (c) => ({
    c9: c.jag,
    bh: c.scale,
    aO: c.crackle,
    dv: c.boltWidth,
    z: c.boltGlow,
    ah: c.chaos,
    d3: c.bolts,
    da: c.rimBolts,
    cv: 1 / Math.max(c.rimStrength, 0.05)
  })
});

// src/effects/pixel.js
var PIXEL_WAVE = `
uniform float W,eR,ea,bl,d9,db,dc,cy; float c4(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);} float x(vec2 Q,vec2 c){return 0.0;} vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY){ float b=clamp(0.5 - w*(U.x/A.x),0.0,1.0); if(b<=0.0)return j; vec2 Y=floor(c/W),bm=(Y + 0.5)*W,bz=fract(c/W)*W; float as=eR*0.5; float dY=step(as,bz.x)*step(bz.x,W - as)*step(as,bz.y)*step(bz.y,W - as); vec2 a6=h.zw*0.5; float e2=s(bm -(h.xy + a6),a6,L); if(e2>0.0)return j; float d1=floor(a*d9); float ae=c4(Y + vec2(d1*0.371,d1*0.137)),aC=c4(Y*1.731 + 3.1); a3 aB=am(bm); float o=max(p*ea,W*3.0); vec3 dT=d(m(0.5 + Y.x*0.021 + Y.y*0.013 + a*0.2)); if(e&&i>0.001){ if(aB.d<o&&aB.d>-o*1.8){ bool ex=aB.d +(aC - 0.5)*W*3.0>0.0; vec4 bc=ex?G(J,l,bm,bm):G(I,k,bm,bm); float aW=(1.0 - smoothstep(o*0.25,o,abs(aB.d)))*smoothstep(0.0,0.3,i); float fy=step(1.0 - bl*(0.35 + 0.65*aW),ae)*db*min(i*1.5,1.0); vec4 aq=mix(bc,vec4(dT,1.0),fy); aq=vec4(aq.rgb*mix(0.55,1.0,dY),aq.a); j=mix(j,aq,aW*b); }else if(aB.d<=-o*1.8&&aB.d>-S*1.3){ float gC=1.0 - clamp(-aB.d/(S*1.3),0.0,1.0); float fy=step(1.0 - bl*0.3*gC,ae)*db*i; j=mix(j,vec4(dT,1.0),fy*dY*b); } } if(dc>0.0&&K<0.5&&Z>0.0&&e2>-W*1.2){ float y=1.0 - smoothstep(-p*0.6,p*0.4,aB.d); float ai=smoothstep(-n,n,aB.d +(H - au)/aB.g); float ac=dc*min(Z*cy,1.0)*y*ai; j=mix(j,vec4(dT,1.0),step(ae,ac)*dY*b); } return j; }
`;
var PRESET2 = { palette: "pixel", band: 0.35, rimStrength: 0.4, hairWidth: 0 };
var PIXEL = {
  cell: 6,
  // px: size of a pixel
  gap: 1,
  // px: gap between pixels (0 = a plain mosaic)
  zone: 1,
  // width of the pixel zone around the front, × the band's lead
  density: 0.45,
  // share of lit pixels at the front (0 to 1)
  rate: 14,
  // flicker, changes per second
  lit: 1,
  // strength of the lit pixels (0 = only the mosaic)
  rimPixels: 1
  // strength of the pixels on the outline (0 = none)
};
var clamp3 = (x, a, b) => Math.min(Math.max(x, a), b);
var pixel = Object.freeze({
  name: "pixel",
  preset: Object.freeze({ ...PRESET2 }),
  tune(c, o) {
    const v = (key) => o[key] ?? PIXEL[key];
    c.cell = Math.max(v("cell") * clamp3(Math.sqrt(c.k), 0.7, 1.3), 2);
    c.gap = clamp3(v("gap"), 0, c.cell * 0.6);
    c.zone = v("zone");
    c.density = clamp3(v("density"), 0, 1);
    c.rate = v("rate");
    c.lit = v("lit");
    c.rimPixels = v("rimPixels");
  },
  shader: Object.freeze({ key: "pixel", chunk: PIXEL_WAVE, dots: "square" }),
  uniforms: (c) => ({
    W: c.cell,
    eR: c.gap,
    ea: c.zone,
    bl: c.density,
    d9: c.rate,
    db: c.lit,
    dc: c.rimPixels,
    cy: 1 / Math.max(c.rimStrength, 0.05)
  })
});

// src/effects/glass.js
var GLASS_WAVE = `
uniform float ec,eb,dz,dy,ed; float x(vec2 Q,vec2 c){return 0.0;} vec4 cS(vec2 c,vec2 u,float aI){return mix(G(I,k,c,u),G(J,l,c,u),smoothstep(-1.5,1.5,aI));} vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY){ float b=clamp(0.5 - w*(U.x/A.x),0.0,1.0); float ae=dz*0.5,ad=(f + ae)/ae; if(b<=0.0||!e||i<0.001||abs(ad)>=1.0)return j; vec2 aE=am(c).n; float C=sqrt(1.0 - ad*ad),dI=ad/max(C,0.3),ac=min(i*1.5,1.0); vec2 cL=aE*(ec*dI*ac),dM=aE*(eb*dI*ac); float cb=f - dot(cL,aE); vec4 t=cS(c,c - cL - dM,cb - dot(dM,aE)),as=cS(c,c - cL,cb),aa=cS(c,c - cL + dM,cb + dot(dM,aE)); vec4 bA=vec4(t.r,as.g,aa.b,max(max(t.a,as.a),aa.a)); bA +=j*(1.0 - bA.a); float ak=(R?atan(P.y,P.x)/ay:P.x*0.003/V)+ a*0.08; vec3 bI=d(m(ak + ad*0.15)); bA.rgb=mix(bA.rgb,bA.rgb*bI,ed*C); float bH=exp(-pow((ad + 0.42)/0.11,2.0))*(0.75 + 0.25*sin(ak*40.0 + a*2.0))+ 0.45*exp(-pow((ad - 0.55)/0.08,2.0)); float fg=pow(1.0 - C,3.0); float gy=clamp((bH + fg*0.8)*dy,0.0,1.0)*bA.a; bA=vec4(mix(bA.rgb,mix(bI,vec3(1.0),0.75)*bA.a,gy),bA.a); return mix(j,bA,smoothstep(1.0,0.85,abs(ad))*ac*b); }
`;
var PRESET3 = { palette: ["#DFF6FF", "#9FDCFF", "#C9B8FF", "#FFFFFF", "#B8FFF0"], band: 0.3, rimStrength: 0.55 };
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
  preset: Object.freeze({ ...PRESET3 }),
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

// src/effects/burn.js
var BURN_WAVE = `
uniform float dt,bZ,cu,a8,bY,du; float aR(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);} float co(vec2 c){ vec2 D=floor(c),q=fract(c);q=q*q*(3.0 - 2.0*q); return mix(mix(aR(D),aR(D + vec2(1,0)),q.x),mix(aR(D + vec2(0,1)),aR(D + vec2(1,1)),q.x),q.y); } float e3(vec2 c){float C=0.0,O=0.5;for(int D=0;D<4;D++){C +=O*co(c);c=c*2.07 + vec2(5.3,1.7);O*=0.5;}return C/0.9375;} float x(vec2 Q,vec2 c){ if(!e)return 0.0; return(e3(c/bZ + vec2(0.0,a*0.12))- 0.5)*2.0*dt; } vec3 aX(float aw){return vec3(smoothstep(0.0,0.45,aw),smoothstep(0.3,0.8,aw),smoothstep(0.65,1.0,aw));} vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY){ float b=clamp(0.5 - w*(U.x/A.x),0.0,1.0); if(b<=0.0||!e||i<0.001)return j; float ac=min(i*1.5,1.0),aE=co(c/(bZ*0.18)+ a*0.7); if(f>0.0&&f<cu){ float fQ=pow(1.0 - f/cu,1.6)*(0.75 + 0.5*aE); j.rgb=mix(j.rgb,j.rgb*vec3(0.55,0.32,0.16),clamp(fQ*1.6,0.0,1.0)*ac); j.rgb*=1.0 - smoothstep(0.45,0.95,fQ)*0.92*ac; } if(f<0.0)j.rgb*=1.0 - du*0.7*exp(f/(a8*2.5))*(0.6 + 0.4*aE)*ac; float dM=exp(-pow(f/a8,2.0))*(0.7 + 0.6*aE); float aw=clamp(dM,0.0,1.0); vec3 gw=mix(aX(aw),d(m(0.3 + aE*0.4 + a*0.1)),0.3*(1.0 - aw)); float dl=clamp(exp(-abs(f)/(a8*2.2))*0.6*(0.6 + 0.4*aE)*ac,0.0,1.0)*b; j=vec4(aX(0.42)*dl,dl*0.5)+ j*(1.0 - dl*0.5); float O=clamp(smoothstep(0.08,0.6,dM)*ac,0.0,1.0)*b; j=vec4(gw*O,O)+ j*(1.0 - O); if(bY>0.0&&f<a8&&f>-S){ float T=9.0*V + 4.0; vec2 as=(c + vec2(0.0,a*38.0*V))/T,Y=floor(as),q=fract(as)- 0.5; float ae=aR(Y),aC=aR(Y + 7.3); vec2 bU=(vec2(ae,aC)- 0.5)*0.7 + vec2(0.12*sin(a*3.0 + ae*9.0),0.0); float aI=length(q - bU)*T,t=0.8 + 1.5*aC; float fu=step(1.0 - bY*0.45*(1.0 - clamp(-f/S,0.0,1.0)),ae); float cU=0.6 + 0.4*sin(a*12.0 + ae*40.0); float cM=clamp(exp(-aI*aI/(t*t))*fu*cU*ac,0.0,1.0)*b; j=vec4(aX(0.45 + 0.3*aC)*cM,cM)+ j*(1.0 - cM); } return j; }
`;
var PRESET4 = { palette: "ember", band: 0.3, rimStrength: 0.6, hairWidth: 0 };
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
var clamp4 = (x, a, b) => Math.min(Math.max(x, a), b);
var burn = Object.freeze({
  name: "burn",
  preset: Object.freeze({ ...PRESET4 }),
  tune(c, o) {
    const k = c.k, i = Math.max(0, o.intensity ?? 1);
    const v = (key) => o[key] ?? BURN[key];
    c.roughness = v("roughness") * k * i;
    c.scale = Math.max(v("scale") * k, 16);
    c.char = Math.max(v("char") * k, 6);
    c.heat = Math.max(v("heat") * clamp4(k, 0.5, 1.4), 2);
    c.embers = clamp4(v("embers"), 0, 3);
    c.smoke = clamp4(v("smoke"), 0, 1);
  },
  shader: Object.freeze({ key: "burn", chunk: BURN_WAVE }),
  uniforms: (c) => ({ dt: c.roughness, bZ: c.scale, cu: c.char, a8: c.heat, bY: c.embers, du: c.smoke })
});

// src/effects/ink.js
var INK_WAVE = `
uniform float b2,b3,bM,dw,d6,eP; float br(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);} float bB(vec2 c){ vec2 D=floor(c),q=fract(c);q=q*q*(3.0 - 2.0*q); return mix(mix(br(D),br(D + vec2(1,0)),q.x),mix(br(D + vec2(0,1)),br(D + vec2(1,1)),q.x),q.y); } float fm(vec2 c){float C=0.0,O=0.5;for(int D=0;D<4;D++){C +=O*bB(c);c=c*2.11 + vec2(3.1,8.7);O*=0.5;}return C/0.9375;} float x(vec2 Q,vec2 c){ if(!e)return 0.0; return(fm(c/b3 + a*0.04)- 0.5)*2.0*b2 +(bB(c/(b3*0.12))- 0.5)*b2*0.35; } vec4 dS(vec2 c,float aI){return mix(G(I,k,c,c),G(J,l,c,c),step(0.0,aI));} vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY){ float b=clamp(0.5 - w*(U.x/A.x),0.0,1.0); float o=max(p*d6,24.0*V); if(b<=0.0||!e||i<0.001||f>o||f<-o*1.6)return j; float ac=min(i*1.5,1.0); vec2 aE=am(c).n,bU=vec2(bM,bM*0.55); vec4 O=dS(c + bU,f + dot(bU,aE)),aa=dS(c - bU,f - dot(bU,aE)); float a5=mix(0.5,0.25 + 0.3*c3(floor(c*1.2))+ 0.2*bB(c*0.5),dw); vec3 dJ=O.a>0.0?O.rgb/O.a:vec3(1.0),gq=aa.a>0.0?aa.rgb/aa.a:vec3(1.0); float e8=smoothstep(a5 - 0.12,a5 + 0.12,(1.0 - dJ.g)*1.05); float e9=smoothstep(a5 - 0.12,a5 + 0.12,(1.0 - gq.r)*1.05); vec3 fn=d(a1[0]),fo=d(a1[1%ao]); vec3 eD=vec3(0.965,0.945,0.9); vec3 g=eD*mix(vec3(1.0),fn,e8*0.95)*mix(vec3(1.0),fo,e9*0.85); float fB=(1.0 - smoothstep(0.0,eP,-f))*step(f,0.0)*smoothstep(0.15,0.55,a5 + 0.25); vec3 fp=d(m((R?atan(P.y,P.x)/ay:P.x*0.002/V)+ a*0.05)); g*=mix(vec3(1.0),fp,fB*0.9); float dF=max(max(O.a,aa.a),j.a); float aW=(1.0 - smoothstep(o*0.35,o,f>0.0?f:-f/1.6))*ac*b; return mix(j,vec4(g*dF,dF),aW); }
`;
var PRESET5 = { palette: ["#FF48B0", "#0078BF", "#FFE800", "#00A95C"], band: 0.25, rimStrength: 0.5, hairWidth: 0 };
var INK = {
  bleed: 30,
  // how far the ink spreads ahead and behind the front
  scale: 110,
  // one noise cell of the bleed (smaller = more feathered)
  misregister: 3,
  // offset between the two inks
  grain: 1,
  // paper grain in the print (0 = flat)
  zone: 1.2,
  // width of the printed zone around the front, × the band's lead
  ink: 36
  // width of the wet ink behind the front
};
var clamp5 = (x, a, b) => Math.min(Math.max(x, a), b);
var ink = Object.freeze({
  name: "ink",
  preset: Object.freeze({ ...PRESET5 }),
  tune(c, o) {
    const k = c.k, i = Math.max(0, o.intensity ?? 1);
    const v = (key) => o[key] ?? INK[key];
    c.bleed = v("bleed") * k * i;
    c.scale = Math.max(v("scale") * k, 16);
    c.misregister = v("misregister") * clamp5(k, 0.6, 1.3);
    c.grain = clamp5(v("grain"), 0, 1);
    c.zone = v("zone");
    c.ink = Math.max(v("ink") * k, 4);
  },
  shader: Object.freeze({ key: "ink", chunk: INK_WAVE }),
  uniforms: (c) => ({ b2: c.bleed, b3: c.scale, bM: c.misregister, dw: c.grain, d6: c.zone, eP: c.ink })
});

// src/effects/halftone.js
var HALFTONE_WAVE = `
uniform float aP,b1,d5,d4,eO; float x(vec2 Q,vec2 c){return 0.0;} vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY){ float b=clamp(0.5 - w*(U.x/A.x),0.0,1.0); float o=max(p*d5,aP*3.0); if(b<=0.0||!e||i<0.001||f>o*1.2||f<-o*2.0)return j; vec2 as=bW(b1)*c/aP,Y=floor(as)+ 0.5,bm=bW(-b1)*(Y*aP); float dK=am(bm).d; vec4 bc=dK>0.0?G(J,l,bm,bm):G(I,k,bm,bm); if(bc.a<0.01)bc=dK>0.0?G(J,l,c,c):G(I,k,c,c); vec3 g=bc.rgb/max(bc.a,1e-3); float az=dot(g,vec3(0.299,0.587,0.114)); float aW=1.0 - smoothstep(o*0.1,o,dK>0.0?dK:-dK/1.6),ac=min(i*1.5,1.0); bool cQ=az>0.5; float t=aP*0.5*d4*sqrt(clamp((cQ?1.0 - az:az)*0.9 + 0.1,0.0,1.0))*(0.55 + 0.75*aW); float aI=length((fract(as)- 0.5)*aP),E=A.x/U.x; float B=clamp((t - aI)/E + 0.5,0.0,1.0); vec3 fW=d(m(Y.x*0.021 + Y.y*0.034 + a*0.15)); vec3 fd=mix(cQ?g*0.2:g,fW,eO*aW*aW),dO=cQ?mix(g,vec3(1.0),0.4):g*0.14; vec4 ae=vec4(mix(dO,fd,B)*bc.a,bc.a); return mix(j,ae,smoothstep(0.0,0.35,aW)*ac*b); }
`;
var PRESET6 = { palette: ["#00AEEF", "#EC008C", "#FFF200", "#FF6A3D"], band: 0.3, rimStrength: 0.55 };
var HALFTONE = {
  cell: 7,
  // px: one cell of the screen
  angle: 45,
  // degrees: angle of the screen
  zone: 1.1,
  // width of the screen around the front, × the band's lead
  size: 1.2,
  // largest dot, × the cell (above 1 the dots merge)
  ink: 0.7
  // palette ink at the front (0 = the content's own colours)
};
var clamp6 = (x, a, b) => Math.min(Math.max(x, a), b);
var halftone = Object.freeze({
  name: "halftone",
  preset: Object.freeze({ ...PRESET6 }),
  tune(c, o) {
    const v = (key) => o[key] ?? HALFTONE[key];
    c.cell = Math.max(v("cell") * clamp6(Math.sqrt(c.k), 0.7, 1.3), 3);
    c.angle = v("angle") * Math.PI / 180;
    c.zone = v("zone");
    c.size = clamp6(v("size"), 0.2, 2);
    c.ink = clamp6(v("ink"), 0, 1);
  },
  shader: Object.freeze({ key: "halftone", chunk: HALFTONE_WAVE }),
  uniforms: (c) => ({ aP: c.cell, b1: c.angle, d5: c.zone, d4: c.size, eO: c.ink })
});

// src/effects/metal.js
var METAL_WAVE = `
uniform float bi,eQ,cV,dx,cx; float x(vec2 Q,vec2 c){ if(!e)return 0.0; float C=R?atan(Q.y,Q.x)*2.0:Q.x/(80.0*V); return eQ*(0.6*sin(C*1.3 + a*2.1)+ 0.4*sin(C*2.9 - a*2.7 + 1.3)); } vec3 fw(vec3 t,float bk){ float fI=-t.y; vec3 bX=mix(vec3(0.62,0.66,0.74),d(m(bk)),0.35); vec3 v=mix(vec3(0.05,0.055,0.07),bX,smoothstep(-0.25,0.35,fI)); v +=vec3(1.0)*exp(-pow((fI - 0.05)/0.07,2.0))*0.9; v +=vec3(0.9)*exp(-pow((fI - 0.75)/0.12,2.0))*0.5; return v; } vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY){ float b=clamp(0.5 - w*(U.x/A.x),0.0,1.0); float ae=bi*0.5,ad=(f + ae*0.9)/ae; if(b<=0.0||!e||i<0.001||abs(ad)>=1.0)return j; vec2 aE=am(c).n; float ac=min(i*1.5,1.0),C=sqrt(1.0 - ad*ad); float ga=R?atan(P.y,P.x)*9.0:P.x*0.07/V; float f4=0.6*sin(ga + a*3.0)+ 0.4*sin(ga*2.3 - a*2.1 + ad*2.0); vec3 gD=normalize(vec3(aE*ad + vec2(-aE.y,aE.x)*f4*cV*0.3,C)); vec3 aG=reflect(vec3(0.0,0.0,-1.0),gD); float ak=(R?atan(P.y,P.x)/ay:P.x*0.002/V)+ a*0.05; vec3 g=fw(aG,ak); vec2 u=c + aG.xy*bi*0.6; vec4 bc=mix(G(I,k,c,u),G(J,l,c,u),step(0.0,f + dot(aG.xy,aE)*bi*0.6)); g=mix(g,bc.rgb/max(bc.a,1e-3),cx*bc.a*(0.4 + 0.6*C)); vec3 ar=normalize(vec3(-0.35,-0.6,0.72)); g +=pow(max(dot(gD,ar),0.0),60.0)*dx*1.4; g*=mix(0.35,1.0,smoothstep(0.0,0.45,C)); float O=smoothstep(1.0,0.86,abs(ad))*ac*b; return vec4(clamp(g,0.0,1.0)*O,O)+ j*(1.0 - O); }
`;
var PRESET7 = { palette: ["#C9D6FF", "#F2F6FF", "#FFE3C2", "#B9F3FF", "#E3C9FF"], band: 0.25, rimStrength: 0.55 };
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
var clamp7 = (x, a, b) => Math.min(Math.max(x, a), b);
var metal = Object.freeze({
  name: "metal",
  preset: Object.freeze({ ...PRESET7 }),
  tune(c, o) {
    const k = c.k, i = Math.max(0, o.intensity ?? 1);
    const v = (key) => o[key] ?? METAL[key];
    c.thickness = Math.max(v("thickness") * k, 10);
    c.wobble = v("wobble") * k * i;
    c.ripple = Math.max(v("ripple"), 0);
    c.shine = Math.max(v("shine"), 0);
    c.reflect = clamp7(v("reflect"), 0, 1);
  },
  shader: Object.freeze({ key: "metal", chunk: METAL_WAVE }),
  uniforms: (c) => ({ bi: c.thickness, eQ: c.wobble, cV: c.ripple, dx: c.shine, cx: c.reflect })
});

// src/effects/water.js
var WATER_WAVE = `
uniform float af,en,el,em,eo; float bv(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);} float bS(vec2 c){ vec2 D=floor(c),q=fract(c);q=q*q*(3.0 - 2.0*q); return mix(mix(bv(D),bv(D + vec2(1,0)),q.x),mix(bv(D + vec2(0,1)),bv(D + vec2(1,1)),q.x),q.y); } float x(vec2 Q,vec2 c){ if(!e)return 0.0; return(bS(c/(af*2.5)+ a*0.3)- 0.5)*af*0.5; } vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY){ float b=clamp(0.5 - w*(U.x/A.x),0.0,1.0); if(b<=0.0||!e||i<0.001||f>af*1.5||f<-S*1.6)return j; vec2 aE=am(c).n; float ac=min(i*1.5,1.0); float cs=f>0.0?exp(-f/(af*0.35)):exp(f/(S*0.8)); float dn=ay*f/af + a*7.0; vec2 dD=c/af; vec2 c7=vec2(sin(dD.y*1.7 + a*1.6)+ sin(dD.x*1.1 - a*1.2 + dD.y*0.6), cos(dD.x*1.9 - a*1.4)+ cos(dD.y*1.2 + a*1.1 + dD.x*0.7))*0.3; vec2 cL=(aE*cos(dn)+ c7)*en*cs*ac; vec2 u=c - cL; float cb=f + dot(cL,aE); vec4 C=mix(G(I,k,c,u),G(J,l,c,u),smoothstep(-1.5,1.5,cb)); C +=j*(1.0 - C.a); vec3 bI=d(m(0.4 + f*0.0015/V + a*0.04)); vec3 bV=mix(C.rgb,C.rgb*bI*1.15,eo*cs); vec2 eu=c/(af*0.45)+ c7*2.0; float cE=sin(eu.x + sin(eu.y*1.3 + a*1.5))+ sin(eu.y*1.1 + sin(eu.x*0.9 - a*1.7)); float e7=pow(clamp(1.0 - abs(cE)*0.7,0.0,1.0),5.0); bV +=(e7*el*0.4 + smoothstep(0.8,1.0,sin(dn + 0.9))*0.22*cs)*cs*C.a*mix(bI,vec3(1.0),0.5); float gt=bS(c/5.0 + vec2(a*2.0,0.0))*0.6 + bS(c/13.0 - a)*0.4; float ff=smoothstep(0.35,0.7,gt + 0.45 - abs(f + af*0.15)/max(af*0.35,1.0))*em; bV=mix(bV,vec3(0.97,0.99,1.0)*C.a,clamp(ff,0.0,1.0)); return mix(j,vec4(bV,C.a),clamp(cs*3.0,0.0,1.0)*ac*b); }
`;
var PRESET8 = { palette: "ocean", band: 0.4, rimStrength: 0.6 };
var WATER = {
  wavelength: 44,
  // distance between two ripples
  refraction: 9,
  // how far the ripples bend the content
  caustics: 1,
  // strength of the light patterns (0 = none)
  foam: 1,
  // foam on the front (0 = none)
  tint: 0.35
  // palette tint of the water (0 = clear)
};
var clamp8 = (x, a, b) => Math.min(Math.max(x, a), b);
var water = Object.freeze({
  name: "water",
  preset: Object.freeze({ ...PRESET8 }),
  tune(c, o) {
    const k = c.k, i = Math.max(0, o.intensity ?? 1);
    const v = (key) => o[key] ?? WATER[key];
    c.wavelength = Math.max(v("wavelength") * k, 10);
    c.refraction = v("refraction") * k * i;
    c.caustics = Math.max(v("caustics"), 0);
    c.foam = clamp8(v("foam"), 0, 2);
    c.tint = clamp8(v("tint"), 0, 1);
  },
  shader: Object.freeze({ key: "water", chunk: WATER_WAVE }),
  uniforms: (c) => ({ af: c.wavelength, en: c.refraction, el: c.caustics, em: c.foam, eo: c.tint })
});

// src/effects/vine.js
var VINE_WAVE = `
uniform float r,bO,cz,cB,av,ei,cm; float M(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);} float dh(float aw,float ar){return ar*0.29*pow(max(sin(3.14159*pow(clamp(aw,0.0,1.0),0.72)),0.0),0.62);} float bR(vec2 aU,float ar){return max(abs(aU.x)- dh(aU.y/ar,ar),max(-aU.y,aU.y - ar));} vec3 eq(float ae){return d(m(ae));} vec4 di(vec2 aU,float ar,float ae,float by,float E){ float aI=bR(aU,ar); float e0=max(abs(aU.x)- max(ar*0.016,E*0.45),max(aU.y - ar*0.1,-aU.y - ar*0.14)); float B=clamp(0.5 - min(aI,e0)/E,0.0,1.0); if(B<=0.0)return vec4(0.0); float aw=clamp(aU.y/ar,0.0,1.0),aW=max(dh(aw,ar),1e-3),cX=clamp(aU.x/aW,-1.0,1.0); vec3 X=eq(ae),g=X; g*=0.86 + 0.2*by*smoothstep(-0.3,0.3,cX); g*=1.0 - 0.22*cX*cX; g*=0.9 + 0.2*aw; float dL=smoothstep(14.0,34.0,ar/E); float f3=(1.0 - smoothstep(E*0.4,E*0.4 + ar*0.018,abs(aU.x)))*(1.0 - 0.7*aw); float bk=aw*6.5 - abs(cX)*1.6,gi=E*6.5/ar; float fH=(1.0 - smoothstep(gi*0.4,gi*1.4,abs(fract(bk + 0.5)- 0.5)))*smoothstep(0.08,0.25,abs(cX))*(1.0 - smoothstep(0.7,0.95,abs(cX)))*(1.0 - aw*0.6); vec3 ez=mix(X,vec3(0.85,0.92,0.55),0.45); g=mix(g,ez,max(f3*0.8,fH*0.35*dL)); g*=0.68 + 0.32*smoothstep(0.0,max(E*1.5,ar*0.035),-aI); g +=vec3(0.07,0.08,0.04)*smoothstep(0.55,0.0,length(vec2(cX + 0.4*by,(aw - 0.45)*2.2))); if(e0<aI)g=mix(X,vec3(0.32,0.36,0.16),0.5)*0.8; return vec4(g*B,B); } vec4 cF(vec2 c,vec2 ca,float ar,float O,float by,float ae,float E){ mat2 aG=bW(O);float fS=max(abs(by),0.18); vec2 aU=aG*(c - ca);aU.x/=fS;aU.y +=ar*0.5; vec4 az=di(aU,ar,ae,sign(by),E); vec2 u=aG*(c - ca - vec2(0.05,0.09)*ar);u.x/=fS;u.y +=ar*0.5; float dX=clamp(0.5 - bR(u,ar)/(E + ar*0.07),0.0,1.0)*0.3; return az + vec4(0.0,0.0,0.0,dX)*(1.0 - az.a); } vec4 bu(vec4 j,vec4 az,float ac){az*=ac;return az + j*(1.0 - az.a);} vec4 bQ(vec2 c,float f,vec2 aE,float T,float o,float E,float aZ){ vec2 as=c/T,aa=floor(as - 0.5); vec4 az[4];float eX[4]; for(int aD=0;aD<4;aD++){ vec2 Y=aa + vec2(float(aD&1),float(aD>>1))+ aZ; float ae=M(Y),aC=M(Y + 4.7),ce=M(Y + 9.1); vec2 ca=(Y - aZ + 0.5 +(vec2(aC,ce)- 0.5)*0.5)*T; float aB=f + dot(aE,ca - c); float fb=aB>0.0?1.0 - aB/(o*0.35):1.0 - smoothstep(o*0.15,o*1.5,-aB); float fi=clamp(1.0 - aB/(o*0.35),0.0,1.0); eX[aD]=ce; az[aD]=ae<fb*0.9?cF(c,ca,T*(0.95 + 0.45*ce)*(0.45 + 0.55*fi),ae*ay,0.75 + 0.25*aC,aC*0.85,E):vec4(0.0); } for(int D=0;D<3;D++)for(int aD=0;aD<3 - D;aD++)if(eX[aD]>eX[aD + 1]){float aw=eX[aD];eX[aD]=eX[aD + 1];eX[aD + 1]=aw;vec4 cE=az[aD];az[aD]=az[aD + 1];az[aD + 1]=cE;} vec4 N=vec4(0.0); for(int aD=0;aD<4;aD++)N=az[aD]+ N*(1.0 - az[aD].a); return N; } float x(vec2 Q,vec2 c){ if(!e)return 0.0; float C=(R?atan(Q.y,Q.x)*40.0*V:Q.x)/max(r*1.6,1.0); return ei*(abs(sin(C + a*0.6))*0.7 + abs(sin(C*2.3 - a*0.4 + 1.7))*0.3); } vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY){ float aq=U.x/A.x,E=1.0/aq; float b=clamp(0.5 - w*aq,0.0,1.0); if(!e||i<0.001)return j; float ac=min(i*1.5,1.0),o=max(p*bO,r*3.0); if(b>0.0){ vec2 aE=am(c).n; if(f<o*0.35 + r&&f>-o*1.5 - r){ j=bu(j,bQ(c,f,aE,r*0.95,o,E,0.0),ac*b); j=bu(j,bQ(c + r*0.41,f,aE,r*0.8,o*0.8,E,17.0),ac*b); } if(cz>0.0&&f<-o*0.2&&f>-S*1.4){ float aw=a,T=r*2.2; vec2 Q=c - vec2(0.0,aw*46.0*V); vec2 Y=floor(Q/T); float ae=M(Y + 31.0),aC=M(Y + 2.3),ce=M(Y + 5.9); float bf=1.0 - clamp(-f/(S*1.4),0.0,1.0); if(ae<cz*0.32*bf){ float dn=aw*(1.6 + aC)+ ae*ay; vec2 ca=(Y + 0.5)*T + vec2(sin(dn)*T*0.2,aw*46.0*V); float ar=r*(0.75 + 0.3*ce); j=bu(j,cF(c,ca,ar,ae*ay + sin(dn)*0.9,cos(dn*1.3),mix(aC*0.8,0.98,0.35*ce),E),ac*b); } } } if(cB>0.0&&K<0.5&&Z>0.0&&w>-av*6.0 - r*1.6){ float y=1.0 - smoothstep(-p*0.6,p*0.4,f); float ai=smoothstep(-n,n,f +(H - au)/aY); float bn=cB*min(Z*cm,1.0)*y*ai*b; if(bn>0.001){ float dV=2.0*(h.z + h.w),C=(atan(v.y/h.w,v.x/h.z)/ay + 0.5)*dV; float dE=av*(0.85 + 0.3*sin(C/(r*2.7))); float gf=sin(C/(r*1.3))*av*1.4 + sin(C/(r*0.55)+ 1.3)*av*0.4; float aI=w + av*2.5 + gf; float bx=aI + sin(C/(r*0.35))*dE*1.1; vec4 N=vec4(0.0); for(int aD=0;aD<2;aD++){ float cb=aD==0?bx:aI,gj=aD==0?dE*0.32:dE*0.5; float fR=clamp(gj - abs(cb)*1.0 + 0.5*E,0.0,E)/E; float bk=clamp(cb/max(gj,1e-3),-1.0,1.0); vec3 dq=vec3(0.24,0.33,0.13)*(0.55 + 0.55*sqrt(1.0 - bk*bk))+ vec3(0.05,0.05,0.02)*smoothstep(0.2,-0.6,bk); dq*=0.9 + 0.1*sin(C*1.7 + cb); vec4 dr=vec4(dq*fR,fR); N=dr + N*(1.0 - dr.a); } float dX=clamp(1.0 - abs(aI - dE*0.9)/(dE*1.4 + E),0.0,1.0)*0.25; N=N + vec4(0.0,0.0,0.0,dX)*(1.0 - N.a); float c6=r*1.15,q=C/c6,gx=floor(q); for(int aD=0;aD<2;aD++){ float D=gx +(aD==0?(fract(q)<0.5?-1.0:1.0):0.0); float dR=M(vec2(D,3.0)); if(dR<0.12)continue; float bG=mod(D,2.0)*2.0 - 1.0; vec2 Q=vec2(C -(D + 0.5)*c6,aI); float ar=r*(0.7 + 0.35*M(vec2(D,1.0))); float O=-0.55*bG - 0.25*(dR - 0.5); vec2 fv=bW(O)*vec2(Q.x,-Q.y); fv.y -=dE*0.4; vec4 ey=di(fv,ar,M(vec2(D,2.0))*0.85,bG,E); vec2 dY=fv - vec2(0.04,-0.07)*ar; float gz=clamp(0.5 - bR(dY,ar)/(E + ar*0.07),0.0,1.0)*0.28; ey=ey + vec4(0.0,0.0,0.0,gz)*(1.0 - ey.a); N=N + ey*(1.0 - N.a); } j=bu(j,N,bn); } } return j; }
`;
var VINE_DOTS = `#version 300 es
precision highp float;in float aF;in float aQ;in float aA;out vec4 j; void main(){ float O=aF*7.0 + aQ*2.0,v=cos(O),C=sin(O),q=max(abs(cos(aF*9.0 + aQ)),0.25); vec2 c=mat2(v,C,-C,v)*(gl_PointCoord - 0.5)*aA; float ar=aQ*2.6,aw=c.y/ar + 0.5; c.x/=q; float aW=ar*0.29*pow(max(sin(3.14159*pow(clamp(aw,0.0,1.0),0.72)),0.0),0.62); float aI=max(abs(c.x)- aW,max(-aw,aw - 1.0)*ar); float B=clamp(0.5 - aI,0.0,1.0)*aF; vec3 as=mix(vec3(0.24,0.5,0.2),vec3(0.5,0.72,0.28),fract(aQ*3.7)); as*=0.8 + 0.3*step(0.0,c.x*sign(cos(aF*9.0 + aQ))); as=mix(as,vec3(0.8,0.88,0.55),(1.0 - smoothstep(0.3,0.9,abs(c.x)))*0.5); j=vec4(as*B,B); }`;
var PRESET9 = { palette: ["#3E7B35", "#5C9A43", "#2B5E2B", "#7FAF4E", "#47853B"], band: 0.3, rimStrength: 0.5, hairWidth: 0, particleSize: 5 };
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
var clamp9 = (x, a, b) => Math.min(Math.max(x, a), b);
var vine = Object.freeze({
  name: "vine",
  preset: Object.freeze({ ...PRESET9 }),
  tune(c, o) {
    const k = c.k, i = Math.max(0, o.intensity ?? 1);
    const v = (key) => o[key] ?? VINE[key];
    c.leaf = Math.max(v("leaf") * clamp9(Math.sqrt(k), 0.55, 1.4), 6);
    c.zone = v("zone");
    c.bumps = v("bumps") * k * i;
    c.fall = clamp9(v("fall"), 0, 3);
    c.vine = Math.max(v("vine"), 0);
    c.vineWidth = Math.max(v("vineWidth") * clamp9(k, 0.6, 1.4), 1);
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

// src/effects/christmas.js
var XMAS_WAVE = `
uniform float cC,bP,cD,dB,a2,bj,dg,b9,ep; float ap(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);} vec4 ag(vec4 j,vec4 az,float ac){az*=ac;return az + j*(1.0 - az.a);} float x(vec2 Q,vec2 c){return 0.0;} vec4 cn(vec2 c,float T,float eJ,float t,float fr,float E,float aZ){ float aw=a; vec2 Q=c - vec2(sin(aw*0.7 + aZ)*T*0.4,aw*eJ); vec2 Y=floor(Q/T); float ae=ap(Y + aZ),aC=ap(Y + aZ + 3.1),ce=ap(Y + aZ + 7.7); if(ae>fr)return vec4(0.0); vec2 ca=(Y + 0.2 + 0.6*vec2(aC,ce))*T + vec2(sin(aw*(1.0 + aC)+ ae*6.28)*T*0.15,0.0); float f5=t*(0.6 + 0.6*ce),aI=length(Q - ca); float O=(1.0 - smoothstep(f5*0.35,f5 + E,aI))*(0.75 + 0.25*aC); return vec4(vec3(0.97,0.98,1.0)*O,O); } vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY){ float aq=U.x/A.x,E=1.0/aq; float b=clamp(0.5 - w*aq,0.0,1.0); if(!e||i<0.001)return j; float ac=min(i*1.5,1.0)*b,aw=a; if(b>0.0){ if(b9>0.0&&f>0.0&&f<p*1.2){ float q=exp(-f/max(p*0.35,1.0))*b9; j.rgb=mix(j.rgb,vec3(0.86,0.93,1.0)*j.a + vec3(0.0),q*0.45); vec2 as=floor(c/7.0),fh=c -(as + 0.5)*7.0; float gu=ap(as),cU=max(sin(aw*7.0 + ap(as + 1.3)*40.0),0.0); float fC=max(1.0 - abs(fh.x)*abs(fh.y)*0.9 - length(fh)*0.28,0.0); j +=vec4(vec3(1.0),1.0)*step(0.93,gu)*cU*fC*q*ac; } if(cD>0.0&&f<0.0&&f>-S*1.5){ float bf=(1.0 - clamp(-f/(S*1.5),0.0,1.0))*smoothstep(0.0,cC*3.0,-f); float dk=dB,fs=min(cD,2.0)*bf; j=ag(j,cn(c,dk*9.0,26.0*V,dk*0.7,0.55*fs,E,0.0),ac); j=ag(j,cn(c,dk*6.5,40.0*V,dk,0.5*fs,E,11.0),ac); j=ag(j,cn(c,dk*11.0,62.0*V,dk*1.5,0.35*fs,E,23.0),ac); } float aG=cC,ad=f + aG*0.4; float dX=(1.0 - smoothstep(aG*0.6,aG*2.2,abs(ad + aG*1.1)))*0.3; j=ag(j,vec4(0.0,0.0,0.0,dX),ac); float B=clamp((aG - abs(ad))*aq + 0.5,0.0,1.0); if(B>0.0){ float bk=clamp(ad/aG,-1.0,1.0),eX=sqrt(1.0 - bk*bk); float C=R?atan(P.y,P.x)*H:P.x; float cE=(C + asin(bk)*aG*1.3)/bP; float ds=E/bP*1.5; float f2=smoothstep(0.5 - ds,0.5 + ds,fract(cE))- smoothstep(1.0 - ds,1.0,fract(cE))+(1.0 - smoothstep(0.0,ds,fract(cE))); float fD=smoothstep(0.18 - ds,0.18,fract(cE))- smoothstep(0.26,0.26 + ds,fract(cE)); vec3 g=mix(vec3(0.97,0.96,0.94),vec3(0.8,0.06,0.12),clamp(f2,0.0,1.0)); g=mix(g,vec3(0.12,0.5,0.22),clamp(fD,0.0,1.0)); g*=0.45 + 0.6*eX; g +=vec3(1.0)*pow(max(1.0 - abs(bk + 0.45)*3.0,0.0),3.0)*0.55; j=ag(j,vec4(g*B,B),ac); } } if(K<0.5&&Z>0.0&&b>0.0){ float y=1.0 - smoothstep(-p*0.6,p*0.4,f); float ai=smoothstep(-n,n,f +(H - au)/aY); float bn=min(Z*ep,1.0)*y*ai*b; if(bn>0.001){ if(dg>0.0){ float aV=v.y + h.w*0.5,cJ=dg; float ae=cJ*(0.7 + 0.2*sin(v.x/(cJ*1.9))+ 0.12*sin(v.x/(cJ*0.7)+ 1.3)); if(aV<cJ*3.0){ float cK=clamp((ae - aV)*aq + 0.5,0.0,1.0); float dr=cJ*1.3,fq=floor(v.x/dr),fY=v.x -(fq + 0.5)*dr; float ct=cJ*(0.4 + 1.4*ap(vec2(fq,5.0)))*step(0.35,ap(vec2(fq,8.0))); float gk=aV - ae*0.85,gg=dr*0.16*(1.0 - gk/max(ct,1e-3)); float fU=gk>0.0&&ct>0.0?clamp((gg - abs(fY))*aq + 0.5,0.0,1.0):0.0; vec3 fV=mix(vec3(0.75,0.88,1.0),vec3(1.0),0.5 + 0.5*sin(fY/max(gg,1e-3)*1.5)); j=ag(j,vec4(fV*fU*0.8,fU*0.8),bn); vec3 fA=mix(vec3(0.74,0.83,0.95),vec3(1.0),smoothstep(0.0,ae*0.8,ae - aV)); float eH=clamp((ae + cJ*0.35 - aV)*aq,0.0,1.0)*(1.0 - cK)*0.25; j=ag(j,vec4(0.0,0.0,0.0,eH),bn); j=ag(j,vec4(fA*cK,cK),bn); } } if(a2>0.0){ float dj=bj*0.24,ax=dj*1.0 + 1.0; float dV=2.0*(h.z + h.w),C=(atan(v.y/h.w,v.x/h.z)/6.28318 + 0.5)*dV; float q=C/bj,bz=fract(q),gb=dj*0.9*4.0*bz*(1.0 - bz); float aI=w + ax + gb; if(aI>-dj*4.5){ float er=clamp((0.7 - abs(aI))*aq + 0.5,0.0,1.0)*0.9; vec4 N=vec4(vec3(0.07,0.2,0.1)*er,er); float D=floor(q + 0.5),dF=(q - D)*bj; float fK=-(w + ax); float dR=ap(vec2(D,2.0)),cU=0.55 + 0.45*sin(aw*(2.0 + 2.0*dR)+ dR*40.0); float cK=mod(D,4.0); vec3 fM=cK<1.0?vec3(1.0,0.16,0.14):cK<2.0?vec3(1.0,0.75,0.2):cK<3.0?vec3(0.2,0.85,0.35):vec3(0.3,0.55,1.0); vec2 et=vec2(dF,fK - dj*1.05); float go=length(et/vec2(dj*0.42,dj*0.7))- 1.0; float dH=clamp(-go*dj*0.5*aq + 0.5,0.0,1.0); float cT=clamp((dj*0.22 - abs(dF))*aq + 0.5,0.0,1.0)*clamp((dj*0.4 - abs(fK - dj*0.25))*aq + 0.5,0.0,1.0); vec3 e5=fM*(0.35 + 0.75*cU)+ vec3(1.0)*pow(max(1.0 - length(et/dj - vec2(-0.12,-0.2))*2.2,0.0),2.0)*0.8*cU; vec4 fN=vec4(e5*dH,dH); N=fN + N*(1.0 - fN.a); N=vec4(vec3(0.1,0.25,0.12)*cT,cT)+ N*(1.0 - cT); float aJ=exp(-dot(et,et)/(dj*dj*2.2))*cU*0.75; j=ag(j,N,bn*a2); j +=vec4(fM*aJ,0.0)*bn*min(a2,1.0); } } } } return j; }
`;
var XMAS_DOTS = `#version 300 es
precision highp float;in float aF;in float aQ;in float aA;out vec4 j; void main(){ vec2 c=(gl_PointCoord - 0.5)*aA; float O=atan(c.y,c.x)+ aF*2.0 + aQ,t=length(c),aG=aQ*1.5; float C=mod(O,1.0471976)- 0.5235988; vec2 Q=vec2(cos(C),sin(C))*t; float fL=abs(Q.y); vec2 aa=vec2(Q.x - aG*0.55,abs(Q.y)); float gp=abs(dot(aa,vec2(-0.5,0.866))); float aI=min(fL,(Q.x>aG*0.55&&Q.x<aG*0.85)?gp:1e3); float B=clamp(0.9 - aI,0.0,1.0)*step(t,aG)+ clamp(aG*0.18 - t + 0.5,0.0,1.0); B=clamp(B,0.0,1.0)*aF; j=vec4(vec3(0.92,0.96,1.0)*B,B); }`;
var PRESET10 = { palette: ["#C8102E", "#F4F1EA", "#1E7B3C", "#E8B84A"], band: 0.3, rimStrength: 0.5, hairWidth: 0, particleSize: 5 };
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
var clamp10 = (x, a, b) => Math.min(Math.max(x, a), b);
var christmas = Object.freeze({
  name: "christmas",
  preset: Object.freeze({ ...PRESET10 }),
  tune(c, o) {
    const k = c.k, s = clamp10(Math.sqrt(k), 0.55, 1.4);
    const v = (key) => o[key] ?? CHRISTMAS[key];
    c.cane = Math.max(v("cane") * s, 2);
    c.stripe = Math.max(v("stripe") * s, 3);
    c.snow = clamp10(v("snow"), 0, 3);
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

// src/effects/vice.js
var VICE_WAVE = `
uniform float eU,b7,b8,bO,cA,ej,ek; float M(float aE){return fract(sin(aE*127.1)*43758.5453);} vec2 fG(vec2 c,float O){float v=cos(O),C=sin(O);return vec2(v*c.x + C*c.y,-C*c.x + v*c.y);} float eW(vec2 c,vec2 X,float ae,float cP,float E){ float aw=clamp((X.y - c.y)/ae,0.0,1.0); float gr=X.x + cP*ae*aw*aw,aW=ae*(0.035 - 0.015*aw); float eK=(c.y<=X.y&&c.y>=X.y - ae)?clamp((aW - abs(c.x - gr))/E + 0.5,0.0,1.0):0.0; vec2 aV=vec2(X.x + cP*ae,X.y - ae); float bz=0.0,ar=ae*0.55; for(int D=0;D<7;D++){ float O=-0.2 + float(D)*0.52 + cP*0.4; vec2 Q=fG(c - aV,O); Q.y -=0.55*Q.x*Q.x/ar; float bk=clamp(Q.x/ar,0.0,1.0),fk=ar*0.1*sin(3.14159*pow(bk,0.7)); float aI=abs(Q.y)- fk; bz=max(bz,(Q.x>0.0&&Q.x<ar)?clamp(-aI/E + 0.5,0.0,1.0):0.0); } return max(eK,bz); } vec3 dC(vec2 v,vec2 gE,float E){ float cJ=gE.y,dE=gE.x,fI=(v.y + cJ*0.5)/cJ,ew=0.64; vec3 bX=mix(vec3(0.20,0.08,0.38),vec3(0.93,0.27,0.58),smoothstep(0.0,ew*0.75,fI)); bX=mix(bX,vec3(1.0,0.62,0.30),smoothstep(ew*0.55,ew,fI)); float aG=min(dE,cJ)*0.3*eU,cg=(ew - 0.5)*cJ; vec2 u=v - vec2(dE*0.12,cg); float w=length(u)- aG; float as=clamp((u.y + aG)/(2.0*aG),0.0,1.0); float e4=fract((u.y/aG)*3.5),dO=smoothstep(0.35,1.0,as)*0.55; float gd=clamp(-w/E + 0.5,0.0,1.0)*(u.y<0.0||e4>dO?1.0:0.0)*step(u.y,0.0); vec3 dq=mix(vec3(1.0,0.93,0.45),vec3(1.0,0.32,0.55),as); vec3 g=mix(bX,dq,gd)+ vec3(1.0,0.5,0.4)*exp(-max(w,0.0)/(aG*0.6))*0.35*step(v.y,cg); if(v.y>cg){ float cq=(v.y - cg)/max(cJ*0.5 - cg,1.0); vec3 gc=mix(vec3(0.10,0.30,0.42),vec3(0.04,0.12,0.22),cq); float e1=floor((v.y - cg)/(2.0 + cq*6.0)),cI=sin(e1*1.7 + a*3.0)*aG*0.15; float bH=step(abs(u.x + cI),aG*(1.0 - cq*0.6)*(0.4 + 0.6*M(e1)))*step(0.35,fract((v.y - cg)/(2.0 + cq*6.0))); g=mix(gc,mix(vec3(1.0,0.55,0.45),vec3(1.0,0.8,0.5),1.0 - cq),bH*(1.0 - cq*0.7)); g=mix(g,bX,exp(-(v.y - cg)/1.5)*0.6); } if(b7>0.0){ float fz=0.0,aE=floor(b7 + 0.5); for(int D=0;D<4;D++){ if(float(D)>=aE)break; float cd=float(D),bG=mod(cd,2.0)<1.0?-1.0:1.0; float ad=bG*dE*(0.30 + 0.12*floor(cd/2.0))+ dE*0.04*M(cd); float ae=cJ*(0.42 + 0.12*M(cd + 3.0)); fz=max(fz,eW(v,vec2(ad,cg + cJ*0.04),ae,-bG*0.18,E)); } g=mix(g,vec3(0.10,0.04,0.16),fz); } return g; } float x(vec2 Q,vec2 c){return 0.0;} vec4 F(vec4 j,vec2 c,vec2 v,float w,float f,vec2 P,float aY){ float aq=U.x/A.x,E=1.0/aq; float b=clamp(0.5 - w*aq,0.0,1.0); if(!e||i<0.001)return j; float ac=min(i*1.5,1.0)*b; if(b>0.0){ float gm=S*1.4*bO,t=-f; if(b8>0.0&&t>0.0&&t<gm){ float O=(1.0 - smoothstep(gm*0.45,gm,t))*smoothstep(0.0,4.0,t)*min(b8,1.0)*ac; vec3 dq=dC(v,h.zw,E); float f0=max(j.a,b); j=mix(j,vec4(dq*f0,f0),O); } float ad=f + 2.0,C=R?atan(P.y,P.x)*H:P.x; vec3 aB=mix(vec3(1.0,0.62,0.25),vec3(1.0,0.25,0.6),0.5 + 0.5*sin(C*0.012/V + a*0.8)); float bd=exp(-ad*ad/6.0),cO=exp(-abs(ad)/max(ej,1.0)); j +=vec4(aB*cO*0.8 + mix(aB,vec3(1.0,0.95,0.85),0.6)*bd,bd*0.8)*ac; } if(K<0.5&&Z>0.0&&cA>0.0&&b>0.0){ float y=1.0 - smoothstep(-p*0.6,p*0.4,f); float ai=smoothstep(-n,n,f +(H - au)/aY); float bn=min(Z*ek,1.0)*y*ai*b*min(cA,1.5); if(bn>0.001){ float e6=0.93 + 0.07*sin(a*80.0); float be=w + 4.0,bx=w + 9.0; float fO=exp(-be*be/1.4),fP=exp(-bx*bx/1.4); float gv=exp(-abs(be)/5.0)*0.6,aC=exp(-abs(bx)/5.0)*0.6; vec3 dW=vec3(1.0,0.24,0.65),d0=vec3(0.18,0.9,0.8); j +=vec4(dW*gv + mix(dW,vec3(1.0),0.6)*fO + d0*aC + mix(d0,vec3(1.0),0.6)*fP,(fO + fP)*0.8)*bn*e6; } } return j; }
`;
var VICE_DOTS = `#version 300 es
precision highp float;in float aF;in float aQ;in float aA;out vec4 j; void main(){ float t=length(gl_PointCoord - 0.5)*aA,aG=aQ*1.2; float B=clamp(aG*0.55 - t + 0.5,0.0,1.0),aJ=exp(-t/max(aG*0.5,0.5))*0.7; float ae=fract(aQ*7.31); vec3 g=ae<0.4?vec3(1.0,0.3,0.65):ae<0.75?vec3(1.0,0.65,0.3):vec3(0.25,0.92,0.82); vec3 v=mix(g,vec3(1.0,0.97,0.9),B*0.6)*B + g*aJ*(1.0 - B); j=vec4(v*aF,max(B,aJ*0.6)*aF); }`;
var PRESET11 = { palette: ["#FF3EA5", "#2DE2C8", "#FF9A3C", "#7A3CFF"], band: 0.25, rimStrength: 0.55, hairWidth: 0, particleSize: 4 };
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
var clamp11 = (x, a, b) => Math.min(Math.max(x, a), b);
var vice = Object.freeze({
  name: "vice",
  preset: Object.freeze({ ...PRESET11 }),
  tune(c, o) {
    const k = c.k, s = clamp11(Math.sqrt(k), 0.55, 1.4);
    const v = (key) => o[key] ?? VICE[key];
    c.scene = clamp11(v("scene"), 0, 1);
    c.zone = clamp11(v("zone"), 0.2, 3);
    c.sun = clamp11(v("sun"), 0.2, 2);
    c.palms = clamp11(Math.round(v("palms")), 0, 4);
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
  BORDER,
  BURN,
  CHRISTMAS,
  ELECTRIC,
  GLASS,
  HALFTONE,
  INK,
  METAL,
  PALETTES,
  PIXEL,
  PRESETS,
  VICE,
  VINE,
  WATER,
  burn,
  christmas,
  distortionWave,
  electric,
  electricBorder,
  frameState,
  glass,
  halftone,
  ink,
  metal,
  pixel,
  prepareWave,
  scaleConfig,
  setWaveDefaults,
  snapshotElement,
  totalDuration,
  vice,
  vine,
  warmupWave,
  water,
  waveOnClick
};
