// ================= العربيات: موديلات مصرية مبنية بالكود =================
import * as THREE from 'three';
import type { Dict } from './types';
import { buildV9, V9_TYPES } from './v9cars';
import { buildReal, REAL_TYPES } from './realcars';
import { hasGlb, buildGlb } from './glbcars';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const cache = {};
const once = (k, f) => cache[k] || (cache[k] = f());
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];

// ---------- خامات ----------
export const MAT = {
  chrome: () => once('chrome', () => new THREE.MeshStandardMaterial({ color: 0xe8e8e8, metalness: 1, roughness: .18 })),
  steel: () => once('steel', () => new THREE.MeshStandardMaterial({ color: 0x9a9da0, metalness: .8, roughness: .4 })),
  black: () => once('blackP', () => new THREE.MeshStandardMaterial({ color: 0x151515, roughness: .7 })),
  rubber: () => once('rubber', () => new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: .92 })),
  glass: () => once('glass', () => new THREE.MeshPhysicalMaterial({ color: 0x1c2630, metalness: .1, roughness: .05, transparent: true, opacity: .62, envMapIntensity: 1.4 })),
  head: () => once('head', () => new THREE.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xfff1c0, emissiveIntensity: .35, roughness: .1, metalness: .2 })),
  tail: () => once('tail', () => new THREE.MeshStandardMaterial({ color: 0xb01818, emissive: 0x6a0000, emissiveIntensity: .5, roughness: .25 })),
  amber: () => once('amber', () => new THREE.MeshStandardMaterial({ color: 0xff9a1a, emissive: 0x7a3a00, emissiveIntensity: .4, roughness: .3 })),
  seat: () => once('seat', () => new THREE.MeshStandardMaterial({ color: 0x3b2a22, roughness: .9 })),
  under: () => once('under', () => new THREE.MeshStandardMaterial({ color: 0x0e0e0e, roughness: 1 })),
};
// طلا قديم عليه تراب وصدا
function grimeTex(seed) {
  return once('grime' + seed, () => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 256);
    const g = x.createLinearGradient(0, 256, 0, 0); g.addColorStop(0, 'rgba(110,90,60,.55)'); g.addColorStop(.35, 'rgba(120,100,70,.12)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 10 + seed * 3; i++) { const px = Math.random() * 512, py = 150 + Math.random() * 100, r = rnd(3, 16); const gr = x.createRadialGradient(px, py, 0, px, py, r);
      gr.addColorStop(0, 'rgba(110,60,30,.45)'); gr.addColorStop(1, 'rgba(120,55,20,0)'); x.fillStyle = gr; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill() }
    for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(80,70,50,${rnd(.03, .1)})`; x.fillRect(Math.random() * 512, Math.random() * 256, rnd(1, 6), rnd(1, 3)) }
    for (let i = 0; i < 8; i++) { x.strokeStyle = 'rgba(60,50,40,.25)'; x.lineWidth = 1; x.beginPath(); const sx = Math.random() * 512, sy = Math.random() * 200; x.moveTo(sx, sy); x.lineTo(sx + rnd(-40, 40), sy + rnd(5, 30)); x.stroke() }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  });
}
export function paintMat(color, worn = .5, seed = 1) {
  return once('paint' + color + worn + seed, () => {
    const m = new THREE.MeshPhysicalMaterial({ color, metalness: .15, roughness: .35 + worn * .3, clearcoat: .7 - worn * .5, clearcoatRoughness: .2 + worn * .4, map: grimeTex(seed) });
    return m;
  });
}
// نمرة مصري
export function plateMat(text) {
  return once('plate' + text, () => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#f4f4ef'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#2f5fb0'; x.fillRect(0, 0, 256, 34);
    x.fillStyle = '#fff'; x.font = 'bold 22px Cairo, sans-serif'; x.textAlign = 'right'; x.fillText('مصر', 240, 25); x.textAlign = 'left'; x.fillText('EGYPT', 14, 25);
    x.strokeStyle = '#222'; x.lineWidth = 4; x.strokeRect(2, 2, 252, 124); x.beginPath(); x.moveTo(128, 38); x.lineTo(128, 124); x.stroke();
    x.fillStyle = '#111'; x.font = 'bold 46px Cairo, sans-serif'; x.textAlign = 'center'; const [l, d] = text.split('|'); x.fillText(l, 192, 98); x.fillText(d, 64, 98);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, roughness: .5 });
  });
}
export const PLATES = ['ق ط ب|٣٤٥٦', 'ر ع س|٧٨٢١', 'ن ي ل|١٢٣٩', 'ص د ف|٥٦٠٤', 'م ل ك|٩١٢٣', 'ب ج ه|٤٤٧٥'];

// ---------- قطع مساعدة ----------
function extrudeSide(points, width, bevel = .04, arches = []) {
  const s = new THREE.Shape(); s.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    const p = points[i];
    if (p === 'arches') { for (const a of arches) { s.lineTo(a.x + a.r, a.y0); s.absarc(a.x, a.cy, a.r, 0, Math.PI, false); s.lineTo(a.x - a.r, a.y0) } }
    else s.lineTo(p[0], p[1]);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 14 });
  g.translate(0, 0, -(width - bevel * 2) / 2); g.rotateY(Math.PI / 2); // x للأمام -> -z
  // UV للتراب: بالمتر
  const uv = g.attributes.uv, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, -p.getZ(i) / 4 + .5, p.getY(i) / 1.6);
  return g;
}
const mesh = (g, m, p) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; if (p) p.add(o); return o };
function rbox(w, h, d, r = .03) { return new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001)) }
function strip(p, a, b, z, th, w, mat) { // شريط من نقطة لنقطة في مستوى الجنب
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); const o = mesh(rbox(w, L, th, .015), mat, p);
  o.position.set(z, (a[1] + b[1]) / 2, -(a[0] + b[0]) / 2); o.rotation.x = Math.atan2(-dx, dy); return o;
}
// عجلة: كاوتش + جنط صاج + طاسة
function wheelGeo(r, w) {
  return once('wheel' + r + w, () => {
    // كاوتش بجنب منفوخ وكتف مدوّر (superellipse) + جنط صاج مقعّر + طاسة مقبّبة
    const pts = [], n = 16, ri = r * .64;
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n, ca = Math.cos(a), sa = Math.sin(a); const k = Math.sign(ca) * Math.pow(Math.abs(ca), .55), q = Math.sign(sa) * Math.pow(Math.abs(sa), .7);
      pts.push(new THREE.Vector2(ri + (r - ri) * (.5 + .5 * k), q * w / 2)) }
    const tire = new THREE.LatheGeometry(pts, 32); tire.rotateZ(Math.PI / 2);
    const rp = [[ri * 1.02, -w * .42], [ri * .98, -w * .38], [ri * .8, -w * .2], [ri * .55, -w * .28], [ri * .3, -w * .3], [0, -w * .3]].map(([a, b]) => new THREE.Vector2(a, b));
    const rimL = new THREE.LatheGeometry(rp, 28); rimL.rotateZ(Math.PI / 2);
    const back = new THREE.CylinderGeometry(ri, ri, w * .84, 24, 1, true); back.rotateZ(Math.PI / 2);
    const rim = mergeGeometries([rimL, back]);
    const cp = [[r * .44, 0], [r * .42, .015], [r * .3, .04], [r * .12, .055], [0, .058]].map(([a, b]) => new THREE.Vector2(a, b));
    const cap = new THREE.LatheGeometry(cp, 24); cap.rotateZ(Math.PI / 2);
    return { tire, rim, cap };
  });
}
export function makeWheel(r, w, side, capMat?) {
  const g = new THREE.Group(), G = wheelGeo(r, w);
  mesh(G.tire, MAT.rubber(), g); const rm = mesh(G.rim, MAT.steel(), g); rm.scale.x = side; if (capMat) { const c = mesh(G.cap, capMat, g); c.scale.x = side; c.position.x = side * w * .32 }
  // صواميل
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; const b = mesh(once('nut', () => new THREE.BoxGeometry(.03, .03, .03)), MAT.chrome(), g); b.position.set(side * w * .45, Math.cos(a) * r * .22, Math.sin(a) * r * .22) }
  return g;
}


// ================= V2: جسم العربية متشكّل (loft) بدل الألواح المبثوقة =================
const lerpPts = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, ya] = pts[i - 1], [b, yb] = pts[i], t = (x - a) / (b - a || 1); return ya + (yb - ya) * t } return pts[pts.length - 1][1] };
// stations: مصفوفة x، section(x) => [[z,y],...] من تحت-النص لحد فوق-النص (جنب واحد)، part(x, segIndex, nSeg) => مفتاح خامة أو null (فتحة)
function loft(stations?, section?, part?, mats?, cap?) {
  const rings = stations.map(x => { const s = section(x), full = [...s.map(p => [p[0], p[1]]), ...s.slice(0, -1).reverse().map(p => [-p[0], p[1]])]; return { x, s: full, n: s.length } });
  const by = {}; const push = (k, a, b, c2) => { const v = [...a, ...b, ...c2]; if (v.some(q => !isFinite(q))) return; const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c2[0] - a[0], vy = c2[1] - a[1], vz = c2[2] - a[2]; if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) < 1e-9) return; (by[k] || (by[k] = [])).push(...v) };
  const P = (r, j) => [r.s[j][0], r.s[j][1], -r.x];
  for (let i = 0; i < rings.length - 1; i++) { const A = rings[i], B = rings[i + 1], m = A.s.length, n = A.n;
    for (let j = 0; j < m - 1; j++) { const seg = j < n - 1 ? j : (m - 2 - j); const k = part((A.x + B.x) / 2, seg, n - 1); if (!k) continue;
      const a = P(A, j), b = P(B, j), c3 = P(B, j + 1), d = P(A, j + 1); push(k, a, b, c3); push(k, a, c3, d) } }
  if (cap) for (const r of [rings[0], rings[rings.length - 1]]) { const cy = r.s.reduce((s, p) => s + p[1], 0) / r.s.length, cz = 0, front = r === rings[rings.length - 1];
    for (let j = 0; j < r.s.length - 1; j++) { const a = [cz, cy, -r.x], b = P(r, j), d = P(r, j + 1); front ? push(cap, a, b, d) : push(cap, a, d, b) } }
  const g = new THREE.Group();
  for (const k in by) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(by[k], 3));
    const p = geo.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = -p.getZ(i) / 4 + .5 + p.getX(i) * .15; uv[i * 2 + 1] = p.getY(i) / 1.6 } geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.computeVertexNormals(); const g2 = mergeVerts(geo); mesh(g2, mats[k], g) }
  return g;
}
function mergeVerts(geo) { try { const t = mergeVertices(geo, 1e-4); t.computeVertexNormals(); return t } catch (e) { return geo } }
function tube(pts, r, mat, p) { const curve = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(q[0], q[1], q[2])), false, 'catmullrom', .1); return mesh(new THREE.TubeGeometry(curve, Math.max(4, pts.length * 4), r, 8, false), mat, p) }
export function sedanShape(S) {
  const { L, W, r } = S, hl = L / 2, xf = S.wb / 2, xr = -S.wb / 2, y0 = S.ground, belt = S.belt, [cr, rr, rf, cf] = S.cabin;
  const top = [[-hl, S.trunkRear - .07], [-hl + .07, S.trunkRear], [-hl + .3, belt - .01], [cr, belt], [cf, belt], [hl - .32, S.hoodFront + .035], [hl - .07, S.hoodFront], [hl, S.hoodFront - .07]];
  const R = r + .075, arch = [xf, xr];
  const halfW = x => { const e = Math.abs(x), a = hl - .38; let w = W / 2; if (e > a) { const t = (e - a) / .38; w *= 1 - .11 * t * t } return w };
  const bot = x => { let y = y0 + .04 + (Math.abs(x) > hl - .2 ? (Math.abs(x) - hl + .2) * .4 : 0); for (const xa of arch) { const d = x - xa; if (Math.abs(d) < R) y = Math.max(y, r + Math.sqrt(R * R - d * d)) } return y };
  const sec = x => { const w = halfW(x), t = lerpPts(top, x), ys = t - .075, yb = Math.min(bot(x), ys - .06), mid = (yb + ys) / 2;
    return [[0, yb], [w * .9, yb], [w * .975, yb + .03], [w, Math.min(yb + .1, mid)], [w * 1.004, mid], [w * .985, ys], [w * .955, t - .02], [w * .86, t], [w * .45, t + .016], [0, t + .02]] };
  return { hl, xf, xr, y0, belt, cr, rr, rf, cf, top, halfW, sec };
}
function buildBodyV2(S, paint, body) {
  const sh = sedanShape(S), { hl, cr, rr, rf, cf, belt } = sh, N = 64, st = [];
  for (let i = 0; i <= N; i++) st.push(-hl + (2 * hl) * i / N);
  for (const x of [cf + .005, hl - .05]) st.push(x); st.sort((a, b) => a - b);
  const hoodIn = x => x > cf + .005 && x < hl - .05;
  loft(st, sh.sec, (x, seg, n) => seg === 0 ? 'u' : (hoodIn(x) && seg >= 6 ? null : 'p'), { p: paint, u: MAT.under() }, 'p').children.slice().forEach(o => body.add(o));
  // الكبوت: نفس السطح من فوق، مرفوع سنة، وبيلف حوالين حافته الورانية
  const hst = st.filter(x => x >= cf + .005 && x <= hl - .05), y0h = lerpPts(sh.top, cf + .005) + .006;
  const hsec = x => sh.sec(x).slice(6).map(([z, y]) => [z, y + .006]);
  const hood = new THREE.Group(); hood.position.set(0, y0h, -(cf + .005)); body.add(hood);
  const hg = loft(hst, x => [[sh.halfW(x) * .955 - .012, hsec(x)[0][1] - .004], ...hsec(x).slice(1)], () => 'p', { p: paint });
  const hu = loft(hst, x => [[sh.halfW(x) * .955 - .012, hsec(x)[0][1] - .016], ...hsec(x).slice(1).map(([z, y]) => [z, y - .014])], () => 'u', { u: MAT.under() });
  hu.children.forEach((o: any) => { const g = o.geometry, ix = g.index; if (ix) { for (let i = 0; i + 2 < ix.count; i += 3) { const t = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, t) } ix.needsUpdate = true } else { const p = g.attributes.position; for (let i = 0; i + 2 < p.count; i += 3) { const t = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]; p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, ...t) } } g.computeVertexNormals() });
  for (const grp of [hg, hu]) { grp.position.set(0, -y0h, cf + .005); hood.add(grp) }
  // الكابينة: إزاز مايل + سقف مقوّس + عواميد
  const cw = S.W - .16, roofL = [[cr, belt], [rr, S.roof], [rf, S.roof], [cf, belt]], gst = [];
  for (let i = 0; i <= 36; i++) gst.push(cr + (cf - cr) * i / 36);
  const gsec = x => { const yt = lerpPts(roofL, x), hb = cw / 2, ht = hb * .84, f = Math.min(1, (yt - belt) / .12); return [[hb, belt - .01], [hb - (hb - ht) * f, yt - .035 * f], [ht * .9 * f + hb * (1 - f) * .9, yt], [ht * .45, yt + .025 * f], [0, yt + .03 * f]] };
  const isRoof = x => x > rr + .04 && x < rf - .04;
  loft(gst, gsec, (x, seg) => seg === 0 ? 'g' : (isRoof(x) ? 'p' : 'g'), { g: MAT.glass(), p: paint }).children.slice().forEach(o => body.add(o));
  const edge = (x, j, s) => { const p = gsec(x)[j]; return [s * p[0], p[1], -x] };
  for (const s of [-1, 1]) {
    tube([edge(cf, 0, s), edge((cf + rf) / 2, 1, s), edge(rf, 1, s)], .035, paint, body);              // عمود A
    tube([edge(rf, 1, s), edge((rf + rr) / 2, 1, s), edge(rr, 1, s)], .03, paint, body);                // حافة السقف
    tube([edge(rr, 1, s), edge((rr + cr) / 2, 1, s), edge(cr + .02, 0, s)], .055, paint, body);         // عمود C
    const bx = (rr + rf) / 2 + .05; tube([edge(bx, 0, s), edge(bx, 1, s)], .03, MAT.black(), body);     // عمود B
  }
  for (const x of [cf, cr + .02]) tube([edge(x, 0, -1), [0, belt - .005, -x], edge(x, 0, 1)], .02, MAT.black(), body); // جلدة الإزاز
  return { hood, cw, bx: (rr + rf) / 2 + .05, sh };
}


function vanLoft(P, kind, paint, body) {
  const { L, W, H, wb, r, y0 } = P, hl = L / 2, R = r + .08, ws0 = kind === 'micro' ? .64 : .46, ws1 = kind === 'micro' ? .42 : .28;
  const top = [[-hl, H - .12], [-hl + .1, H], [hl - ws0, H], [hl - ws1, 1.19], [hl - .06, 1.12], [hl, 1.0]];
  const halfW = x => { const e = x > 0 ? x : -x, a = hl - .3; let w = W / 2; if (e > a) { const t = (e - a) / .3; w *= 1 - .07 * t * t } return w };
  const bot = x => { let y = y0 + .05; for (const xa of [wb / 2, -wb / 2]) { const d = x - xa; if (Math.abs(d) < R) y = Math.max(y, r + Math.sqrt(R * R - d * d)) } return y };
  const sec = x => { const w = halfW(x), t = lerpPts(top, x), belt = Math.min(1.16, t - .1), yb = Math.min(bot(x), belt - .08), mid = (yb + belt) / 2, wt = Math.max(belt + .02, t - .13);
    return [[0, yb], [w * .9, yb], [w * .975, yb + .03], [w, Math.min(yb + .1, mid)], [w * 1.004, belt], [w * .955, wt], [w * .9, t - .02], [w * .5, t + .012], [0, t + .016]] };
  const wl = kind === 'micro' ? 3.3 : 2.1, nP = kind === 'micro' ? 5 : 3, x0 = -hl + .25, pil = [x0, hl - ws0 - .05]; for (let i = 1; i < nP; i++) pil.push(x0 + i * wl / nP); pil.push(x0 + wl);
  const isP = x => pil.some(p => Math.abs(x - p) < .045), win = x => x > x0 && x < hl - ws0 + .05, wsZ = x => x > hl - ws0 + .02 && x < hl - ws1 - .01;
  const st = []; for (let i = 0; i <= 70; i++) st.push(-hl + L * i / 70); for (const p of pil) st.push(p - .045, p + .045); st.sort((a, b) => a - b);
  loft(st, sec, (x, seg) => seg === 0 ? 'u' : seg === 4 ? ((win(x) && !isP(x)) || (x > hl - ws0 + .05 && x < hl - ws1 - .02) ? 'g' : 'p') : (seg >= 5 && wsZ(x) ? 'g' : 'p'), { p: paint, u: MAT.under(), g: MAT.glass() }, 'p').children.slice().forEach(o => body.add(o));
  // جلدة سودا حوالين الإزاز القدامي
  for (const s of [-1, 1]) tube([[s * halfW(hl - ws0) * .9, H - .02, -(hl - ws0)], [s * halfW(hl - ws1) * .95, 1.2, -(hl - ws1)]], .025, MAT.black(), body);
}
// ---------- مواصفات الموديلات ----------
// x = طولي (قدام موجب)، y = ارتفاع. الأرقام بالمتر
export const MODELS = {
  fiat128: { L: 3.87, W: 1.59, wb: 2.45, r: .29, ground: .3, belt: .86, roof: 1.37, hoodFront: .76, trunkRear: .8,
    cabin: [-.98, -.6, .5, .86], head: 'round2', grille: 'wide', tail: 'rect', cap: 1 },
  lada: { L: 4.17, W: 1.61, wb: 2.42, r: .3, ground: .32, belt: .88, roof: 1.42, hoodFront: .8, trunkRear: .84,
    cabin: [-1.12, -.72, .56, .98], head: 'round2', grille: 'chrome', tail: 'big', cap: 1, strip: 1 },
  shahin: { L: 4.25, W: 1.65, wb: 2.45, r: .3, ground: .3, belt: .84, roof: 1.39, hoodFront: .74, trunkRear: .8,
    cabin: [-1.15, -.78, .58, 1.02], head: 'rect2', grille: 'black', tail: 'big', cap: 0, wrapBumper: 1 },
  lanos: { L: 4.24, W: 1.68, wb: 2.52, r: .31, ground: .3, belt: .86, roof: 1.43, hoodFront: .72, trunkRear: .86,
    cabin: [-1.05, -.55, .3, 1.15], head: 'trap', grille: 'black', tail: 'big', cap: 0, smooth: 1 },
  peugeot: { L: 4.49, W: 1.69, wb: 2.74, r: .31, ground: .32, belt: .86, roof: 1.4, hoodFront: .74, trunkRear: .78,
    cabin: [-1.25, -.8, .6, 1.05], head: 'trap', grille: 'mesh', tail: 'rect', cap: 1 },
  police: { L: 4.4, W: 1.72, wb: 2.6, r: .31, ground: .32, belt: .9, roof: 1.45, hoodFront: .8, trunkRear: .84,
    cabin: [-1.15, -.75, .65, 1.05], head: 'rect2', grille: 'black', tail: 'big', cap: 0, bar: 1 },
};

// سيدان (فيات / لادا / بيجو / بوليس)
export function buildSedan(key, color, opt: Dict = {}) {
  const S = MODELS[key], g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const { L, W, wb, r } = S, hl = L / 2, xf = wb / 2, xr = -wb / 2, y0 = S.ground, belt = S.belt;
  const worn = opt.worn ?? .6, paint = paintMat(color, worn, opt.seed || 1);
  const [cr, rr, rf, cf] = S.cabin; // قاعدة الإزاز الخلفي، سقف خلف، سقف قدام، قاعدة الإزاز القدامي
  const arches = [{ x: xf, cy: r, r: r + .06, y0 }, { x: xr, cy: r, r: r + .06, y0 }];
  const V2 = buildBodyV2(S, paint, body), cw = V2.cw, bx = V2.bx;
  // تريم كروم على خط الشباك
  for (const s of [-1, 1]) { const t = mesh(rbox(.012, .02, cf - cr, .006), MAT.chrome(), body); t.position.set(s * (W / 2 - .01), belt + .005, -(cf + cr) / 2) }
  if (S.strip) for (const s of [-1, 1]) { const t = mesh(rbox(.014, .025, L - .3, .008), MAT.chrome(), body); t.position.set(s * (W / 2 + .02), belt - .2, 0) }
  if (S.wrapBumper) for (const s of [-1, 1]) { const t = mesh(rbox(.03, .14, L * .9, .02), MAT.black(), body); t.position.set(s * (W / 2 + .025), y0 + .2, 0) }
  // مقاعد ودركسيون جوه
  for (const z of [-.15, .55]) { const st = mesh(rbox(cw - .2, .45, .45, .06), MAT.seat(), body); st.position.set(0, belt - .05, z) }
  const sw = mesh(once('sw', () => new THREE.TorusGeometry(.17, .022, 6, 16)), MAT.black(), body); sw.position.set(-cw / 4, belt + .12, -(cf - .45)); sw.rotation.x = -1.1;
  // تحت العربية
  const un = mesh(new THREE.BoxGeometry(W - .2, .12, L - .4), MAT.under(), body); un.position.y = y0 + .02;
  // اكصدامات
  for (const s of [1, -1]) {
    const b = mesh(rbox(W + .05, S.wrapBumper || S.smooth ? .2 : .11, .13, .045), opt.blackBumper || S.wrapBumper || S.smooth ? (S.smooth ? paint : MAT.black()) : MAT.chrome(), body); b.position.set(0, y0 + .12, -s * (hl + .05));
    const pl = mesh(once('plg', () => new THREE.PlaneGeometry(.34, .17)), plateMat(opt.plate || pick(PLATES)), body); pl.position.set(0, y0 + (s > 0 ? .02 : .3), -s * (hl + .125)); if (s < 0) pl.rotation.y = Math.PI; else pl.rotation.y = 0;
    if (s > 0) pl.rotation.y = Math.PI;
  }
  // الشبكة والفوانيس القدام
  const fz = -(hl + .068), fy = (S.hoodFront + y0) / 2 + .1;
  const gr = mesh(rbox(W * .5, .16, .04, .02), MAT.black(), body); gr.position.set(0, fy, fz);
  if (S.grille === 'chrome' || S.grille === 'wide') for (let i = 0; i < 3; i++) { const bar = mesh(rbox(W * .5, .015, .05, .006), MAT.chrome(), body); bar.position.set(0, fy - .05 + i * .05, fz - .01) }
  if (S.grille === 'mesh') { const fr = mesh(rbox(W * .52, .18, .02, .02), MAT.chrome(), body); fr.position.set(0, fy, fz + .015) }
  const headGeo = S.head === 'round2' ? once('hr', () => new THREE.CylinderGeometry(.075, .075, .05, 20).rotateX(Math.PI / 2)) : S.head === 'trap' ? once('ht', () => new THREE.BoxGeometry(.3, .13, .05)) : once('hb', () => new THREE.BoxGeometry(.26, .14, .05));
  for (const s of [-1, 1]) {
    if (S.head === 'round2') for (const k of [0, 1]) { const h = mesh(headGeo, MAT.head(), body); h.position.set(s * (W * .28 + k * .17), fy, fz - .01); const rim = mesh(once('hrr', () => new THREE.TorusGeometry(.078, .012, 6, 20)), MAT.chrome(), body); rim.position.copy(h.position); rim.position.z -= .02 }
    else { const h = mesh(headGeo, MAT.head(), body); h.position.set(s * (W * .36), fy, fz - .01); const rim = mesh(rbox(.3, .17, .03, .02), MAT.chrome(), body); rim.position.copy(h.position); rim.position.z += .01 }
    const ind = mesh(once('ind', () => new THREE.BoxGeometry(.1, .05, .04)), MAT.amber(), body); ind.position.set(s * (W * .4), y0 + .22, fz);
    // ورا
    const tl = mesh(S.tail === 'big' ? once('tlb', () => new THREE.BoxGeometry(.38, .14, .04)) : once('tlr', () => new THREE.BoxGeometry(.24, .11, .04)), MAT.tail(), body); tl.position.set(s * (W * .36), S.trunkRear - .14, hl + .07);
    // مرايات ومقابض
    const mi = mesh(rbox(.06, .07, .12, .02), MAT.black(), body); mi.position.set(s * (W / 2 + .05), belt + .08, -(cf - .12));
    for (const z of [cf - .35, bx - .12]) { const h = mesh(once('hdl', () => new THREE.BoxGeometry(.015, .025, .11)), MAT.chrome(), body); h.position.set(s * (W / 2 + .005), belt - .1, -z) }
    // خطوط الأبواب
    for (const x of [cf - .02, bx, cr + .05]) { const ln = mesh(once('dl', () => new THREE.BoxGeometry(.006, .52, .01)), MAT.black(), body); ln.position.set(s * (W / 2 + .003), belt - .28, -x) }
  }
  // شكمان
  const ex = mesh(once('exh', () => new THREE.CylinderGeometry(.03, .03, .25, 10).rotateX(Math.PI / 2)), MAT.steel(), body); ex.position.set(W * .3, y0 + .02, hl + .1);
  // إريال
  const an = mesh(once('ant', () => new THREE.CylinderGeometry(.004, .004, .7, 4)), MAT.black(), body); an.position.set(W * .42, belt + .35, -(cf - .15)); an.rotation.z = -.25;
  const hood = V2.hood, hz0 = cf, hoodLen = (hl - .04) - cf;
  const eng = engineBay(W, hoodLen, S.hoodFront - .14, hz0); body.add(eng);
  // العجل
  const wheels = [];
  for (const [x, s, name] of [[xf, 1, 'fr'], [xf, -1, 'fl'], [xr, 1, 'rr'], [xr, -1, 'rl']] as any[]) {
    const w = makeWheel(r, .19, s, S.cap ? MAT.chrome() : MAT.steel()); w.position.set(s * (W / 2 - .13), r, -x); w.name = name; g.add(w); wheels.push(w) }
  if (S.bar) { const lb = new THREE.Group(); lb.position.set(0, S.roof + .06, -(rr + rf) / 2); body.add(lb); mesh(rbox(1.1, .1, .25, .04), MAT.black(), lb);
    const bl = new THREE.MeshStandardMaterial({ color: 0x2050ff, emissive: 0x1030ff, emissiveIntensity: 1.2 }), rd = new THREE.MeshStandardMaterial({ color: 0xff2020, emissive: 0xff1010, emissiveIntensity: 1.2 });
    mesh(rbox(.45, .1, .2, .04), bl, lb).position.set(-.3, .07, 0); mesh(rbox(.45, .1, .2, .04), rd, lb).position.set(.3, .07, 0); g.userData.lights = [bl, rd] }
  Object.assign(g.userData, { body, wheels, hood, engine: eng, L, W, H: S.roof + .05, r, hoodY: belt, hoodZ: -(hz0 + hoodLen), paint, eye: new THREE.Vector3(-cw * .22, belt + .3, -(cf - .95)), roofY: S.roof, cabW: cw, belt });
  return g;
}
// الماتور تحت الكبوت
function engineBay(W, len, y, z0) {
  const e = new THREE.Group(); e.visible = false; e.position.set(0, y, -(z0 + len / 2));
  const cav = mesh(new THREE.BoxGeometry(W - .22, .02, len - .1), MAT.under(), e); cav.position.y = .015;
  const blk = mesh(rbox(W * .38, .2, len * .45, .03), new THREE.MeshStandardMaterial({ color: 0x5c5c58, metalness: .6, roughness: .5 }), e); blk.position.set(0, .12, .02);
  const vc = mesh(rbox(W * .32, .06, len * .38, .02), new THREE.MeshStandardMaterial({ color: 0x8a2a1a, metalness: .4, roughness: .5 }), e); vc.position.set(0, .25, .02);
  const af = mesh(new THREE.CylinderGeometry(.17, .17, .09, 20), MAT.black(), e); af.position.set(W * .2, .22, -len * .05);
  const bat = mesh(rbox(.24, .18, .17, .02), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: .6 }), e); bat.position.set(-W * .3, .1, len * .22);
  for (const [dx, c] of [[.07, 0xc0392b], [-.07, 0x222222]] as any[]) { const t = mesh(new THREE.CylinderGeometry(.018, .018, .04, 8), new THREE.MeshStandardMaterial({ color: c }), e); t.position.set(-W * .3 + dx, .21, len * .22) }
  const rad = mesh(new THREE.BoxGeometry(W * .7, .2, .05), new THREE.MeshStandardMaterial({ color: 0x3a3a38, metalness: .5, roughness: .5 }), e); rad.position.set(0, .12, -len * .45);
  const res = mesh(new THREE.CylinderGeometry(.06, .06, .12, 12), new THREE.MeshStandardMaterial({ color: 0xe8e0c8, transparent: true, opacity: .85 }), e); res.position.set(W * .3, .1, len * .25);
  for (let i = 0; i < 4; i++) { const h = mesh(new THREE.CylinderGeometry(.015, .015, .25, 6), MAT.black(), e); h.position.set(-.1 + i * .07, .3, .05); h.rotation.z = Math.PI / 2 }
  e.userData.battery = bat; return e;
}

// ميكروباص (هاي ايس قديم) / سوزوكي / نص نقل
export function buildVan(kind, color, opt: Dict = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const P = kind === 'micro' ? { L: 4.7, W: 1.75, H: 2.0, wb: 2.55, r: .32, y0: .34, front: .55 } : kind === 'suzuki' ? { L: 3.4, W: 1.48, H: 1.85, wb: 1.84, r: .27, y0: .3, front: .35 } : { L: 4.6, W: 1.68, H: 1.6, wb: 2.8, r: .32, y0: .36, front: 1.2 };
  const { L, W, H, wb, r, y0 } = P, hl = L / 2, paint = paintMat(color, opt.worn ?? .65, opt.seed || 2);
  const arches = [{ x: wb / 2, cy: r, r: r + .07, y0 }, { x: -wb / 2, cy: r, r: r + .07, y0 }];
  let prof;
  if (kind === 'pickup') prof = [[-hl, y0], [-hl, .95], [hl - 1.75, .95], [hl - 1.75, 1.0], [hl - 1.0, 1.0], [hl - .05, .92], [hl, .82], [hl, y0 + .05], 'arches', [-hl, y0]];
  if (kind === 'pickup') mesh(extrudeSide(prof, W, .06, arches), paint, body); else vanLoft(P, kind, paint, body);
  const glass = MAT.glass();
  if (kind === 'pickup') {
    const x0 = hl - 1.75, x1 = hl - 1.0;
    { const base = .98, roof = 1.64, cw = W - .1, rl = [[x0 - .02, base], [x0, roof - .04], [x0 + .05, roof], [x1 - .32, roof], [x1, base]], gst = []; for (let i = 0; i <= 30; i++) gst.push(x0 - .02 + (x1 - x0 + .02) * i / 30);
      const gsec = x => { const yt = lerpPts(rl, x), hb = cw / 2, ht = hb * .9, f = Math.min(1, (yt - base) / .12); return [[hb, base - .02], [hb, base + .3 * f], [hb - (hb - ht) * f, yt - .04 * f], [ht * .9, yt], [0, yt + .02 * f]] };
      loft(gst, gsec, (x, seg) => seg === 0 ? 'p' : seg === 1 ? ((x > x0 + .1 && x < x1 - .4) ? 'g' : 'p') : (x > x1 - .3 ? 'g' : 'p'), { g: glass, p: paint }, 'p').children.slice().forEach(o => body.add(o));
      const bw = mesh(rbox(W - .36, .32, .02, .02), glass, body); bw.position.set(0, 1.36, -(x0 - .035)) }
    // صندوق النقل
    for (const s of [-1, 1]) { const sd = mesh(rbox(.06, .38, 1.9, .02), paint, body); sd.position.set(s * (W / 2 - .03), 1.15, -(-hl + .98)) }
    const tg = mesh(rbox(W, .38, .06, .02), paint, body); tg.position.set(0, 1.15, hl - .03);
    if (opt.cargo) for (let i = 0; i < 10; i++) { const c = mesh(once('mel', () => new THREE.SphereGeometry(.17, 12, 10)), once('melm', () => new THREE.MeshStandardMaterial({ color: 0x2f6b2a, roughness: .6 })), body); c.position.set(rnd(-.55, .55), 1.12 + (i > 5 ? .2 : 0), -(-hl + rnd(.3, 1.7))) }
  } else {
    const rw = mesh(rbox(W - .34, .5, .02, .02), glass, body); rw.position.set(0, H - .42, hl + .005);
    if (kind === 'micro') { for (const s of [-1, 1]) { const st = mesh(rbox(.02, .14, L - .3, .01), once('mstripe', () => new THREE.MeshStandardMaterial({ color: 0x2a5aa8, roughness: .5 })), body); st.position.set(s * (W / 2 + .03), .95, 0) }
      const rack = mesh(rbox(W - .3, .05, L * .5, .02), MAT.black(), body); rack.position.set(0, H + .1, .3) }
    for (let k = 0; k < 2; k++) { const st = mesh(rbox(W - .3, .45, .4, .05), MAT.seat(), body); st.position.set(0, 1.05, -(hl - .9 - k * 1.1)) }
  }
  // قدام وورا
  for (const s of [1, -1]) { const b = mesh(rbox(W + .04, .12, .12, .04), kind === 'pickup' ? MAT.chrome() : MAT.black(), body); b.position.set(0, y0 + .12, -s * (hl + .05));
    const pl = mesh(once('plg', () => new THREE.PlaneGeometry(.34, .17)), plateMat(pick(PLATES)), body); pl.position.set(0, y0 + .3, -s * (hl + .115)); pl.rotation.y = s > 0 ? Math.PI : 0 }
  for (const s of [-1, 1]) { const h = mesh(once('vh', () => new THREE.BoxGeometry(.24, .14, .05)), MAT.head(), body); h.position.set(s * W * .35, kind === 'pickup' ? .72 : .78, -(hl + .075));
    const t = mesh(once('vt', () => new THREE.BoxGeometry(.12, .26, .04)), MAT.tail(), body); t.position.set(s * W * .42, .75, hl + .075);
    const mi = mesh(rbox(.07, .12, .12, .02), MAT.black(), body); mi.position.set(s * (W / 2 + .08), kind === 'pickup' ? 1.2 : 1.35, -(hl - P.front - .1)) }
  const gr = mesh(rbox(W * .5, .14, .04, .02), MAT.black(), body); gr.position.set(0, .75, -(hl + .075));
  const un = mesh(new THREE.BoxGeometry(W - .2, .14, L - .5), MAT.under(), body); un.position.y = y0 + .03;
  // كبوت (قدام العربية)
  const hood = new THREE.Group(); const hl2 = kind === 'pickup' ? .75 : kind === 'micro' ? .36 : .22; hood.position.set(0, kind === 'pickup' ? 1.0 : 1.155, -(hl - hl2 - .05)); body.add(hood);
  const hp = mesh(rbox(W - (kind === 'pickup' ? .2 : .3), .035, hl2, .015), paint, hood); hp.position.z = -hl2 / 2;
  const eng = engineBay(W, hl2, kind === 'pickup' ? .98 : 1.05, hl - hl2 - .05); body.add(eng);
  const wheels = [];
  for (const [x, s, n] of [[wb / 2, 1, 'fr'], [wb / 2, -1, 'fl'], [-wb / 2, 1, 'rr'], [-wb / 2, -1, 'rl']] as any[]) { const w = makeWheel(r, .21, s, MAT.steel()); w.position.set(s * (W / 2 - .14), r, -x); w.name = n; g.add(w); wheels.push(w) }
  const ey = kind === 'pickup' ? 1.28 : 1.45, ez = kind === 'pickup' ? -(hl - 1.0 - .72) : -(hl - P.front - .55);
  Object.assign(g.userData, { body, wheels, hood, engine: eng, L, W, H, r, hoodY: hood.position.y, hoodZ: -hl, paint, eye: new THREE.Vector3(-W * .22, ey, ez), roofY: kind === 'pickup' ? 1.6 : H, cabW: W - .2, belt: ey - .4 });
  return g;
}
// توكتوك باجاج (أسود وتحت، أصفر قدام، شمسية سودا)
export function buildTuk(color = 0xe8a21a) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const blk = paintMat(0x1e1e20, .45, 3), yel = paintMat(color, .4, 4), canvas = once('tukcan', () => new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: .95, side: THREE.DoubleSide }));
  // جسم تحت أسود بانحناءة قدام
  { const top = [[-1.24, .9], [-1.17, .97], [.3, .97], [.75, .93], [1.12, .76], [1.24, .48]];
    const hw = x => x < .3 ? .66 : .66 - (x - .3) * .27, sec = x => { const w = hw(x), t = lerpPts(top, x), yb = .3; return [[0, yb], [w * .9, yb], [w, yb + .1], [w * 1.01, (yb + t) / 2], [w * .97, t - .06], [w * .82, t], [0, t + .02]] };
    const st = []; for (let i = 0; i <= 40; i++) st.push(-1.24 + 2.48 * i / 40);
    loft(st, sec, (x, seg) => seg === 0 ? 'u' : 'p', { p: blk, u: MAT.under() }, 'p').children.slice().forEach(o => body.add(o));
    // الوش الأصفر المدوّر (كابينة السواق)
    const nt = [[.42, 1.42], [.6, 1.4], [1.0, 1.22], [1.2, .98]], nst = []; for (let i = 0; i <= 20; i++) nst.push(.42 + .78 * i / 20);
    const nsec = x => { const w = .64 - Math.max(0, x - .5) * .3, t = lerpPts(nt, x), b = .95; return [[w * .98, b], [w, (b + t) / 2], [w * .94, t - .05], [w * .75, t], [0, t + .02]] };
    loft(nst, nsec, () => 'y', { y: yel }, 'y').children.slice().forEach(o => body.add(o)) }
  const fr = { position: new THREE.Vector3() };
  const ws = mesh(rbox(1.18, .62, .03, .03), MAT.glass(), body); ws.position.set(0, 1.55, -.95); ws.rotation.x = .08;
  const bar = mesh(rbox(1.34, .1, .12, .04), yel, body); bar.position.set(0, 1.9, -.95);
  const roof = mesh(rbox(1.42, .06, 2.25, .03), canvas, body); roof.position.set(0, 1.97, .1);
  for (const s of [-1, 1]) { const side = mesh(new THREE.PlaneGeometry(1.45, .85), canvas, body); side.position.set(s * .7, 1.52, .55); side.rotation.y = Math.PI / 2;
    const rail = mesh(new THREE.CylinderGeometry(.018, .018, 1.0, 6), MAT.black(), body); rail.position.set(s * .66, 1.45, -.3) }
  const back = mesh(new THREE.PlaneGeometry(1.4, .9), canvas, body); back.position.set(0, 1.5, 1.22);
  // فوانيس مدوّرة ولوجو وغماز
  for (const s of [-1, 1]) { const h = mesh(once('tbh', () => new THREE.CylinderGeometry(.09, .09, .05, 18).rotateX(Math.PI / 2)), MAT.head(), body); h.position.set(s * .33, .92, -1.21);
    const ri = mesh(once('tbr', () => new THREE.TorusGeometry(.095, .014, 6, 18)), MAT.chrome(), body); ri.position.set(s * .33, .92, -1.235);
    const ind = mesh(once('tbi', () => new THREE.BoxGeometry(.12, .05, .03)), MAT.amber(), body); ind.position.set(s * .5, 1.12, -1.2);
    const ms = mesh(once('tbm', () => new THREE.CylinderGeometry(.008, .008, .35, 5)), MAT.black(), body); ms.position.set(s * .72, 1.85, -1.0); ms.rotation.z = -s * .5;
    const mh = mesh(once('tbmh', () => new THREE.SphereGeometry(.06, 10, 8)), MAT.black(), body); mh.position.set(s * .85, 2.0, -1.0) }
  mesh(rbox(.16, .1, .02, .01), MAT.chrome(), body).position.set(0, .9, -1.235);
  const pl = mesh(once('plg', () => new THREE.PlaneGeometry(.34, .17)), plateMat(pick(PLATES)), body); pl.position.set(0, 1.12, -1.205); pl.rotation.y = Math.PI;
  const seat = mesh(rbox(1.1, .4, .5, .08), MAT.seat(), body); seat.position.set(0, 1.12, .6);
  const wheels = [];
  for (const [x, z, n] of [[0, -.98, 'fr'], [-.62, .72, 'rl'], [.62, .72, 'rr']] as any[]) { const w = makeWheel(.23, .13, x >= 0 ? 1 : -1, MAT.steel()); w.position.set(x, .23, z); w.name = n; g.add(w); wheels.push(w) }
  Object.assign(g.userData, { body, wheels, L: 2.6, W: 1.4, H: 2, r: .23, paint: yel });
  return g;
}
// أتوبيس النقل العام (أصفر وأزرق)
function busTex() { return once('busT', () => { const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#1b2a3a'; x.fillRect(0, 0, 512, 64);
  x.fillStyle = '#f2f2f2'; x.font = 'bold 36px Lalezar, Cairo, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText('قل أعوذ برب الفلق', 256, 34); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }) }
export function buildBus() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const L = 11, W = 2.5, H = 3.05, r = .48, y0 = .45;
  const yel = paintMat(0xf2b81c, .45, 5), blu = paintMat(0x3b8fd0, .45, 6);
  const arches = [{ x: L / 2 - 2.3, cy: r, r: r + .08, y0 }, { x: -L / 2 + 2.9, cy: r, r: r + .08, y0 }];
  mesh(extrudeSide([[-L / 2, y0], [-L / 2, 1.35], [L / 2, 1.35], [L / 2, y0], 'arches', [-L / 2, y0]], W, .06, arches), blu, body);
  mesh(extrudeSide([[-L / 2, 1.35], [-L / 2, H - .1], [-L / 2 + .1, H], [L / 2 - .15, H], [L / 2, H - .2], [L / 2, 1.35], [-L / 2, 1.35]], W, .06), yel, body);
  for (const s of [-1, 1]) { const w = mesh(rbox(.04, .95, L - 2.6, .03), MAT.glass(), body); w.position.set(s * (W / 2 + .01), 2.15, .4);
    for (let i = 1; i < 6; i++) { const p = mesh(once('bp', () => new THREE.BoxGeometry(.05, .97, .08)), yel, body); p.position.set(s * (W / 2 + .015), 2.15, .4 - (L - 2.6) / 2 + i * (L - 2.6) / 6) } }
  const ws = mesh(rbox(W - .2, 1.3, .04, .03), MAT.glass(), body); ws.position.set(0, 2.0, -(L / 2 + .065));
  const sg = mesh(new THREE.PlaneGeometry(W - .4, .28), new THREE.MeshBasicMaterial({ map: busTex() }), body); sg.position.set(0, 2.82, -(L / 2 + .07)); sg.rotation.y = Math.PI;
  const dr = mesh(rbox(.04, 1.9, 1.0, .02), MAT.glass(), body); dr.position.set(W / 2 + .02, 1.5, -(L / 2 - 1.1));
  for (const s of [-1, 1]) { const h = mesh(once('bh', () => new THREE.BoxGeometry(.3, .16, .05)), MAT.head(), body); h.position.set(s * .9, .85, -(L / 2 + .07));
    const t = mesh(once('bt', () => new THREE.BoxGeometry(.18, .35, .05)), MAT.tail(), body); t.position.set(s * 1.05, 1.0, L / 2 + .07);
    const mi = mesh(rbox(.08, .3, .15, .03), MAT.black(), body); mi.position.set(s * (W / 2 + .2), 2.4, -(L / 2 + .1)) }
  const bm = mesh(rbox(W + .04, .25, .15, .05), MAT.black(), body); bm.position.set(0, .6, -(L / 2 + .07));
  const un = mesh(new THREE.BoxGeometry(W - .2, .2, L - .6), MAT.under(), body); un.position.y = y0;
  const wheels = [];
  for (const [x, s, n] of [[L / 2 - 2.3, 1, 'fr'], [L / 2 - 2.3, -1, 'fl'], [-L / 2 + 2.9, 1, 'rr'], [-L / 2 + 2.9, -1, 'rl']] as any[]) { const w = makeWheel(r, .3, s, MAT.steel()); w.position.set(s * (W / 2 - .2), r, -x); w.name = n; g.add(w); wheels.push(w) }
  Object.assign(g.userData, { body, wheels, L, W, H, r, paint: yel });
  return g;
}
// ميكروباص رمسيس القديم (أبيض وأزرق ومصدّي)
export function buildRamses() {
  const g = buildVan('suzuki', 0xeeeeea, { worn: .9, seed: 4 }), u = g.userData, { body, W, L } = u;
  const blu = paintMat(0x3f8fb8, .85, 4), rust = once('rustm', () => new THREE.MeshStandardMaterial({ color: 0x7a4020, roughness: 1 }));
  for (const s of [-1, 1]) { const p = mesh(rbox(.02, .55, L - .4, .01), blu, body); p.position.set(s * (W / 2 + .035), .62, 0) }
  for (let i = 0; i < 6; i++) { const p = mesh(rbox(.025, rnd(.12, .35), rnd(.2, .6), .02), rust, body); p.position.set((Math.random() < .5 ? -1 : 1) * (W / 2 + .04), rnd(.4, 1.4), rnd(-L / 2 + .3, L / 2 - .3)) }
  const fr = mesh(rbox(W * .9, .5, .05, .05), rust, body); fr.position.set(0, .75, -(L / 2 + .09));
  return g;
}
// مصنع عام
export const CAR_COLORS = [0xe6dcc2, 0x8fb0c4, 0x7a2a22, 0x2f4a3a, 0xd8d4c8, 0x3a4a6b, 0xc9a86a, 0x5a5f63, 0xece9e0, 0x8a6b4a, 0xb8302a, 0x1f1f22, 0x6f8f5a, 0xd9b44a, 0x4a6f8f, 0x9a9a94, 0xc46a2a, 0x5a3a6b, 0x2a6b6b, 0xe8c8a0, 0x8a1c1c, 0x3f5f3f];
// شكل العربيات: real (الافتراضي، V11) — ولو حد عايز شكل تاني: localStorage ta3bana_cars = v9 أو v8
let CAR_STYLE = 'real'; try { const v = localStorage.getItem('ta3bana_cars'); if (v === 'v8' || v === 'v9') CAR_STYLE = v } catch (e) {}
export function buildVehicle(type?, color?, opt: Dict = {}) {
  if (hasGlb(type) && type !== 'tuk') return buildGlb(type, color, opt);
  if (type === 'tuk' && opt.glb && hasGlb('tuk')) return buildGlb(type, color, opt);
  if (type === 'sport') type = 'lanos'; // لو ملف العربية الحقيقية ماتحمّلش
  if (type === 'wagon' || type === 'corolla' || type === 'oldcar') type = 'lada';
  if (CAR_STYLE === 'real' && REAL_TYPES.includes(type)) return buildReal(type, color, opt);
  if (CAR_STYLE === 'v9' && V9_TYPES.includes(type)) return buildV9(type, color, opt);
  switch (type) {
    case 'fiat': return buildSedan('fiat128', color ?? pick(CAR_COLORS), opt);
    case 'lada': return buildSedan('lada', color ?? pick(CAR_COLORS), opt);
    case 'peugeot': return buildSedan('peugeot', color ?? pick(CAR_COLORS), opt);
    case 'taxi': { const c = buildSedan('fiat128', 0x1a1a1c, { ...opt, worn: .55 }); addTaxiStripe(c); return c }
    case 'lanos': return buildSedan('lanos', color ?? pick([0x1f5f5a, 0xb8bcc0, 0x2a2a2e, 0x8a1c1c, 0xe8e8e4]), { ...opt, worn: .35 });
    case 'shahin': return buildSedan('shahin', color ?? pick([0x8a1c22, 0xe8e2d0, 0x2f4a6b, 0x6b6b66]), { ...opt, worn: .55 });
    case 'taxiw': { const c = buildSedan('shahin', 0xf2f2ee, { ...opt, worn: .45 }); addChecker(c); return c }
    case 'bus': return buildBus();
    case 'ramses': return buildRamses();
    case 'police': return buildSedan('police', 0x1f2a44, { ...opt, worn: .2, blackBumper: 1, plate: 'ش ر ط|١٢٢' });
    case 'micro': return buildVan('micro', 0xf0eee8, opt);
    case 'suzuki': return buildVan('suzuki', color ?? 0xf0eee8, opt);
    case 'pickup': return buildVan('pickup', color ?? pick([0x2f5d8c, 0x8c2f2f, 0xd8d4c8]), opt);
    case 'tuk': return buildTuk(color ?? pick([0xb8302a, 0x2a5aa8, 0x1f1f1f, 0x2f7a3a]));
  }
}
function addChecker(c) { const { body, W, L } = c.userData; const t = once('chk', () => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 16; const x = cv.getContext('2d'); for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#111' : '#f2f2ee'; x.fillRect(i * 8, 0, 8, 8); x.fillStyle = i % 2 ? '#f2f2ee' : '#111'; x.fillRect(i * 8, 8, 8, 8) } const tt = new THREE.CanvasTexture(cv); tt.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: tt, roughness: .5 }) });
  for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.PlaneGeometry(L * .75, .1), t); st.position.set(s * (W / 2 + .03), .62, 0); st.rotation.y = s * Math.PI / 2; body.add(st) } }
function addTaxiStripe(c) { const { body, W, L } = c.userData; const m = once('taxiw', () => new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: .5 }));
  for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(.012, .2, L * .7), m); st.position.set(s * (W / 2 + .012), .55, 0); body.add(st) }
  const sign = new THREE.Mesh(new THREE.BoxGeometry(.5, .14, .2), m); sign.position.set(0, 1.45, .05); body.add(sign) }

// دمج عربيات الزحمة في قطع قليلة (أداء)
export function flatten(g) { g.updateMatrixWorld(true); const by = new Map();
  g.traverse((o: any) => { if (!o.isMesh) return; for (let q = o; q && q !== g; q = q.parent) if (!q.visible) return; let x = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); x.applyMatrix4(o.matrixWorld);
    for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(k) && !(k === 'color' && o.material.vertexColors)) x.deleteAttribute(k);
    if (!x.attributes.uv) x.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(x.attributes.position.count * 2), 2)); x.clearGroups();
    if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(x) });
  const out = new THREE.Group(); by.forEach((l, m) => { const mg = new THREE.Mesh(mergeGeometries(l), m); mg.castShadow = true; mg.receiveShadow = true; out.add(mg); l.forEach(q => q.dispose()) });
  const u = g.userData; if (u && u.L) out.add(blobShadow(u.L, u.W)); return out }
// ضل ناعم تحت العربية (بيلزّقها في الأرض)
let _blobM; export function blobShadow(L, W) { if (!_blobM) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(.55, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    _blobM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }) }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.35, L * 1.18).rotateX(-Math.PI / 2), _blobM); m.position.y = .025; m.renderOrder = 1; return m }

// ---------- جوّه العربية: تابلوه ودركسيون وعدادات ومراية (شكل مصري قديم) ----------
function gaugeTex(kind) { return once('gauge' + kind, () => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#111'; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill(); x.strokeStyle = '#cfc8b0'; x.lineWidth = 6; x.beginPath(); x.arc(128, 128, 116, 0, 7); x.stroke();
  x.fillStyle = '#e8e2cc'; x.font = 'bold 30px Cairo, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (kind === 'fuel' || kind === 'tmp') { x.font = 'bold 54px Cairo, sans-serif'; const lab = kind === 'fuel' ? ['E', 'F'] : ['C', 'H'];
    for (let i = 0; i <= 4; i++) { const a = Math.PI * .75 + i / 4 * Math.PI * 1.5; x.save(); x.translate(128, 128); x.rotate(a); x.fillStyle = (kind === 'fuel' ? i === 0 : i === 4) ? '#ff4030' : '#e8e2cc'; x.fillRect(80, -6, 30, 12); x.restore() }
    x.fillStyle = '#e8e2cc'; x.fillText(lab[0], 128 + Math.cos(Math.PI * .75) * 58, 128 + Math.sin(Math.PI * .75) * 58); x.fillText(lab[1], 128 + Math.cos(Math.PI * .25) * 58, 128 + Math.sin(Math.PI * .25) * 58);
    x.font = 'bold 46px sans-serif'; x.fillText(kind === 'fuel' ? '⛽' : '🌡', 128, 190); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }
  const n = kind === 'spd' ? 8 : 6; for (let i = 0; i <= n; i++) { const a = Math.PI * .75 + i / n * Math.PI * 1.5; x.save(); x.translate(128, 128); x.rotate(a); x.fillRect(86, -3, 22, 6); x.restore();
    x.fillText(String(kind === 'spd' ? i * 20 : i), 128 + Math.cos(a) * 64, 128 + Math.sin(a) * 64) }
  x.font = 'bold 20px Cairo, sans-serif'; x.fillText(kind === 'spd' ? 'كم/س' : 'x1000', 128, 186);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }) }
function stickerTex(text, bg, fg) { return once('stk' + text, () => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 256, 64);
  x.fillStyle = fg; x.font = 'bold 34px Lalezar, Cairo, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 36); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }) }
const DASH = { fiat: [0x1d1b19, 0x7a1c22, 'ما شاء الله'], lada: [0x4a2e1c, 0x2a3b6b, 'الله أكبر'], peugeot: [0x2a2a2c, 0x5b1a1a, 'يا رب سترك'], taxi: [0x1d1b19, 0xc23a2a, 'حسبي الله'], suzuki: [0x6b6b66, 0x1f4a7a, 'رزق يا رب'], pickup: [0x3a3632, 0x7a5a1c, 'توكلت على الله'], police: [0x1d1d1f, 0x1d1d1f, ''] };
// خامات التابلوه: جلد/فينيل محبب، فرو، ووش راديو كاسيت
let _vin, _fur, _rad;
function vinylTex() { if (_vin) return _vin; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#bbb'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2600; i++) { const v = 150 + Math.random() * 90 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(Math.random() * 128, Math.random() * 128, 1.5, 1.5) } _vin = new THREE.CanvasTexture(c); _vin.wrapS = _vin.wrapT = THREE.RepeatWrapping; _vin.repeat.set(6, 3); return _vin }
function furTex() { if (_fur) return _fur; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#ddd'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1800; i++) { const v = 120 + Math.random() * 135 | 0, px = Math.random() * 128, py = Math.random() * 128; x.strokeStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.random() * 4 - 2, py + 3 + Math.random() * 4); x.stroke() }
  _fur = new THREE.CanvasTexture(c); _fur.wrapS = _fur.wrapT = THREE.RepeatWrapping; _fur.repeat.set(8, 3); _fur.colorSpace = THREE.SRGBColorSpace; return _fur }
function radioTex() { if (_rad) return _rad; const c = document.createElement('canvas'); c.width = 256; c.height = 84; const x = c.getContext('2d'); x.fillStyle = '#111'; x.fillRect(0, 0, 256, 84);
  x.fillStyle = '#2a2a2a'; x.fillRect(70, 18, 116, 30); x.fillStyle = '#7dff9a'; x.font = 'bold 20px monospace'; x.fillText('FM 98.8', 82, 40); x.fillStyle = '#555'; x.fillRect(70, 54, 116, 14);
  for (const [cx] of [[30], [226]] as any[]) { x.fillStyle = '#c8c8c8'; x.beginPath(); x.arc(cx, 42, 18, 0, 7); x.fill(); x.fillStyle = '#777'; x.beginPath(); x.arc(cx, 42, 8, 0, 7); x.fill() }
  for (let i = 0; i < 5; i++) { x.fillStyle = '#9a9a9a'; x.fillRect(74 + i * 23, 70, 18, 8) } _rad = new THREE.CanvasTexture(c); _rad.colorSpace = THREE.SRGBColorSpace; return _rad }
export function addCockpit(g, type) {
  if (g.userData.glb) return; // العربيات الحقيقية ليها تابلوه ودركسيون جوّاها
  const u = g.userData, e = u.eye, body = u.body, cw = u.cabW, [dc, fur, stk] = DASH[type] || DASH.fiat, ck = new THREE.Group(); body.add(ck);
  const dm = new THREE.MeshStandardMaterial({ color: dc, roughness: .62, map: vinylTex(), bumpMap: vinylTex(), bumpScale: .6 }), fm = new THREE.MeshStandardMaterial({ color: fur, roughness: 1, map: furTex() });
  const dz = e.z - .82, dy = e.y - .42;
  mesh(rbox(cw - .04, .26, .5, .05), dm, ck).position.set(0, dy, dz);
  mesh(rbox(cw - .08, .05, .44, .02), fm, ck).position.set(0, dy + .15, dz - .02); // فرو التابلوه
  // تابلوه حقيقي: وش منحني، راديو كاسيت، فتحات تكييف، دُرج، مطافي سجاير، شمّاسات، إطار الإزاز من جوه
  const face = mesh(rbox(cw - .06, .2, .06, .03), dm, ck); face.position.set(0, dy - .04, dz + .27); face.rotation.x = -.25;
  const lower = mesh(rbox(cw - .1, .16, .22, .04), dm, ck); lower.position.set(0, dy - .2, dz + .2);
  const radio = mesh(new THREE.PlaneGeometry(.2, .065), new THREE.MeshBasicMaterial({ map: radioTex() }), ck); radio.position.set(-e.x * .15, dy - .07, dz + .305); radio.rotation.x = -.25;
  const vm = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: .5 });
  for (const vx of [-cw / 2 + .2, -.06, .06, cw / 2 - .2]) { const v = new THREE.Group(); v.position.set(vx, dy + .04, dz + .3); v.rotation.x = -.25; ck.add(v); mesh(rbox(.11, .07, .02, .01), vm, v); for (let q = 0; q < 4; q++) { const sl = mesh(new THREE.BoxGeometry(.1, .006, .025), MAT.chrome(), v); sl.position.set(0, -.025 + q * .017, .005) } }
  const gb = mesh(rbox(.36, .12, .01, .01), new THREE.MeshStandardMaterial({ color: new THREE.Color(dc).multiplyScalar(.8), roughness: .6 }), ck); gb.position.set(-e.x * .95, dy - .17, dz + .315);
  mesh(new THREE.BoxGeometry(.06, .015, .01), MAT.chrome(), ck).position.set(-e.x * .95, dy - .13, dz + .322);
  for (const sx of [e.x, -e.x]) { const sv = mesh(rbox(.42, .02, .2, .01), new THREE.MeshStandardMaterial({ color: 0xcfc4a8, roughness: .9 }), ck); sv.position.set(sx, (u.roofY || e.y + .35) - .06, e.z - .6); sv.rotation.x = .25 }
  for (const sx of [-1, 1]) { const ap = mesh(new THREE.BoxGeometry(.06, .55, .06), dm, ck); ap.position.set(sx * (cw / 2 - .04), e.y + .02, e.z - .78); ap.rotation.x = -.62 }
  const ash = mesh(new THREE.BoxGeometry(.08, .03, .05), MAT.chrome(), ck); ash.position.set(0, dy - .25, dz + .31);
  // عدادات كبيرة وواضحة فوق الدركسيون
  const wood = new THREE.MeshStandardMaterial({ color: 0x6e4424, roughness: .45 });
  mesh(rbox(cw - .12, .045, .02, .01), wood, ck).position.set(0, dy + .03, dz + .255);
  const bin = mesh(rbox(.48, .2, .18, .05), dm, ck); bin.position.set(e.x, dy + .15, dz + .17);
  const hood = mesh(rbox(.52, .035, .15, .02), dm, ck); hood.position.set(e.x, dy + .265, dz + .2);
  const ringM = MAT.chrome(), gm = (k) => new THREE.MeshBasicMaterial({ map: gaugeTex(k) });
  const G: [string, number, number][] = [['spd', -.1, .075], ['rpm', .1, .068], ['fuel', -.21, .036], ['tmp', .21, .036]], ndl = [];
  const nm = new THREE.MeshBasicMaterial({ color: 0xff5a1a });
  for (const [k, ox, r] of G) {
    const y = dy + (r > .05 ? .17 : .13), z = dz + .265;
    const f = mesh(new THREE.CircleGeometry(r, 32), gm(k), ck); f.position.set(e.x + ox, y, z);
    const ring = mesh(new THREE.TorusGeometry(r, .006, 6, 32), ringM, ck); ring.position.set(e.x + ox, y, z + .002);
    const n = new THREE.Mesh(new THREE.BoxGeometry(.006, r * .85, .003).translate(0, r * .38, 0), nm); n.position.set(e.x + ox, y, z + .005); ck.add(n); ndl.push(n);
  }
  // لمبات التحذير (زيت/بطارية) بتنوّر لما الماتور طافي
  const warn = [];
  for (const [i, col] of [[0, 0xff2a1a], [1, 0xffb000]] as any[]) { const l = mesh(new THREE.CircleGeometry(.012, 12), new THREE.MeshBasicMaterial({ color: col }), ck); l.position.set(e.x - .02 + i * .04, dy + .07, dz + .266); warn.push(l) }
  const n1 = ndl[0], n2 = ndl[1];
  // دركسيون (أوطى شوية عشان العدادات تبان)
  const sw = new THREE.Group(); sw.position.set(e.x, e.y - .47, e.z - .42); sw.rotation.x = -.4; sw.scale.setScalar(.92); ck.add(sw);
  mesh(new THREE.TorusGeometry(.19, .016, 8, 32), MAT.black(), sw);
  for (const a of [0, Math.PI]) { const sp = mesh(new THREE.BoxGeometry(.17, .02, .012), MAT.black(), sw); sp.position.set(Math.cos(a) * .095, Math.sin(a) * .095, 0); sp.rotation.z = a }
  mesh(new THREE.CylinderGeometry(.055, .055, .03, 16).rotateX(Math.PI / 2), MAT.chrome(), sw);
  const col = mesh(new THREE.CylinderGeometry(.03, .03, .32, 8), MAT.black(), ck); col.position.set(e.x, e.y - .58, e.z - .55); col.rotation.x = 1.15;
  // كاسيت وراديو
  mesh(rbox(.2, .06, .03, .01), MAT.steel(), ck).position.set(0, dy + .02, dz + .26);
  // مراية جوّه + مسبحة
  const mir = new THREE.Group(); mir.position.set(0, u.roofY - .12, e.z - .62); mir.scale.setScalar(.6); ck.add(mir);
  mesh(rbox(.3, .1, .03, .02), MAT.black(), mir);
  const glassMir = new THREE.Mesh(new THREE.PlaneGeometry(.27, .08), new THREE.MeshBasicMaterial({ color: 0x777777 })); glassMir.position.z = .017; mir.add(glassMir);
  const beads = new THREE.Group(); beads.position.set(0, -.05, 0); mir.add(beads);
  const bm = new THREE.MeshStandardMaterial({ color: 0x6b3a1c, roughness: .4 }), bg = new THREE.SphereGeometry(.011, 8, 6);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, b = new THREE.Mesh(bg, bm); b.position.set(Math.sin(a) * .035, -.07 - Math.cos(a) * .07, 0); beads.add(b) }
  const tas = new THREE.Mesh(new THREE.ConeGeometry(.012, .04, 8), new THREE.MeshStandardMaterial({ color: 0x1f6b3a })); tas.position.y = -.17; beads.add(tas);
  // ستيكر على التابلوه + علبة مناديل
  if (stk) { const s = mesh(new THREE.PlaneGeometry(.22, .055), new THREE.MeshBasicMaterial({ map: stickerTex(stk, '#f2e6c8', '#8a1c1c') }), ck); s.position.set(cw * .22, dy + .19, dz + .1); s.rotation.x = -.9 }
  mesh(rbox(.2, .07, .11, .01), new THREE.MeshStandardMaterial({ color: 0xf1e2e8 }), ck).position.set(cw * .28, dy + .2, dz - .05);
  ck.visible = false;
  Object.assign(u, { cockpit: ck, cockpitWheel: sw, needles: ndl, warn, mirrorGlass: glassMir, beads });
}

export function setHeadGlow(k) {
  const m = MAT.head();
  m.emissiveIntensity = 0.35 + k * 3.1;
}
