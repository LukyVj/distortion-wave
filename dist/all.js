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
out vec2 cE; void main(){vec2 c=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));cE=c;gl_Position=vec4(c*2.0 - 1.0,0.0,1.0);}`;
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
precision highp float;in vec2 cE;uniform sampler2D cU;uniform float fz;out vec4 k; void main(){k=textureLod(cU,cE,fz);}`;
var FS_BLUR = `#version 300 es
precision highp float;in vec2 cE;uniform sampler2D cU;uniform vec2 eR;uniform float bL;out vec4 k; void main(){ float bd=min(ceil(bL*3.0),32.0);vec4 M=vec4(0.0);float f9=0.0; for(int J=-32;J<=32;J++){float eu=float(J);if(abs(eu)>bd)continue; float aU=exp(-0.5*eu*eu/(bL*bL));M +=textureLod(cU,cE + eR*eu,0.0)*aU;f9 +=aU;} k=M/f9; }`;
var FS_MAIN = `#version 300 es
precision highp float;precision highp int; uniform vec2 x,S; uniform sampler2D I,bv,bb,H,bu,ba; uniform vec4 m,l,g,L; uniform int aQ; uniform bool eK; uniform float eL,K; uniform bool e,O; uniform vec2 b1; uniform float de,ea,G,b2,a,eb,bW,eQ,j,Y,at,cf,cg,U,dd; uniform float fy,d2,dX,aZ,aL,ce,bR; uniform float p,D,eJ,dc,n,dz,ct; uniform vec3 a0[8];uniform int aq; out vec4 aj; const float ay=6.28318530718;
#ifdef FX
float u(vec2 W,vec2 c); vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX);
#endif
mat2 bT(float T){float B=cos(T),A=sin(T);return mat2(B,A,-A,B);} float c1(vec2 c){return fract(52.9829189*fract(dot(c,vec2(0.06711056,0.00583715))));} float dL(float ac){return fract(sin(ac*127.1)*43758.5453);} float cF(float ac){float J=floor(ac),q=fract(ac);return mix(dL(J),dL(J + 1.0),q*q*(3.0 - 2.0*q))*2.0 - 1.0;} float t(vec2 c,vec2 Z,vec4 s){ s.xy=(c.x>0.0)?s.xy:s.zw;s.x=(c.y>0.0)?s.x:s.y; vec2 W=abs(c)- Z + s.x;return min(max(W.x,W.y),0.0)+ length(max(W,0.0))- s.x; } struct a2{float d;vec2 n;vec2 q;float g;}; a2 an(vec2 c){ vec2 W=bT(-de)*(c - b1);float fR=W.x*b2; vec2 ci=vec2(max(abs(fR)- ea,0.0),W.y);float cq=max(length(ci),1e-3); vec2 dK=vec2(ci.x*sign(W.x)*b2,ci.y)/cq;float as=max(length(dK),1e-3); float eo; if(O){float T=atan(W.y,W.x);eo=0.5*sin(3.0*T + a*1.3)+ 0.3*sin(5.0*T - a*0.9 + 2.1)+ 0.2*sin(2.0*T + a*2.0);} else{float A=fR*0.005/U;eo=0.7*cF(A + a*0.8)+ 0.3*cF(A*2.3 - a*1.1 + 5.0);} a2 q;q.d=(cq - G)/as + eb*eo;q.n=bT(de)*(dK/as);q.q=W;q.g=as;
#ifdef FX
q.d +=u(W,c);
#endif
return q; } vec2 dm(vec2 C){ vec2 a5=g.zw*0.5,B=C -(g.xy + a5); float aw=t(B,a5,L); if(aw<-2.0)return C; vec2 as=vec2(t(B + vec2(0.5,0.0),a5,L)- t(B - vec2(0.5,0.0),a5,L), t(B + vec2(0.0,0.5),a5,L)- t(B - vec2(0.0,0.5),a5,L)); return C - as/max(length(as),1e-4)*(aw + 2.0); } vec4 F(sampler2D A,vec4 aI,vec2 c,vec2 C){ vec2 W=(c - aI.xy)/aI.zw; if(W.x<0.0||W.y<0.0||W.x>1.0||W.y>1.0)return vec4(0.0); if(C!=c&&K<0.5)C=dm(C); return textureLod(A,clamp((C - aI.xy)/aI.zw,0.0,1.0),0.0); } vec4 ab(sampler2D gr,sampler2D eD,sampler2D eE,vec4 aI,vec2 c,vec2 C,float aK,float aJ){ vec4 B=F(gr,aI,c,C); if(aK>0.0)B=mix(B,F(eD,aI,c,C),aK); if(aJ>0.0)B=mix(B,F(eE,aI,c,C),aJ); return B; } vec4 bD(vec2 c,vec2 C,vec2 a6,float aK,float aJ){ if(dot(a6,a6)<0.01)return ab(I,bv,bb,m,c,C,aK,aJ); vec4 s=ab(I,bv,bb,m,c,C + a6,aK,aJ),as=ab(I,bv,bb,m,c,C,aK,aJ),Z=ab(I,bv,bb,m,c,C - a6,aK,aJ); return vec4(s.r,as.g,Z.b,max(max(s.a,as.a),Z.a)); } vec4 bC(vec2 c,vec2 C,vec2 a6,float aK,float aJ){ if(dot(a6,a6)<0.01)return ab(H,bu,ba,l,c,C,aK,aJ); vec4 s=ab(H,bu,ba,l,c,C + a6,aK,aJ),as=ab(H,bu,ba,l,c,C,aK,aJ),Z=ab(H,bu,ba,l,c,C - a6,aK,aJ); return vec4(s.r,as.g,Z.b,max(max(s.a,as.a),Z.a)); } vec3 i(float a7){ float ac=fract(a7)*float(aq);int J=min(int(floor(ac)),aq - 1);int aC=(J + 1)%aq; return mix(a0[J],a0[aC],smoothstep(0.0,1.0,fract(ac))); } vec3 d(vec3 B){ float aA=B.x + 0.3963377774*B.y + 0.2158037573*B.z,be=B.x - 0.1055613458*B.y - 0.0638541728*B.z,A=B.x - 0.0894841775*B.y - 1.2914855480*B.z; aA=aA*aA*aA;be=be*be*be;A=A*A*A; vec3 bE=clamp(vec3(4.0767416621*aA - 3.3077115913*be + 0.2309699292*A,-1.2684380046*aA + 2.6097574011*be - 0.3413193965*A,-0.0041960863*aA - 0.7034186147*be + 1.7076147010*A),0.0,1.0); return mix(12.92*bE,1.055*pow(bE,vec3(1.0/2.4))- 0.055,step(vec3(0.0031308),bE)); } 
/*@FX*/
 vec4 eV(vec4 k,vec2 c,vec2 B,float z,a2 q){
#ifdef FX
k=E(k,c,B,z,q.d,q.q,q.g);
#endif
return k; } void main(){ vec2 c=vec2(gl_FragCoord.x,S.y - gl_FragCoord.y)*(x.x/S.x); float e8=(c1(gl_FragCoord.xy)- 0.5)/255.0; vec2 B=c -(g.xy + g.zw*0.5); float z=t(B,g.zw*0.5,L); float cb=clamp(0.5 - z*(S.x/x.x),0.0,1.0); float cY=eK?cb:1.0; if(aQ==0||aQ==2||aQ==3){ vec4 T=F(I,m,c,c),Z=F(H,l,c,c); vec4 ci=(aQ==0?T:aQ==2?Z:mix(T,Z,eL))*cY; aj=vec4(ci.rgb + e8*ci.a,ci.a);return; } a2 q=an(c); vec2 s=c - b1;float dp=max(length(s),1.0); float ca=cg>0.0?smoothstep(cg*0.9,cg*1.8,dp):1.0; vec4 h=vec4(0.0); if(aQ==1){ float aa=q.d/(d2*(q.d>0.0?0.8:1.6)); vec2 cX=q.n*(bW*fy*exp(-aa*aa)*ca); vec2 dV=(s/dp)*(eQ*(dp/(dp + 60.0*U))*exp(-dp/(700.0*U))*ca); vec2 C=c - cX + dV; vec2 a6=(cX*0.5 - dV*exp(-dp/(240.0*U)))*dX; float fP=q.d/(q.d>0.0?ce:bR); float eU=bW*aZ*exp(-fP*fP)*ca; float aK=smoothstep(0.0,aL,eU); float aJ=aZ>aL?smoothstep(aL,aZ,eU):0.0; float bq=e?smoothstep(-dd,dd,q.d):1.0; if(bq>=0.999)h=bD(c,C,a6,aK,aJ); else if(bq<=0.001)h=bC(c,C,a6,aK,aJ); else h=mix(bC(c,C,a6,aK,aJ),bD(c,C,a6,aK,aJ),bq); float gd=mix(F(H,l,c,c).a,F(I,m,c,c).a,bq); h*=min(1.0,gd/max(h.a,1e-4))*cY; } if(K>0.5){ float eH=max(F(H,l,c,c).a,F(I,m,c,c).a); float b9=max(F(ba,l,c,c).a,F(bb,m,c,c).a); cb*=max(eH,smoothstep(0.02,0.5,b9)*0.8); } float ae=max(-z,0.0); float al=q.q.x*0.0065/U,dC=atan(q.q.y,q.q.x); float ey=O?0.5 + 0.5*sin(2.0*dC + a*1.4)*cos(dC - a*0.6 + 0.8) :0.5 + 0.5*sin(al*1.4 + a*1.3)*cos(al*0.7 - a*0.6 + 0.8); float a3=0.0; if(j>0.0&&q.d<p){ if(q.d>=0.0){float ac=q.d/p;a3=exp(-4.5*ac*ac);} else{float ac=clamp(-q.d/(D*mix(0.55,1.35,ey)),0.0,1.0);a3=pow(1.0 - ac,2.4);} a3*=j*eJ*ca; } float aF=atan(B.y/g.w,B.x/g.z); float cd=0.0,bs=0.0,bh=0.5; if(Y>0.0&&K<0.5&&ae<dc*4.5){ float ez=0.5*sin(aF*3.0 + a*0.7)+ 0.3*sin(aF*5.0 - a*1.2 + 2.0)+ 0.2*sin(aF*9.0 + a*2.3 + 4.0); float c7=max(1.0 + dz*0.55*ez,0.15); float fL=ae/(dc*c7); float v=1.0 - smoothstep(-p*0.6,p*0.4,q.d); float ai=smoothstep(-n,n,q.d +(G - at)/q.g); bh=0.5 + 0.5*sin(a*3.2 - aF*4.0); cd=exp(-fL*fL)*v*ai*Y*(0.72 + 0.28*bh); float fp=1.0 - smoothstep(ct*0.5,ct*0.5 + 0.8,ae); float cM=smoothstep(-n,n,q.d +(G - cf)/q.g); bs=fp*v*cM*Y*0.85*mix(0.55,1.0,smoothstep(0.2,1.4,c7)); } float T=(1.0 -(1.0 - a3)*(1.0 - cd))*cb; bs*=cb; if(T + bs<0.0005){aj=eV(vec4(h.rgb + e8*h.a,h.a),c,B,z,q);return;} float fb=0.6 +(O?dC/ay:al*0.22)+ a*0.12 + q.d*0.0016/U; vec3 ad=i(fb); ad.x +=0.10*exp(-pow((q.d - 28.0*U)/(48.0*U),2.0))- 0.12*exp(-pow((q.d + 90.0*U)/(70.0*U),2.0)); ad.yz*=1.2; ad=mix(ad,vec3(0.985,0.0,0.0),0.65*exp(-pow((q.d + 6.0*U)/max(24.0*U,3.0),2.0))); vec3 bF=i(aF/ay + a*0.25 + ae*0.0012/U);bF.yz*=1.1; ad=mix(ad,bF,cd/(cd + a3 + 1e-4)); float cK=clamp(T,0.0,1.0); vec4 k=vec4(d(ad)*cK,cK)+ h*(1.0 - cK); float fg=clamp(bs,0.0,1.0); k=vec4(mix(d(bF),vec3(1.0),0.6 + 0.35*bh)*fg,fg)+ k*(1.0 - fg); aj=eV(vec4(k.rgb + e8*2.0*k.a,k.a),c,B,z,q); }`;
var VS_DOTS = `#version 300 es
layout(location=0)in vec4 by;uniform vec2 x;uniform float bJ;out float ax;out float aD;out float aB; void main(){gl_Position=vec4(by.x/x.x*2.0 - 1.0,1.0 - by.y/x.y*2.0,0.0,1.0); aB=ceil((by.z + 1.0)*bJ)+ 2.0;gl_PointSize=aB;aD=by.z*0.5*bJ;ax=by.w;}`;
var FS_DOTS = `#version 300 es
precision highp float;in float ax;in float aD;in float aB;out vec4 k; void main(){float s=length(gl_PointCoord - 0.5)*aB;float y=clamp(aD - s + 0.5,0.0,1.0);k=vec4(vec3(y*ax),y*ax);}`;
var FS_DOTS_SQUARE = `#version 300 es
precision highp float;in float ax;in float aD;in float aB;out vec4 k; void main(){vec2 aw=abs(gl_PointCoord - 0.5)*aB;float y=clamp(aD - max(aw.x,aw.y)+ 0.5,0.0,1.0);k=vec4(vec3(y*ax),y*ax);}`;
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
    gl.uniform1i(this.copy.u("cU"), 0);
    gl.uniform1f(this.copy.u("fz"), Math.log2(scale));
    this.pass(this.copy, A.fb, bw, bh);
    gl.useProgram(this.blur.p);
    gl.uniform1i(this.blur.u("cU"), 0);
    gl.uniform1f(this.blur.u("bL"), Math.max(sigma / scale, 0.01));
    gl.bindTexture(gl.TEXTURE_2D, A.tex);
    gl.uniform2f(this.blur.u("eR"), 1 / bw, 0);
    this.pass(this.blur, B.fb, bw, bh);
    gl.bindTexture(gl.TEXTURE_2D, B.tex);
    gl.uniform2f(this.blur.u("eR"), 0, 1 / bh);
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
    gl.uniform3fv(prog.u("a0[0]"), this.pal);
    gl.uniform1i(prog.u("aq"), Math.min(cols.length, 8));
  }
  /** shape: none (round), 'square', or an effect's own fragment shader for the sparks (vA, vR, vPt in, o out). */
  drawDots(f, shape) {
    if (!(f.dotCount > 0)) return;
    const gl = this.gl, d = shape ? (this.dotShapes ||= {})[shape] ||= program(gl, VS_DOTS, shape === "square" ? FS_DOTS_SQUARE : shape) : this.dots;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(d.p);
    gl.uniform2f(d.u("x"), f.w, f.h);
    gl.uniform1f(d.u("bJ"), f.dpr);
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
    [["I", old.sharp], ["bv", old.near], ["bb", old.far], ["H", nxt.sharp], ["bu", nxt.near], ["ba", nxt.far]].forEach(([n, t], i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1i(u(n), i);
    });
    const R = f.rects, v4 = (n, r) => gl.uniform4f(u(n), r.x, r.y, r.w, r.h);
    gl.uniform2f(u("x"), f.w, f.h);
    gl.uniform2f(u("S"), W, H);
    v4("m", R.old);
    v4("l", R.new || R.old);
    v4("g", R.shape);
    gl.uniform4f(u("L"), R.radii.br, R.radii.tr, R.radii.bl, R.radii.tl);
    gl.uniform1i(u("aQ"), f.mode);
    gl.uniform1f(u("eL"), f.fade || 0);
    gl.uniform1f(u("K"), R.boxless ? 1 : 0);
    gl.uniform1i(u("eK"), R.clipped ? 1 : 0);
    const s = f.s, c = f.cfg;
    if (s) {
      gl.uniform1i(u("e"), s.launched ? 1 : 0);
      gl.uniform1i(u("O"), s.ring ? 1 : 0);
      gl.uniform2f(u("b1"), s.ox, s.oy);
      const fl = {
        de: s.tilt,
        ea: s.spine,
        G: s.radius,
        b2: s.squash,
        a: s.time,
        eb: s.swell,
        bW: s.energy,
        eQ: s.pull,
        j: s.glow,
        Y: s.rim,
        at: s.clear,
        cf: s.hairClear,
        cg: s.hold,
        U: c.k,
        dd: c.seam,
        fy: c.amplitude,
        d2: c.lensWidth,
        dX: c.aberration,
        aZ: c.blur,
        aL: c.blurNear,
        ce: c.blurAhead,
        bR: c.blurBehind,
        p: c.lead,
        D: c.tail,
        eJ: c.band,
        dc: c.rimWidth,
        n: c.rimSoftness,
        dz: c.uneven,
        ct: c.hairWidth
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
const float cW=1.5707963; float c1(vec2 c){return fract(52.9829189*fract(dot(c,vec2(0.06711056,0.00583715))));} float dL(float ac){return fract(sin(ac*127.1)*43758.5453);} float t(vec2 c,vec2 Z,vec4 s){ s.xy=(c.x>0.0)?s.xy:s.zw;s.x=(c.y>0.0)?s.x:s.y; vec2 W=abs(c)- Z + s.x;return min(max(W.x,W.y),0.0)+ length(max(W,0.0))- s.x; } float cP(vec2 Z,vec4 s){ return 4.0*(Z.x + Z.y)- 2.0*(s.x + s.y + s.z + s.w)+ cW*(s.x + s.y + s.z + s.w); } float eC(vec2 c,vec2 Z,vec4 s){ float bm=2.0*Z.x - s.w - s.y,c3=2.0*Z.y - s.y - s.x,cm=2.0*Z.x - s.x - s.z,aH=2.0*Z.y - s.z - s.w; float eD=bm,eE=eD + cW*s.y,fY=eE + c3,fZ=fY + cW*s.x,f0=fZ + cm,f1=f0 + cW*s.z,gs=f1 + aH; if(c.x>Z.x - s.y&&c.y<-Z.y + s.y)return eD +(clamp(atan(c.y + Z.y - s.y,c.x - Z.x + s.y),-cW,0.0)+ cW)*s.y; if(c.x>Z.x - s.x&&c.y>Z.y - s.x)return fY + clamp(atan(c.y - Z.y + s.x,c.x - Z.x + s.x),0.0,cW)*s.x; if(c.x<-Z.x + s.z&&c.y>Z.y - s.z)return f0 +(clamp(atan(c.y - Z.y + s.z,c.x + Z.x - s.z),cW,2.0*cW)- cW)*s.z; if(c.x<-Z.x + s.w&&c.y<-Z.y + s.w){ float T=atan(c.y + Z.y - s.w,c.x + Z.x - s.w);if(T>0.0)T -=4.0*cW; return gs +(clamp(T,-2.0*cW,-cW)+ 2.0*cW)*s.w; } float gh=Z.x - abs(c.x),gi=Z.y - abs(c.y); if(gi<gh)return c.y<0.0?clamp(c.x + Z.x - s.w,0.0,bm):fZ + clamp(Z.x - s.x - c.x,0.0,cm); return c.x>0.0?eE + clamp(c.y + Z.y - s.y,0.0,c3):f1 + clamp(Z.y - s.z - c.y,0.0,aH); } float ao(vec3 c){c=fract(c*0.3183099 + vec3(0.1,0.2,0.3));c*=17.0;return fract(c.x*c.y*c.z*(c.x + c.y + c.z));} float dO(vec3 ac){ vec3 J=floor(ac),q=fract(ac);q=q*q*(3.0 - 2.0*q); return mix(mix(mix(ao(J),ao(J + vec3(1,0,0)),q.x),mix(ao(J + vec3(0,1,0)),ao(J + vec3(1,1,0)),q.x),q.y), mix(mix(ao(J + vec3(0,0,1)),ao(J + vec3(1,0,1)),q.x),mix(ao(J + vec3(0,1,1)),ao(J + vec3(1,1,1)),q.x),q.y),q.z); } float dJ(vec3 c){float A=0.0,T=0.5;for(int J=0;J<5;J++){A +=T*dO(c);c=c*2.03 + vec3(13.1,7.7,3.3);T*=0.5;}return A/0.96875;} uniform vec3 a0[8];uniform int aq; vec3 i(float a7){ float ac=fract(a7)*float(aq);int J=min(int(floor(ac)),aq - 1);int aC=(J + 1)%aq; return mix(a0[J],a0[aC],smoothstep(0.0,1.0,fract(ac))); } vec3 d(vec3 B){ float aA=B.x + 0.3963377774*B.y + 0.2158037573*B.z,be=B.x - 0.1055613458*B.y - 0.0638541728*B.z,A=B.x - 0.0894841775*B.y - 1.2914855480*B.z; aA=aA*aA*aA;be=be*be*be;A=A*A*A; vec3 bE=clamp(vec3(4.0767416621*aA - 3.3077115913*be + 0.2309699292*A,-1.2684380046*aA + 2.6097574011*be - 0.3413193965*A,-0.0041960863*aA - 0.7034186147*be + 1.7076147010*A),0.0,1.0); return mix(12.92*bE,1.055*pow(bE,vec3(1.0/2.4))- 0.055,step(vec3(0.0031308),bE)); } uniform float ec,a9,bH,d9,bI,b0; vec4 eq(float z,float A,float fB,float ap,float aa,float c0){ if(aa<=0.001||abs(z - b0)>a9*6.0 + bH*3.0)return vec4(0.0); float f6=6.2831853*A/fB,bd=fB/(6.2831853*d9); vec3 W=vec3(cos(f6)*bd,sin(f6)*bd,ap*bI); float eA=dJ(W)- 0.5,ft=dJ(W*1.9 + vec3(4.1,1.7,ap*bI*0.7))- 0.5; float e6=z - b0,b5=e6 + eA*2.4*bH,cI=e6 + ft*2.0*bH; float aU=max(ec,0.6); float bg=exp(-(b5*b5)/(aU*aU))+ 0.55*exp(-(cI*cI)/(aU*aU*0.5)); float aG=0.6*exp(-(b5*b5)/(a9*a9))+ 0.28*exp(-abs(e6)/(a9*2.2)); vec3 ad=i(A/fB + eA*0.4 + ap*0.03);ad.yz*=1.15; vec3 bf=d(ad); vec3 fh=mix(bf,vec3(1.0),0.72 + 0.28*c0); float dl=clamp(aG*aa,0.0,1.0),dF=clamp(bg*aa*(1.0 + c0),0.0,1.0); vec4 k=vec4(bf*dl,dl); return vec4(fh*dF,dF)+ k*(1.0 - dF); }
`;
var FS_BORDER = `#version 300 es
precision highp float;precision highp int; uniform vec2 eS; uniform float bJ,a,d3; uniform vec4 g,L; out vec4 aj;
${COMMON}
void main(){ vec2 c=vec2(gl_FragCoord.x,eS.y*bJ - gl_FragCoord.y)/bJ; vec2 a5=g.zw*0.5,B=c -(g.xy + a5); float z=t(B,a5,L); float fB=cP(a5,L),A=eC(B,a5,L); vec4 dI=eq(z,A,fB,a,d3,0.0); aj=vec4(dI.rgb +(c1(gl_FragCoord.xy)- 0.5)/255.0*dI.a,dI.a); }`;
var ELECTRIC_WAVE = `
uniform float c8,bi,aM,du,w,ah,dY,c9,cs; float am(vec3 c){c=fract(c*0.3183099 + vec3(0.1,0.2,0.3));c*=17.0;return fract(c.x*c.y*c.z*(c.x + c.y + c.z));} float cn(vec3 ac){ vec3 J=floor(ac),q=fract(ac);q=q*q*(3.0 - 2.0*q); return mix(mix(mix(am(J),am(J + vec3(1,0,0)),q.x),mix(am(J + vec3(0,1,0)),am(J + vec3(1,1,0)),q.x),q.y), mix(mix(am(J + vec3(0,0,1)),am(J + vec3(1,0,1)),q.x),mix(am(J + vec3(0,1,1)),am(J + vec3(1,1,1)),q.x),q.y),q.z); } float b7(vec3 c,int fS){ float A=0.0,T=0.5,aT=0.0; for(int J=0;J<5;J++){if(J>=fS)break;A +=T*cn(c);aT +=T;c=c*2.03 + vec3(13.1,7.7,3.3);T*=0.5;} return A/aT; } float u(vec2 W,vec2 c){ if(!e)return 0.0; return(b7(vec3(W/bi,a*aM),3)- 0.5)*2.0*c8; } vec3 aP(float a7,float c0){vec3 ad=i(a7);ad.yz*=1.15;return mix(d(ad),vec3(1.0),c0);} vec4 br(vec3 bS,float T,vec4 k){T=clamp(T,0.0,1.0);return vec4(bS*T,T)+ k*(1.0 - T);} vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX){ float b=clamp(0.5 - z*(S.x/x.x),0.0,1.0); if(b<=0.0)return k; float cZ=0.7 + 0.3*cn(vec3(a*19.0,3.7,0.0)); float aU=max(du,0.5); if(e&&j>0.001&&abs(f)<ah*3.0 + w*3.0 + c8){ vec3 ac=vec3(N/(bi*0.55),a*aM*1.6); float eA=b7(ac,4)- 0.5,ft=b7(ac*1.7 + vec3(7.3,2.1,0.0),4)- 0.5; float b5=f + eA*2.0*ah,cI=f + 0.7*ah + ft*1.8*ah; float bg=exp(-b5*b5/(aU*aU))+ 0.6*exp(-cI*cI/(aU*aU*0.5)); float aG=0.55*exp(-b5*b5/(w*w))+ 0.22*exp(-abs(f)/(w*2.2)); float aa=dY*j*cZ*b; float a7=0.55 +(O?atan(N.y,N.x)/ay:N.x*0.004/U)+ a*0.1; k=br(aP(a7,0.0),aG*aa,k); k=br(aP(a7,0.8),bg*aa,k); } if(c9>0.0&&K<0.5&&Y>0.0&&z>-(w*2.5 + ah*2.0 + aU*3.0)){ float v=1.0 - smoothstep(-p*0.6,p*0.4,f); float ai=smoothstep(-n,n,f +(G - at)/aX); float aa=c9*min(Y*cs,1.0)*v*ai*cZ*b; if(aa>0.001){ float aT=b7(vec3(B/bi,a*aM),4)- 0.5; float et=z + aU*2.0 + aT*2.0*ah*0.7; float a7=atan(B.y/g.w,B.x/g.z)/ay + a*0.2; k=br(aP(a7,0.0),(0.5*exp(-et*et/(w*w*0.6))+ 0.2*exp(-abs(z)/(w*2.0)))*aa,k); k=br(aP(a7,0.75),exp(-et*et/(aU*aU*0.8))*aa,k); } } return k; }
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
  gl.uniform2f(u("eS"), vw, vh);
  gl.uniform1f(u("bJ"), dpr);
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
    gl.uniform4f(u("g"), b.left, b.top, b.width, b.height);
    gl.uniform4f(u("L"), it.radii.br, it.radii.tr, it.radii.bl, it.radii.tl);
    gl.uniform1f(u("a"), it.time);
    gl.uniform1f(u("d3"), it.level * o.intensity);
    const f = { ec: o.thickness, a9: o.glow, bH: o.chaos, d9: o.scale, bI: o.crackle, b0: o.offset };
    for (const k in f) gl.uniform1f(u(k), f[k]);
    gl.uniform3fv(u("a0[0]"), it.pal);
    gl.uniform1i(u("aq"), it.palN);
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
    c8: c.jag,
    bi: c.scale,
    aM: c.crackle,
    du: c.boltWidth,
    w: c.boltGlow,
    ah: c.chaos,
    dY: c.bolts,
    c9: c.rimBolts,
    cs: 1 / Math.max(c.rimStrength, 0.05)
  })
});

// src/effects/pixel.js
var PIXEL_WAVE = `
uniform float V,eP,d5,bn,d4,da,db,cv; float c2(vec2 B){return fract(sin(dot(B,vec2(127.1,311.7)))*43758.5453);} float u(vec2 W,vec2 c){return 0.0;} vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX){ float b=clamp(0.5 - z*(S.x/x.x),0.0,1.0); if(b<=0.0)return k; vec2 X=floor(c/V),bo=(X + 0.5)*V,cL=fract(c/V)*V; float as=eP*0.5; float dT=step(as,cL.x)*step(cL.x,V - as)*step(as,cL.y)*step(cL.y,V - as); vec2 a5=g.zw*0.5; float eX=t(bo -(g.xy + a5),a5,L); if(eX>0.0)return k; float dW=floor(a*d4); float az=c2(X + vec2(dW*0.371,dW*0.137)),aR=c2(X*1.731 + 3.1); a2 aW=an(bo); float o=max(p*d5,V*3.0); vec3 dN=d(i(0.5 + X.x*0.021 + X.y*0.013 + a*0.2)); if(e&&j>0.001){ if(aW.d<o&&aW.d>-o*1.8){ bool ev=aW.d +(aR - 0.5)*V*3.0>0.0; vec4 be=ev?F(I,m,bo,bo):F(H,l,bo,bo); float aU=(1.0 - smoothstep(o*0.25,o,abs(aW.d)))*smoothstep(0.0,0.3,j); float cO=step(1.0 - bn*(0.35 + 0.65*aU),az)*da*min(j*1.5,1.0); vec4 ak=mix(be,vec4(dN,1.0),cO); ak=vec4(ak.rgb*mix(0.55,1.0,dT),ak.a); k=mix(k,ak,aU*b); }else if(aW.d<=-o*1.8&&aW.d>-D*1.3){ float gt=1.0 - clamp(-aW.d/(D*1.3),0.0,1.0); float cO=step(1.0 - bn*0.3*gt,az)*da*j; k=mix(k,vec4(dN,1.0),cO*dT*b); } } if(db>0.0&&K<0.5&&Y>0.0&&eX>-V*1.2){ float v=1.0 - smoothstep(-p*0.6,p*0.4,aW.d); float ai=smoothstep(-n,n,aW.d +(G - at)/aW.g); float aa=db*min(Y*cv,1.0)*v*ai; k=mix(k,vec4(dN,1.0),step(az,aa)*dT*b); } return k; }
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
    V: c.cell,
    eP: c.gap,
    d5: c.zone,
    bn: c.density,
    d4: c.rate,
    da: c.lit,
    db: c.rimPixels,
    cv: 1 / Math.max(c.rimStrength, 0.05)
  })
});

// src/effects/glass.js
var GLASS_WAVE = `
uniform float d7,d6,dy,dx,d8; float u(vec2 W,vec2 c){return 0.0;} vec4 cQ(vec2 c,vec2 C,float aw){return mix(F(H,l,c,C),F(I,m,c,C),smoothstep(-1.5,1.5,aw));} vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX){ float b=clamp(0.5 - z*(S.x/x.x),0.0,1.0); float az=dy*0.5,ac=(f + az)/az; if(b<=0.0||!e||j<0.001||abs(ac)>=1.0)return k; vec2 aT=an(c).n; float A=sqrt(1.0 - ac*ac),dE=ac/max(A,0.3),aa=min(j*1.5,1.0); vec2 cJ=aT*(d7*dE*aa),dI=aT*(d6*dE*aa); float b6=f - dot(cJ,aT); vec4 s=cQ(c,c - cJ - dI,b6 - dot(dI,aT)),as=cQ(c,c - cJ,b6),Z=cQ(c,c - cJ + dI,b6 + dot(dI,aT)); vec4 bA=vec4(s.r,as.g,Z.b,max(max(s.a,as.a),Z.a)); bA +=k*(1.0 - bA.a); float al=(O?atan(N.y,N.x)/ay:N.x*0.003/U)+ a*0.08; vec3 bG=d(i(al + ac*0.15)); bA.rgb=mix(bA.rgb,bA.rgb*bG,d8*A); float dU=exp(-pow((ac + 0.42)/0.11,2.0))*(0.75 + 0.25*sin(al*40.0 + a*2.0))+ 0.45*exp(-pow((ac - 0.55)/0.08,2.0)); float fd=pow(1.0 - A,3.0); float gp=clamp((dU + fd*0.8)*dx,0.0,1.0)*bA.a; bA=vec4(mix(bA.rgb,mix(bG,vec3(1.0),0.75)*bA.a,gp),bA.a); return mix(k,bA,smoothstep(1.0,0.85,abs(ac))*aa*b); }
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
  uniforms: (c) => ({ d7: c.refraction, d6: c.dispersion, dy: c.thickness, dx: c.shine, d8: c.tint })
});

// src/effects/burn.js
var BURN_WAVE = `
uniform float ds,bV,cr,a8,bU,dt; float aO(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);} float cl(vec2 c){ vec2 J=floor(c),q=fract(c);q=q*q*(3.0 - 2.0*q); return mix(mix(aO(J),aO(J + vec2(1,0)),q.x),mix(aO(J + vec2(0,1)),aO(J + vec2(1,1)),q.x),q.y); } float e0(vec2 c){float A=0.0,T=0.5;for(int J=0;J<4;J++){A +=T*cl(c);c=c*2.07 + vec2(5.3,1.7);T*=0.5;}return A/0.9375;} float u(vec2 W,vec2 c){ if(!e)return 0.0; return(e0(c/bV + vec2(0.0,a*0.12))- 0.5)*2.0*ds; } vec3 aV(float ap){return vec3(smoothstep(0.0,0.45,ap),smoothstep(0.3,0.8,ap),smoothstep(0.65,1.0,ap));} vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX){ float b=clamp(0.5 - z*(S.x/x.x),0.0,1.0); if(b<=0.0||!e||j<0.001)return k; float aa=min(j*1.5,1.0),aT=cl(c/(bV*0.18)+ a*0.7); if(f>0.0&&f<cr){ float fG=pow(1.0 - f/cr,1.6)*(0.75 + 0.5*aT); k.rgb=mix(k.rgb,k.rgb*vec3(0.55,0.32,0.16),clamp(fG*1.6,0.0,1.0)*aa); k.rgb*=1.0 - smoothstep(0.45,0.95,fG)*0.92*aa; } if(f<0.0)k.rgb*=1.0 - dt*0.7*exp(f/(a8*2.5))*(0.6 + 0.4*aT)*aa; float dI=exp(-pow(f/a8,2.0))*(0.7 + 0.6*aT); float ap=clamp(dI,0.0,1.0); vec3 gn=mix(aV(ap),d(i(0.3 + aT*0.4 + a*0.1)),0.3*(1.0 - ap)); float dl=clamp(exp(-abs(f)/(a8*2.2))*0.6*(0.6 + 0.4*aT)*aa,0.0,1.0)*b; k=vec4(aV(0.42)*dl,dl*0.5)+ k*(1.0 - dl*0.5); float T=clamp(smoothstep(0.08,0.6,dI)*aa,0.0,1.0)*b; k=vec4(gn*T,T)+ k*(1.0 - T); if(bU>0.0&&f<a8&&f>-D){ float R=9.0*U + 4.0; vec2 as=(c + vec2(0.0,a*38.0*U))/R,X=floor(as),q=fract(as)- 0.5; float az=aO(X),aR=aO(X + 7.3); vec2 bl=(vec2(az,aR)- 0.5)*0.7 + vec2(0.12*sin(a*3.0 + az*9.0),0.0); float aw=length(q - bl)*R,s=0.8 + 1.5*aR; float fq=step(1.0 - bU*0.45*(1.0 - clamp(-f/D,0.0,1.0)),az); float cS=0.6 + 0.4*sin(a*12.0 + az*40.0); float cK=clamp(exp(-aw*aw/(s*s))*fq*cS*aa,0.0,1.0)*b; k=vec4(aV(0.45 + 0.3*aR)*cK,cK)+ k*(1.0 - cK); } return k; }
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
  uniforms: (c) => ({ ds: c.roughness, bV: c.scale, cr: c.char, a8: c.heat, bU: c.embers, dt: c.smoke })
});

// src/effects/ink.js
var INK_WAVE = `
uniform float bY,bZ,bK,dv,d1,eN; float bt(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);} float bB(vec2 c){ vec2 J=floor(c),q=fract(c);q=q*q*(3.0 - 2.0*q); return mix(mix(bt(J),bt(J + vec2(1,0)),q.x),mix(bt(J + vec2(0,1)),bt(J + vec2(1,1)),q.x),q.y); } float fi(vec2 c){float A=0.0,T=0.5;for(int J=0;J<4;J++){A +=T*bB(c);c=c*2.11 + vec2(3.1,8.7);T*=0.5;}return A/0.9375;} float u(vec2 W,vec2 c){ if(!e)return 0.0; return(fi(c/bZ + a*0.04)- 0.5)*2.0*bY +(bB(c/(bZ*0.12))- 0.5)*bY*0.35; } vec4 dM(vec2 c,float aw){return mix(F(H,l,c,c),F(I,m,c,c),step(0.0,aw));} vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX){ float b=clamp(0.5 - z*(S.x/x.x),0.0,1.0); float o=max(p*d1,24.0*U); if(b<=0.0||!e||j<0.001||f>o||f<-o*1.6)return k; float aa=min(j*1.5,1.0); vec2 aT=an(c).n,bl=vec2(bK,bK*0.55); vec4 T=dM(c + bl,f + dot(bl,aT)),Z=dM(c - bl,f - dot(bl,aT)); float a4=mix(0.5,0.25 + 0.3*c1(floor(c*1.2))+ 0.2*bB(c*0.5),dv); vec3 dF=T.a>0.0?T.rgb/T.a:vec3(1.0),gg=Z.a>0.0?Z.rgb/Z.a:vec3(1.0); float e4=smoothstep(a4 - 0.12,a4 + 0.12,(1.0 - dF.g)*1.05); float e5=smoothstep(a4 - 0.12,a4 + 0.12,(1.0 - gg.r)*1.05); vec3 fj=d(a0[0]),fk=d(a0[1%aq]); vec3 eB=vec3(0.965,0.945,0.9); vec3 h=eB*mix(vec3(1.0),fj,e4*0.95)*mix(vec3(1.0),fk,e5*0.85); float fv=(1.0 - smoothstep(0.0,eN,-f))*step(f,0.0)*smoothstep(0.15,0.55,a4 + 0.25); vec3 fl=d(i((O?atan(N.y,N.x)/ay:N.x*0.002/U)+ a*0.05)); h*=mix(vec3(1.0),fl,fv*0.9); float cG=max(max(T.a,Z.a),k.a); float aU=(1.0 - smoothstep(o*0.35,o,f>0.0?f:-f/1.6))*aa*b; return mix(k,vec4(h*cG,cG),aU); }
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
  uniforms: (c) => ({ bY: c.bleed, bZ: c.scale, bK: c.misregister, dv: c.grain, d1: c.zone, eN: c.ink })
});

// src/effects/halftone.js
var HALFTONE_WAVE = `
uniform float aN,bX,d0,dZ,eM; float u(vec2 W,vec2 c){return 0.0;} vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX){ float b=clamp(0.5 - z*(S.x/x.x),0.0,1.0); float o=max(p*d0,aN*3.0); if(b<=0.0||!e||j<0.001||f>o*1.2||f<-o*2.0)return k; vec2 as=bT(bX)*c/aN,X=floor(as)+ 0.5,bo=bT(-bX)*(X*aN); float dG=an(bo).d; vec4 be=dG>0.0?F(I,m,bo,bo):F(H,l,bo,bo); if(be.a<0.01)be=dG>0.0?F(I,m,c,c):F(H,l,c,c); vec3 h=be.rgb/max(be.a,1e-3); float aA=dot(h,vec3(0.299,0.587,0.114)); float aU=1.0 - smoothstep(o*0.1,o,dG>0.0?dG:-dG/1.6),aa=min(j*1.5,1.0); bool cN=aA>0.5; float s=aN*0.5*dZ*sqrt(clamp((cN?1.0 - aA:aA)*0.9 + 0.1,0.0,1.0))*(0.55 + 0.75*aU); float aw=length((fract(as)- 0.5)*aN),Q=x.x/S.x; float y=clamp((s - aw)/Q + 0.5,0.0,1.0); vec3 fO=d(i(X.x*0.021 + X.y*0.034 + a*0.15)); vec3 e9=mix(cN?h*0.2:h,fO,eM*aU*aU),fK=cN?mix(h,vec3(1.0),0.4):h*0.14; vec4 az=vec4(mix(fK,e9,y)*be.a,be.a); return mix(k,az,smoothstep(0.0,0.35,aU)*aa*b); }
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
  uniforms: (c) => ({ aN: c.cell, bX: c.angle, d0: c.zone, dZ: c.size, eM: c.ink })
});

// src/effects/metal.js
var METAL_WAVE = `
uniform float bj,eO,cT,dw,cu; float u(vec2 W,vec2 c){ if(!e)return 0.0; float A=O?atan(W.y,W.x)*2.0:W.x/(80.0*U); return eO*(0.6*sin(A*1.3 + a*2.1)+ 0.4*sin(A*2.9 - a*2.7 + 1.3)); } vec3 fs(vec3 s,float a7){ float gu=-s.y; vec3 f4=mix(vec3(0.62,0.66,0.74),d(i(a7)),0.35); vec3 B=mix(vec3(0.05,0.055,0.07),f4,smoothstep(-0.25,0.35,gu)); B +=vec3(1.0)*exp(-pow((gu - 0.05)/0.07,2.0))*0.9; B +=vec3(0.9)*exp(-pow((gu - 0.75)/0.12,2.0))*0.5; return B; } vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX){ float b=clamp(0.5 - z*(S.x/x.x),0.0,1.0); float az=bj*0.5,ac=(f + az*0.9)/az; if(b<=0.0||!e||j<0.001||abs(ac)>=1.0)return k; vec2 aT=an(c).n; float aa=min(j*1.5,1.0),A=sqrt(1.0 - ac*ac); float f2=O?atan(N.y,N.x)*9.0:N.x*0.07/U; float fV=0.6*sin(f2 + a*3.0)+ 0.4*sin(f2*2.3 - a*2.1 + ac*2.0); vec3 gv=normalize(vec3(aT*ac + vec2(-aT.y,aT.x)*fV*cT*0.3,A)); vec3 bd=reflect(vec3(0.0,0.0,-1.0),gv); float al=(O?atan(N.y,N.x)/ay:N.x*0.002/U)+ a*0.05; vec3 h=fs(bd,al); vec2 C=c + bd.xy*bj*0.6; vec4 be=mix(F(H,l,c,C),F(I,m,c,C),step(0.0,f + dot(bd.xy,aT)*bj*0.6)); h=mix(h,be.rgb/max(be.a,1e-3),cu*be.a*(0.4 + 0.6*A)); vec3 aE=normalize(vec3(-0.35,-0.6,0.72)); h +=pow(max(dot(gv,aE),0.0),60.0)*dw*1.4; h*=mix(0.35,1.0,smoothstep(0.0,0.45,A)); float T=smoothstep(1.0,0.86,abs(ac))*aa*b; return vec4(clamp(h,0.0,1.0)*T,T)+ k*(1.0 - T); }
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
  uniforms: (c) => ({ bj: c.thickness, eO: c.wobble, cT: c.ripple, dw: c.shine, cu: c.reflect })
});

// src/effects/water.js
var WATER_WAVE = `
uniform float af,ej,eh,ei,ek; float bx(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);} float bQ(vec2 c){ vec2 J=floor(c),q=fract(c);q=q*q*(3.0 - 2.0*q); return mix(mix(bx(J),bx(J + vec2(1,0)),q.x),mix(bx(J + vec2(0,1)),bx(J + vec2(1,1)),q.x),q.y); } float u(vec2 W,vec2 c){ if(!e)return 0.0; return(bQ(c/(af*2.5)+ a*0.3)- 0.5)*af*0.5; } vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX){ float b=clamp(0.5 - z*(S.x/x.x),0.0,1.0); if(b<=0.0||!e||j<0.001||f>af*1.5||f<-D*1.6)return k; vec2 aT=an(c).n; float aa=min(j*1.5,1.0); float co=f>0.0?exp(-f/(af*0.35)):exp(f/(D*0.8)); float dn=ay*f/af + a*7.0; vec2 dB=c/af; vec2 c6=vec2(sin(dB.y*1.7 + a*1.6)+ sin(dB.x*1.1 - a*1.2 + dB.y*0.6), cos(dB.x*1.9 - a*1.4)+ cos(dB.y*1.2 + a*1.1 + dB.x*0.7))*0.3; vec2 cJ=(aT*cos(dn)+ c6)*ej*co*aa; vec2 C=c - cJ; float b6=f + dot(cJ,aT); vec4 A=mix(F(H,l,c,C),F(I,m,c,C),smoothstep(-1.5,1.5,b6)); A +=k*(1.0 - A.a); vec3 bG=d(i(0.4 + f*0.0015/U + a*0.04)); vec3 bS=mix(A.rgb,A.rgb*bG*1.15,ek*co); vec2 es=c/(af*0.45)+ c6*2.0; float ci=sin(es.x + sin(es.y*1.3 + a*1.5))+ sin(es.y*1.1 + sin(es.x*0.9 - a*1.7)); float e3=pow(clamp(1.0 - abs(ci)*0.7,0.0,1.0),5.0); bS +=(e3*eh*0.4 + smoothstep(0.8,1.0,sin(dn + 0.9))*0.22*co)*co*A.a*mix(bG,vec3(1.0),0.5); float gj=bQ(c/5.0 + vec2(a*2.0,0.0))*0.6 + bQ(c/13.0 - a)*0.4; float fc=smoothstep(0.35,0.7,gj + 0.45 - abs(f + af*0.15)/max(af*0.35,1.0))*ei; bS=mix(bS,vec3(0.97,0.99,1.0)*A.a,clamp(fc,0.0,1.0)); return mix(k,vec4(bS,A.a),clamp(co*3.0,0.0,1.0)*aa*b); }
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
  uniforms: (c) => ({ af: c.wavelength, ej: c.refraction, eh: c.caustics, ei: c.foam, ek: c.tint })
});

// src/effects/vine.js
var VINE_WAVE = `
uniform float r,eg,cw,cA,av,ed,ch; float P(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);} float dg(float ap,float aE){return aE*0.29*pow(max(sin(3.14159*pow(clamp(ap,0.0,1.0),0.72)),0.0),0.62);} float bP(vec2 aS,float aE){return max(abs(aS.x)- dg(aS.y/aE,aE),max(-aS.y,aS.y - aE));} vec3 em(float az){return d(i(az));} vec4 dh(vec2 aS,float aE,float az,float bz,float Q){ float aw=bP(aS,aE); float eW=max(abs(aS.x)- max(aE*0.016,Q*0.45),max(aS.y - aE*0.1,-aS.y - aE*0.14)); float y=clamp(0.5 - min(aw,eW)/Q,0.0,1.0); if(y<=0.0)return vec4(0.0); float ap=clamp(aS.y/aE,0.0,1.0),aU=max(dg(ap,aE),1e-3),cV=clamp(aS.x/aU,-1.0,1.0); vec3 bf=em(az),h=bf; h*=0.86 + 0.2*bz*smoothstep(-0.3,0.3,cV); h*=1.0 - 0.22*cV*cV; h*=0.9 + 0.2*ap; float dH=smoothstep(14.0,34.0,aE/Q); float fU=(1.0 - smoothstep(Q*0.4,Q*0.4 + aE*0.018,abs(aS.x)))*(1.0 - 0.7*ap); float a7=ap*6.5 - abs(cV)*1.6,ga=Q*6.5/aE; float fA=(1.0 - smoothstep(ga*0.4,ga*1.4,abs(fract(a7 + 0.5)- 0.5)))*smoothstep(0.08,0.25,abs(cV))*(1.0 - smoothstep(0.7,0.95,abs(cV)))*(1.0 - ap*0.6); vec3 ex=mix(bf,vec3(0.85,0.92,0.55),0.45); h=mix(h,ex,max(fU*0.8,fA*0.35*dH)); h*=0.68 + 0.32*smoothstep(0.0,max(Q*1.5,aE*0.035),-aw); h +=vec3(0.07,0.08,0.04)*smoothstep(0.55,0.0,length(vec2(cV + 0.4*bz,(ap - 0.45)*2.2))); if(eW<aw)h=mix(bf,vec3(0.32,0.36,0.16),0.5)*0.8; return vec4(h*y,y); } vec4 cD(vec2 c,vec2 b4,float aE,float T,float bz,float az,float Q){ mat2 bd=bT(T);float fJ=max(abs(bz),0.18); vec2 aS=bd*(c - b4);aS.x/=fJ;aS.y +=aE*0.5; vec4 aA=dh(aS,aE,az,sign(bz),Q); vec2 C=bd*(c - b4 - vec2(0.05,0.09)*aE);C.x/=fJ;C.y +=aE*0.5; float dR=clamp(0.5 - bP(C,aE)/(Q + aE*0.07),0.0,1.0)*0.3; return aA + vec4(0.0,0.0,0.0,dR)*(1.0 - aA.a); } vec4 bw(vec4 k,vec4 aA,float aa){aA*=aa;return aA + k*(1.0 - aA.a);} vec4 bO(vec2 c,float f,vec2 aT,float R,float o,float Q,float aY){ vec2 as=c/R,Z=floor(as - 0.5); vec4 aA[4];float eT[4]; for(int aC=0;aC<4;aC++){ vec2 X=Z + vec2(float(aC&1),float(aC>>1))+ aY; float az=P(X),aR=P(X + 4.7),b8=P(X + 9.1); vec2 b4=(X - aY + 0.5 +(vec2(aR,b8)- 0.5)*0.5)*R; float aW=f + dot(aT,b4 - c); float e7=aW>0.0?1.0 - aW/(o*0.35):1.0 - smoothstep(o*0.15,o*1.5,-aW); float ff=clamp(1.0 - aW/(o*0.35),0.0,1.0); eT[aC]=b8; aA[aC]=az<e7*0.9?cD(c,b4,R*(0.95 + 0.45*b8)*(0.45 + 0.55*ff),az*ay,0.75 + 0.25*aR,aR*0.85,Q):vec4(0.0); } for(int J=0;J<3;J++)for(int aC=0;aC<3 - J;aC++)if(eT[aC]>eT[aC + 1]){float ap=eT[aC];eT[aC]=eT[aC + 1];eT[aC + 1]=ap;vec4 ci=aA[aC];aA[aC]=aA[aC + 1];aA[aC + 1]=ci;} vec4 M=vec4(0.0); for(int aC=0;aC<4;aC++)M=aA[aC]+ M*(1.0 - aA[aC].a); return M; } float u(vec2 W,vec2 c){ if(!e)return 0.0; float A=(O?atan(W.y,W.x)*40.0*U:W.x)/max(r*1.6,1.0); return ed*(abs(sin(A + a*0.6))*0.7 + abs(sin(A*2.3 - a*0.4 + 1.7))*0.3); } vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX){ float ak=S.x/x.x,Q=1.0/ak; float b=clamp(0.5 - z*ak,0.0,1.0); if(!e||j<0.001)return k; float aa=min(j*1.5,1.0),o=max(p*eg,r*3.0); if(b>0.0){ vec2 aT=an(c).n; if(f<o*0.35 + r&&f>-o*1.5 - r){ k=bw(k,bO(c,f,aT,r*0.95,o,Q,0.0),aa*b); k=bw(k,bO(c + r*0.41,f,aT,r*0.8,o*0.8,Q,17.0),aa*b); } if(cw>0.0&&f<-o*0.2&&f>-D*1.4){ float ap=a,R=r*2.2; vec2 W=c - vec2(0.0,ap*46.0*U); vec2 X=floor(W/R); float az=P(X + 31.0),aR=P(X + 2.3),b8=P(X + 5.9); float aH=1.0 - clamp(-f/(D*1.4),0.0,1.0); if(az<cw*0.32*aH){ float dn=ap*(1.6 + aR)+ az*ay; vec2 b4=(X + 0.5)*R + vec2(sin(dn)*R*0.2,ap*46.0*U); float aE=r*(0.75 + 0.3*b8); k=bw(k,cD(c,b4,aE,az*ay + sin(dn)*0.9,cos(dn*1.3),mix(aR*0.8,0.98,0.35*b8),Q),aa*b); } } } if(cA>0.0&&K<0.5&&Y>0.0&&z>-av*6.0 - r*1.6){ float v=1.0 - smoothstep(-p*0.6,p*0.4,f); float ai=smoothstep(-n,n,f +(G - at)/aX); float bp=cA*min(Y*ch,1.0)*v*ai*b; if(bp>0.001){ float dP=2.0*(g.z + g.w),A=(atan(B.y/g.w,B.x/g.z)/ay + 0.5)*dP; float ep=av*(0.85 + 0.3*sin(A/(r*2.7))); float f7=sin(A/(r*1.3))*av*1.4 + sin(A/(r*0.55)+ 1.3)*av*0.4; float aw=z + av*2.5 + f7; float cI=aw + sin(A/(r*0.35))*ep*1.1; vec4 M=vec4(0.0); for(int aC=0;aC<2;aC++){ float b6=aC==0?cI:aw,gb=aC==0?ep*0.32:ep*0.5; float fH=clamp(gb - abs(b6)*1.0 + 0.5*Q,0.0,Q)/Q; float a7=clamp(b6/max(gb,1e-3),-1.0,1.0); vec3 dQ=vec3(0.24,0.33,0.13)*(0.55 + 0.55*sqrt(1.0 - a7*a7))+ vec3(0.05,0.05,0.02)*smoothstep(0.2,-0.6,a7); dQ*=0.9 + 0.1*sin(A*1.7 + b6); vec4 dq=vec4(dQ*fH,fH); M=dq + M*(1.0 - dq.a); } float dR=clamp(1.0 - abs(aw - ep*0.9)/(ep*1.4 + Q),0.0,1.0)*0.25; M=M + vec4(0.0,0.0,0.0,dR)*(1.0 - M.a); float c5=r*1.15,q=A/c5,go=floor(q); for(int aC=0;aC<2;aC++){ float J=go +(aC==0?(fract(q)<0.5?-1.0:1.0):0.0); float cp=P(vec2(J,3.0)); if(cp<0.12)continue; float dS=mod(J,2.0)*2.0 - 1.0; vec2 W=vec2(A -(J + 0.5)*c5,aw); float aE=r*(0.7 + 0.35*P(vec2(J,1.0))); float T=-0.55*dS - 0.25*(cp - 0.5); vec2 fr=bT(T)*vec2(W.x,-W.y); fr.y -=ep*0.4; vec4 ew=dh(fr,aE,P(vec2(J,2.0))*0.85,dS,Q); vec2 dT=fr - vec2(0.04,-0.07)*aE; float gq=clamp(0.5 - bP(dT,aE)/(Q + aE*0.07),0.0,1.0)*0.28; ew=ew + vec4(0.0,0.0,0.0,gq)*(1.0 - ew.a); M=M + ew*(1.0 - M.a); } k=bw(k,M,bp); } } return k; }
`;
var VINE_DOTS = `#version 300 es
precision highp float;in float ax;in float aD;in float aB;out vec4 k; void main(){ float T=ax*7.0 + aD*2.0,B=cos(T),A=sin(T),q=max(abs(cos(ax*9.0 + aD)),0.25); vec2 c=mat2(B,A,-A,B)*(gl_PointCoord - 0.5)*aB; float aE=aD*2.6,ap=c.y/aE + 0.5; c.x/=q; float aU=aE*0.29*pow(max(sin(3.14159*pow(clamp(ap,0.0,1.0),0.72)),0.0),0.62); float aw=max(abs(c.x)- aU,max(-ap,ap - 1.0)*aE); float y=clamp(0.5 - aw,0.0,1.0)*ax; vec3 as=mix(vec3(0.24,0.5,0.2),vec3(0.5,0.72,0.28),fract(aD*3.7)); as*=0.8 + 0.3*step(0.0,c.x*sign(cos(ax*9.0 + aD))); as=mix(as,vec3(0.8,0.88,0.55),(1.0 - smoothstep(0.3,0.9,abs(c.x)))*0.5); k=vec4(as*y,y); }`;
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
    eg: c.zone,
    cw: c.fall,
    cA: c.vine,
    av: c.vineWidth,
    ed: c.bumps,
    ch: 1 / Math.max(c.rimStrength, 0.05)
  })
});

// src/effects/christmas.js
var XMAS_WAVE = `
uniform float cB,bN,cC,dA,a1,bk,df,b3,el; float ar(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);} vec4 ag(vec4 k,vec4 aA,float aa){aA*=aa;return aA + k*(1.0 - aA.a);} float u(vec2 W,vec2 c){return 0.0;} vec4 ck(vec2 c,float R,float eI,float s,float fn,float Q,float aY){ float ap=a; vec2 W=c - vec2(sin(ap*0.7 + aY)*R*0.4,ap*eI); vec2 X=floor(W/R); float az=ar(X + aY),aR=ar(X + aY + 3.1),b8=ar(X + aY + 7.7); if(az>fn)return vec4(0.0); vec2 b4=(X + 0.2 + 0.6*vec2(aR,b8))*R + vec2(sin(ap*(1.0 + aR)+ az*6.28)*R*0.15,0.0); float fX=s*(0.6 + 0.6*b8),aw=length(W - b4); float T=(1.0 - smoothstep(fX*0.35,fX + Q,aw))*(0.75 + 0.25*aR); return vec4(vec3(0.97,0.98,1.0)*T,T); } vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX){ float ak=S.x/x.x,Q=1.0/ak; float b=clamp(0.5 - z*ak,0.0,1.0); if(!e||j<0.001)return k; float aa=min(j*1.5,1.0)*b,ap=a; if(b>0.0){ if(b3>0.0&&f>0.0&&f<p*1.2){ float q=exp(-f/max(p*0.35,1.0))*b3; k.rgb=mix(k.rgb,vec3(0.86,0.93,1.0)*k.a + vec3(0.0),q*0.45); vec2 as=floor(c/7.0),fe=c -(as + 0.5)*7.0; float gm=ar(as),cS=max(sin(ap*7.0 + ar(as + 1.3)*40.0),0.0); float fw=max(1.0 - abs(fe.x)*abs(fe.y)*0.9 - length(fe)*0.28,0.0); k +=vec4(vec3(1.0),1.0)*step(0.93,gm)*cS*fw*q*aa; } if(cC>0.0&&f<0.0&&f>-D*1.5){ float aH=(1.0 - clamp(-f/(D*1.5),0.0,1.0))*smoothstep(0.0,cB*3.0,-f); float dk=dA,fo=min(cC,2.0)*aH; k=ag(k,ck(c,dk*9.0,26.0*U,dk*0.7,0.55*fo,Q,0.0),aa); k=ag(k,ck(c,dk*6.5,40.0*U,dk,0.5*fo,Q,11.0),aa); k=ag(k,ck(c,dk*11.0,62.0*U,dk*1.5,0.35*fo,Q,23.0),aa); } float bd=cB,ac=f + bd*0.4; float dR=(1.0 - smoothstep(bd*0.6,bd*2.2,abs(ac + bd*1.1)))*0.3; k=ag(k,vec4(0.0,0.0,0.0,dR),aa); float y=clamp((bd - abs(ac))*ak + 0.5,0.0,1.0); if(y>0.0){ float a7=clamp(ac/bd,-1.0,1.0),eT=sqrt(1.0 - a7*a7); float A=O?atan(N.y,N.x)*G:N.x; float ci=(A + asin(a7)*bd*1.3)/bN; float dr=Q/bN*1.5; float fT=smoothstep(0.5 - dr,0.5 + dr,fract(ci))- smoothstep(1.0 - dr,1.0,fract(ci))+(1.0 - smoothstep(0.0,dr,fract(ci))); float fx=smoothstep(0.18 - dr,0.18,fract(ci))- smoothstep(0.26,0.26 + dr,fract(ci)); vec3 h=mix(vec3(0.97,0.96,0.94),vec3(0.8,0.06,0.12),clamp(fT,0.0,1.0)); h=mix(h,vec3(0.12,0.5,0.22),clamp(fx,0.0,1.0)); h*=0.45 + 0.6*eT; h +=vec3(1.0)*pow(max(1.0 - abs(a7 + 0.45)*3.0,0.0),3.0)*0.55; k=ag(k,vec4(h*y,y),aa); } } if(K<0.5&&Y>0.0&&b>0.0){ float v=1.0 - smoothstep(-p*0.6,p*0.4,f); float ai=smoothstep(-n,n,f +(G - at)/aX); float bp=min(Y*el,1.0)*v*ai*b; if(bp>0.001){ if(df>0.0){ float bm=B.y + g.w*0.5,eZ=df; float az=eZ*(0.7 + 0.2*sin(B.x/(eZ*1.9))+ 0.12*sin(B.x/(eZ*0.7)+ 1.3)); if(bm<eZ*3.0){ float cH=clamp((az - bm)*ak + 0.5,0.0,1.0); float dq=eZ*1.3,fm=floor(B.x/dq),fQ=B.x -(fm + 0.5)*dq; float cq=eZ*(0.4 + 1.4*ar(vec2(fm,5.0)))*step(0.35,ar(vec2(fm,8.0))); float gc=bm - az*0.85,f8=dq*0.16*(1.0 - gc/max(cq,1e-3)); float fM=gc>0.0&&cq>0.0?clamp((f8 - abs(fQ))*ak + 0.5,0.0,1.0):0.0; vec3 fN=mix(vec3(0.75,0.88,1.0),vec3(1.0),0.5 + 0.5*sin(fQ/max(f8,1e-3)*1.5)); k=ag(k,vec4(fN*fM*0.8,fM*0.8),bp); vec3 fu=mix(vec3(0.74,0.83,0.95),vec3(1.0),smoothstep(0.0,az*0.8,az - bm)); float eG=clamp((az + eZ*0.35 - bm)*ak,0.0,1.0)*(1.0 - cH)*0.25; k=ag(k,vec4(0.0,0.0,0.0,eG),bp); k=ag(k,vec4(fu*cH,cH),bp); } } if(a1>0.0){ float dj=bk*0.24,ae=dj*1.0 + 1.0; float dP=2.0*(g.z + g.w),A=(atan(B.y/g.w,B.x/g.z)/6.28318 + 0.5)*dP; float q=A/bk,cL=fract(q),f3=dj*0.9*4.0*cL*(1.0 - cL); float aw=z + ae + f3; if(aw>-dj*4.5){ float en=clamp((0.7 - abs(aw))*ak + 0.5,0.0,1.0)*0.9; vec4 M=vec4(vec3(0.07,0.2,0.1)*en,en); float J=floor(q + 0.5),cG=(q - J)*bk; float fC=-(z + ae); float cp=ar(vec2(J,2.0)),cS=0.55 + 0.45*sin(ap*(2.0 + 2.0*cp)+ cp*40.0); float cH=mod(J,4.0); vec3 fE=cH<1.0?vec3(1.0,0.16,0.14):cH<2.0?vec3(1.0,0.75,0.2):cH<3.0?vec3(0.2,0.85,0.35):vec3(0.3,0.55,1.0); vec2 er=vec2(cG,fC - dj*1.05); float ge=length(er/vec2(dj*0.42,dj*0.7))- 1.0; float dD=clamp(-ge*dj*0.5*ak + 0.5,0.0,1.0); float cR=clamp((dj*0.22 - abs(cG))*ak + 0.5,0.0,1.0)*clamp((dj*0.4 - abs(fC - dj*0.25))*ak + 0.5,0.0,1.0); vec3 e1=fE*(0.35 + 0.75*cS)+ vec3(1.0)*pow(max(1.0 - length(er/dj - vec2(-0.12,-0.2))*2.2,0.0),2.0)*0.8*cS; vec4 fF=vec4(e1*dD,dD); M=fF + M*(1.0 - fF.a); M=vec4(vec3(0.1,0.25,0.12)*cR,cR)+ M*(1.0 - cR); float aG=exp(-dot(er,er)/(dj*dj*2.2))*cS*0.75; k=ag(k,M,bp*a1); k +=vec4(fE*aG,0.0)*bp*min(a1,1.0); } } } } return k; }
`;
var XMAS_DOTS = `#version 300 es
precision highp float;in float ax;in float aD;in float aB;out vec4 k; void main(){ vec2 c=(gl_PointCoord - 0.5)*aB; float T=atan(c.y,c.x)+ ax*2.0 + aD,s=length(c),bd=aD*1.5; float A=mod(T,1.0471976)- 0.5235988; vec2 W=vec2(cos(A),sin(A))*s; float fD=abs(W.y); vec2 Z=vec2(W.x - bd*0.55,abs(W.y)); float gf=abs(dot(Z,vec2(-0.5,0.866))); float aw=min(fD,(W.x>bd*0.55&&W.x<bd*0.85)?gf:1e3); float y=clamp(0.9 - aw,0.0,1.0)*step(s,bd)+ clamp(bd*0.18 - s + 0.5,0.0,1.0); y=clamp(y,0.0,1.0)*ax; k=vec4(vec3(0.92,0.96,1.0)*y,y); }`;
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
    cB: c.cane,
    bN: c.stripe,
    cC: c.snow,
    dA: c.flake,
    a1: c.lights,
    bk: c.bulbs,
    df: c.cap,
    b3: c.frost,
    el: 1 / Math.max(c.rimStrength, 0.05)
  })
});

// src/effects/vice.js
var VICE_WAVE = `
uniform float au,bM,cy,bc,cz,cx,ef,ee; float P(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);} vec3 cj(float a7){vec3 ad=i(a7);ad.yz*=1.25;return clamp(d(ad),0.0,1.0);} float di(float ci,float aU){float aw=abs(fract(ci + 0.5)- 0.5);return clamp(1.0 - aw/(aU*1.2),0.0,1.0)+ 0.3*exp(-aw/(aU*4.0));} float u(vec2 W,vec2 c){return 0.0;} vec4 E(vec4 k,vec2 c,vec2 B,float z,float f,vec2 N,float aX){ float ak=S.x/x.x; float b=clamp(0.5 - z*ak,0.0,1.0); if(!e||j<0.001)return k; float aa=min(j*1.5,1.0)*b,ap=a; float A=O?atan(N.y,N.x)*G:N.x; if(b>0.0){ if(f<0.0&&f>-D*1.6){ float s=-f,aH=(1.0 - clamp(s/(D*1.6),0.0,1.0))*smoothstep(0.0,au*2.0,s); float cc=aH*aa; k.rgb*=1.0 - 0.35*cc; k.rgb*=1.0 - ef*0.18*cc*(0.5 + 0.5*sin(c.y*2.0944)); if(cy>0.0){ float fI=bc*(1.0 + s/(bc*6.0)),fW=log(1.0 + s/bc)*3.2 - ap*1.4,h=A/fI; float as=max(di(fW,3.2/((bc + s)*ak)),di(h,1.0/(fI*ak))*0.8)*cy*cc*exp(-s/(D*0.9)); vec3 gk=cj(0.55 + s/(D*3.0)+ ap*0.05); k +=vec4(gk*as*0.85,as*0.5); } } float ac=f + au*0.5; float bg=exp(-ac*ac/(au*au*0.09)); float b9=exp(-abs(ac)/max(bM,1.0))*0.9 + exp(-abs(ac)/max(bM*3.0,1.0))*0.35; vec3 f5=cj(A*0.0025/U + ap*0.12); float e2=0.92 + 0.08*sin(ap*90.0); k.rgb=mix(k.rgb,k.rgb*0.7,min(b9,1.0)*0.25*aa); k +=vec4(f5*b9*e2 + mix(f5,vec3(1.0),0.75)*bg*1.2,bg*0.9)*aa; } if(K<0.5&&Y>0.0&&cz>0.0&&b>0.0){ float v=1.0 - smoothstep(-p*0.6,p*0.4,f); float ai=smoothstep(-n,n,f +(G - at)/aX); float bp=min(Y*ee,1.0)*v*ai*b; if(bp>0.001){ float ep=au*0.45,ae=au*0.9 + 1.0,aw=z + ae; float a7=(atan(B.y/g.w,B.x/g.z)/6.28318 + 0.5); float eY=floor(a7*6.0),cp=P(vec2(eY,3.0)); float bl=step(P(vec2(eY,floor(ap*9.0))),0.07*cx)*step(0.5,cp); float cO=(1.0 - 0.8*bl)*(0.9 + 0.1*sin(ap*70.0 + cp*30.0)); vec3 dQ=cj(a7*2.0 + ap*0.06); float c4=exp(-aw*aw/(ep*ep*0.25)),eF=exp(-abs(aw)/max(bM*0.45,1.0))*0.7; k +=vec4(dQ*eF*cO + mix(dQ,vec3(1.0),0.7)*c4*cO,c4*0.8*cO)*bp*min(cz,1.5); } } return k; }
`;
var VICE_DOTS = `#version 300 es
precision highp float;in float ax;in float aD;in float aB;out vec4 k; void main(){ vec2 c=(gl_PointCoord - 0.5)*aB; float s=length(c),T=atan(c.y,c.x)+ ax*1.5 + aD*3.0,bd=aD*1.6; float fa=bd*(0.42 + 0.58*pow(abs(cos(2.5*T)),5.0)); float y=clamp(fa - s + 0.5,0.0,1.0); float aG=exp(-s/max(bd*0.45,0.5))*0.6; vec3 h=fract(aD*7.31)<0.5?vec3(1.0,0.25,0.62):vec3(0.25,0.92,1.0); vec3 B=mix(h,vec3(1.0),y*0.55)*y + h*aG*(1.0 - y); float cG=max(y,aG*0.6)*ax; k=vec4(B*ax,cG); }`;
var PRESET11 = { palette: ["#FF2E97", "#B14CFF", "#22E5FF", "#FF9F45"], band: 0.25, rimStrength: 0.55, hairWidth: 0, particleSize: 5 };
var VICE = {
  tube: 6,
  // thickness of the neon tube on the front
  glow: 14,
  // reach of its halo
  grid: 1,
  // the grid behind the front (0 = none)
  cell: 26,
  // size of a grid cell, near the front
  sign: 1,
  // the neon sign on the outline (0 = none)
  flicker: 1,
  // how often a segment of the sign flickers (0 = never)
  scanlines: 1
  // scanlines behind the front (0 = none)
};
var clamp11 = (x, a, b) => Math.min(Math.max(x, a), b);
var vice = Object.freeze({
  name: "vice",
  preset: Object.freeze({ ...PRESET11 }),
  tune(c, o) {
    const k = c.k, s = clamp11(Math.sqrt(k), 0.55, 1.4);
    const v = (key) => o[key] ?? VICE[key];
    c.tube = Math.max(v("tube") * s, 2);
    c.glow = Math.max(v("glow") * s, 2);
    c.grid = clamp11(v("grid"), 0, 2);
    c.cell = Math.max(v("cell") * s, 6);
    c.sign = Math.max(v("sign"), 0);
    c.flicker = clamp11(v("flicker"), 0, 5);
    c.scanlines = clamp11(v("scanlines"), 0, 2);
  },
  shader: Object.freeze({ key: "vice", chunk: VICE_WAVE, dots: VICE_DOTS }),
  uniforms: (c) => ({
    au: c.tube,
    bM: c.glow,
    cy: c.grid,
    bc: c.cell,
    cz: c.sign,
    cx: c.flicker,
    ef: c.scanlines,
    ee: 1 / Math.max(c.rimStrength, 0.05)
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
