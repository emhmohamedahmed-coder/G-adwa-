// ================= عربيات بشكل حقيقي (V11) =================
// نفس مقاسات ونسب V9، بس جسم بخطوط حقيقية: إزاز مايل، كبوت وشنطة، أقواس عجل، طلا لامع بيعكس السما،
// اكصدامات كروم وفوانيس بعدسات. وبيطلع نفس البيانات اللي اللعبة محتاجاها (body/wheels/hood/engine/eye...)
import * as THREE from 'three';
import type { Dict } from './types';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MAT, plateMat, PLATES, makeWheel } from './cars';
import { QUALITY } from './render';

const pick = <T>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
const geoCache = new Map<string, THREE.BufferGeometry>();
const once = (k: string, f: () => THREE.BufferGeometry) => geoCache.get(k) || (geoCache.set(k, f()), geoCache.get(k)!);

// ---------- خامات ----------
const paintCache = new Map<number, THREE.Material>();
function paintOf(color: number, own: boolean): THREE.MeshStandardMaterial {
  const mk = () => QUALITY >= 1
    ? new THREE.MeshPhysicalMaterial({ color, roughness: .32, metalness: .25, clearcoat: 1, clearcoatRoughness: .07, envMapIntensity: 1.1 })
    : new THREE.MeshStandardMaterial({ color, roughness: .38, metalness: .25 });
  if (own) return mk();
  let m = paintCache.get(color) as THREE.MeshStandardMaterial; if (!m) { m = mk(); paintCache.set(color, m) } return m;
}
const M2 = {
  glass: new THREE.MeshPhysicalMaterial({ color: 0x18222b, roughness: .04, metalness: .2, envMapIntensity: 1.6, clearcoat: 1 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x121212, roughness: .85 }),
  plastic: new THREE.MeshStandardMaterial({ color: 0x1d1d1f, roughness: .6 }),
  chrome: new THREE.MeshStandardMaterial({ color: 0xf0f0f0, metalness: 1, roughness: .12 }),
  under: new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 1 }),
  engine: new THREE.MeshStandardMaterial({ color: 0x4d4f52, metalness: .6, roughness: .5 }),
  red: new THREE.MeshStandardMaterial({ color: 0xa61b1b, roughness: .4 }),
};

let GLS: THREE.Material = M2.glass; // إزاز العربية الحالية (اللاعب: إزاز شفاف بيتحكم فيه من جوه الكابينة)
// ---------- أدوات ----------
type P2 = [number, number];
/** بروفايل جانبي (z لقدام سالب، y لفوق) بيتعمل extrude بعرض w وحروف مدوّرة */
function sideExtrude(pts: P2[], w: number, bevel: number, segs = 3): THREE.BufferGeometry {
  const sh = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const d = Math.max(.01, w - bevel * 2);
  const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * .8, bevelSegments: segs, curveSegments: 10 });
  g.rotateY(-Math.PI / 2); g.translate(d / 2, 0, 0); g.computeVertexNormals();
  return g;
}
/** قوس العجلة في الحرف السفلي للجسم (من قدام لورا) */
function archPts(zc: number, r: number, ar: number, yb: number, front2rear: boolean): P2[] {
  const dy = yb - r, dz = Math.sqrt(Math.max(0, ar * ar - dy * dy)), a0 = Math.atan2(dy, dz), out: P2[] = [];
  const n = 12;
  for (let k = 0; k <= n; k++) { const a = a0 + (Math.PI - 2 * a0) * (k / n); out.push([zc + Math.cos(a) * ar, r + Math.sin(a) * ar]) }
  return front2rear ? out.reverse().map(([z, y]) => [z, y] as P2) : out;
}
function mesh(g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, cast = true) { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o }
const rbox = (w: number, h: number, d: number, r = .03) => once(`rb${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${r}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001)));

// ---------- الموديلات ----------
type Style = 'sedan' | 'van' | 'pickup' | 'bus' | 'micro';
interface Spec { L: number; W: number; H: number; r: number; style: Style; round?: boolean; wb?: number; hood?: number; trunk?: number; rake?: number; grille?: 'chrome' | 'black' | 'mesh' }
const SPECS: Record<string, Spec> = {
  fiat:    { L: 3.9, W: 1.6, H: 1.4, r: .3, style: 'sedan', round: true, hood: .27, trunk: .2, rake: 1.05, grille: 'chrome' },
  taxi:    { L: 3.9, W: 1.6, H: 1.4, r: .3, style: 'sedan', round: true, hood: .27, trunk: .2, rake: 1.05, grille: 'chrome' },
  lada:    { L: 4.1, W: 1.62, H: 1.44, r: .31, style: 'sedan', round: true, hood: .27, trunk: .21, rake: 1.0, grille: 'chrome' },
  shahin:  { L: 4.2, W: 1.66, H: 1.42, r: .31, style: 'sedan', hood: .28, trunk: .22, rake: 1.2, grille: 'black' },
  taxiw:   { L: 4.2, W: 1.66, H: 1.42, r: .31, style: 'sedan', hood: .28, trunk: .22, rake: 1.2, grille: 'black' },
  peugeot: { L: 4.5, W: 1.7, H: 1.45, r: .33, style: 'sedan', hood: .3, trunk: .23, rake: 1.15, grille: 'mesh' },
  lanos:   { L: 4.24, W: 1.68, H: 1.43, r: .31, style: 'sedan', hood: .27, trunk: .2, rake: 1.55, grille: 'black' },
  police:  { L: 4.24, W: 1.68, H: 1.43, r: .31, style: 'sedan', hood: .27, trunk: .2, rake: 1.55, grille: 'black' },
  suzuki:  { L: 3.4, W: 1.45, H: 1.9, r: .28, style: 'van' },
  ramses:  { L: 4.6, W: 1.75, H: 2.05, r: .33, style: 'micro', round: true },
  pickup:  { L: 4.9, W: 1.75, H: 1.75, r: .36, style: 'pickup' },
  micro:   { L: 5.0, W: 1.85, H: 2.2, r: .34, style: 'micro' },
  bus:     { L: 10.5, W: 2.5, H: 3.1, r: .5, style: 'bus', wb: .62 },
};
export const REAL_TYPES = Object.keys(SPECS);
const TRAFFIC_PAINTS = [0xe6dcc2, 0xece9e0, 0x1f1f22, 0xb8302a, 0x2f4a3a, 0x3a4a6b, 0x9a9a94, 0x8fb0c4, 0xd9b44a, 0x6b6b6b, 0x7a2a22, 0xc9c4b6];

interface Info { belt: number; roof: number; cabW: number; cf: number; hoodY: number; hoodZ0: number; hoodZ1: number; yb: number; front: boolean }

// ---- صالون ----
function sedan(body: THREE.Group, d: Spec, paint: THREE.Material): Info {
  const { L, W, H, r } = d, hl = L / 2;
  const yb = r * .62, belt = r * 1.05 + H * .42, zw = -hl + L * d.hood!, zr = hl - L * d.trunk!;
  const zf = -L * (d.wb ?? .68) / 2, zrw = -zf, ar = r + .07;
  const nose = belt - .1;
  // الجسم التحتاني: قدام لفوق، الكبوت (مكان الماتور فاضي)، الشنطة، ورا لتحت، والحرف السفلي بأقواس العجل
  const lower: P2[] = [
    [-hl + .05, yb + .06], [-hl, yb + .16], [-hl - .01, nose - .05], [-hl + .06, nose + .02],
    [zw, belt + .005],
    [zr, belt + .01], [hl - .16, belt - .01], [hl - .02, belt - .07], [hl, yb + .2], [hl - .06, yb + .06],
    ...archPts(zrw, r, ar, yb, false), ...archPts(zf, r, ar, yb, false),
  ];
  mesh(sideExtrude(lower, W, .06), paint, body);
  // الكبوت (قطعة لوحدها عشان تتفتح)
  // الكابينة الإزاز: عرضها أقل (شكل حقيقي) ومايلة قدام وورا
  const cw = W * .86, rise = H - belt, run = rise * d.rake!, rrun = rise * (d.rake! * .9);
  const zRoofF = zw + run, zRoofR = zr - rrun;
  const cab: P2[] = [[zw + .02, belt - .02], [zRoofF, H - .02], [zRoofR, H - .02], [zr - .02, belt - .02]];
  mesh(sideExtrude(cab, cw, .05), GLS, body, false);
  // السقف + العواميد بلون العربية
  const roofT: P2[] = [[zRoofF - .03, H - .05], [zRoofF + .06, H + .03], [zRoofR - .06, H + .03], [zRoofR + .03, H - .05]];
  mesh(sideExtrude(roofT, cw + .03, .03), paint, body);
  const pillar = (z0: number, z1: number, wid: number) => { const len = Math.hypot(z1 - z0, rise), a = Math.atan2(z1 - z0, rise);
    for (const sx of [-1, 1]) { const p = mesh(rbox(.05, len, wid, .015), paint, body); p.position.set(sx * (cw / 2 + .012), belt + rise / 2, (z0 + z1) / 2); p.rotation.x = a } };
  pillar(zw + .02, zRoofF, .045);                // A
  pillar(zr - .02, zRoofR, .2);                  // C (عريض زي العربيات القديمة)
  { const zb = (zRoofF + zRoofR) / 2 + .05; for (const sx of [-1, 1]) { const p = mesh(rbox(.07, rise, .09, .02), paint, body); p.position.set(sx * (cw / 2 + .005), belt + rise / 2, zb) } } // B
  // جلد الإزاز (حرف كاوتش أسود حوالين الإزاز)
  for (const sx of [-1, 1]) { const s = mesh(rbox(.02, .025, zr - zw, .01), M2.rubber, body); s.position.set(sx * (cw / 2 + .02), belt + .005, (zw + zr) / 2) }
  // تفاصيل الجنب: خطوط الأبواب، أوكر، مرايات، كروم
  const zb = (zRoofF + zRoofR) / 2 + .05;
  for (const sx of [-1, 1]) {
    for (const z of [zw + .05, zb, zr - .12]) { const ln = mesh(once('dl', () => new THREE.BoxGeometry(.006, .5, .008)), M2.plastic, body, false); ln.position.set(sx * (W / 2 + .002), belt - .3, z) }
    for (const z of [zw + .35, zb + .32]) { const h = mesh(rbox(.025, .03, .13, .01), M2.chrome, body, false); h.position.set(sx * (W / 2 + .01), belt - .1, z) }
    const mr = mesh(rbox(.1, .08, .14, .03), M2.plastic, body); mr.position.set(sx * (W / 2 + .06), belt + .1, zw + .18);
    const tr = mesh(rbox(.015, .03, L * .78, .01), M2.chrome, body, false); tr.position.set(sx * (W / 2 + .012), belt - .24, 0);
  }
  return { belt, roof: H + .03, cabW: cw, cf: -zw, hoodY: belt, hoodZ0: -hl + .02, hoodZ1: zw - .01, yb, front: true };
}

// ---- ميكروباص / سوزوكي / رمسيس / أتوبيس ----
function van(body: THREE.Group, d: Spec, paint: THREE.Material, accent: number | null, cargo: boolean): Info {
  const { L, W, H, r, style } = d, hl = L / 2, isBus = style === 'bus';
  const yb = r * .6, belt = yb + (H - yb) * (isBus ? .42 : .46), zf = -L * (d.wb ?? .68) / 2, zrw = -zf, ar = r + .08;
  const nose = isBus ? .25 : style === 'micro' && !d.round ? .55 : .35, rr = isBus ? .2 : .28;
  const pts: P2[] = [
    [-hl + .06, yb + .05], [-hl, yb + .2], [-hl, belt - .1], [-hl + .08, belt + .05], [-hl + nose, H - .05], [-hl + nose + .25, H],
    [hl - rr, H], [hl, H - rr * .6], [hl, yb + .15], [hl - .06, yb + .05],
    ...archPts(zrw, r, ar, yb, false), ...archPts(zf, r, ar, yb, false),
  ];
  const bev = isBus ? .1 : .08;
  mesh(sideExtrude(pts, W, bev, 4), paint, body);
  // الإزاز القدامي المايل
  const wsH = H - .1 - (belt + .05), wsLen = Math.hypot(nose - .08, wsH), wsA = Math.atan2(nose - .08, wsH);
  const ws = mesh(rbox(W * .9, wsLen * .92, .03, .02), GLS, body, false); ws.position.set(0, (belt + .05 + H - .1) / 2, -hl + .04 + (nose - .08) / 2 - .005); ws.rotation.x = wsA;
  // شبابيك الجنب: ألواح إزاز منفصلة بينها عواميد
  const gy0 = belt + .08, gy1 = H - (isBus ? .25 : .2), gh = gy1 - gy0, z0 = -hl + nose + .15, z1 = hl - .25;
  const n = isBus ? 7 : style === 'van' ? 2 : 4, seg = (z1 - z0) / n;
  for (const sx of [-1, 1]) for (let k = 0; k < n; k++) { const g = mesh(rbox(.03, gh, seg - .1, .02), GLS, body, false); g.position.set(sx * (W / 2 + .005), gy0 + gh / 2, z0 + seg * (k + .5)) }
  const back = mesh(rbox(W * .8, gh * .9, .03, .02), GLS, body, false); back.position.set(0, gy0 + gh / 2, hl + .015);
  if (accent != null) for (const sx of [-1, 1]) { const a = mesh(rbox(.02, .16, L * .94, .01), new THREE.MeshStandardMaterial({ color: accent, roughness: .4 }), body, false); a.position.set(sx * (W / 2 + .01), belt - .18, 0) }
  // باب جرار وخطوط
  for (const sx of [-1, 1]) { for (const z of [-hl + nose + .1, -hl + nose + .95]) { const ln = mesh(once('dlv', () => new THREE.BoxGeometry(.006, belt - yb - .1, .008)), M2.plastic, body, false); ln.position.set(sx * (W / 2 + .002), (belt + yb) / 2, z) }
    const mr = mesh(rbox(.1, .16, .1, .03), M2.plastic, body); mr.position.set(sx * (W / 2 + .07), belt + .15, -hl + .35) }
  if ((style === 'micro' || style === 'van') && cargo) { const rack = mesh(rbox(W * .8, .06, L * .55, .02), M2.plastic, body); rack.position.set(0, H + .1, .2);
    const box = mesh(rbox(W * .55, .35, L * .3, .04), new THREE.MeshStandardMaterial({ color: pick([0x8a6a4a, 0x2a62a8, 0xd9d2c0]), roughness: .9 }), body); box.position.set(0, H + .3, .2) }
  return { belt, roof: H, cabW: W * .94, cf: hl - nose - .3, hoodY: belt, hoodZ0: -hl + .02, hoodZ1: -hl + .55, yb, front: false };
}

// ---- نص نقل ----
function pickup(body: THREE.Group, d: Spec, paint: THREE.Material, cargo: boolean): Info {
  const { L, W, H, r } = d, hl = L / 2, yb = r * .6, belt = r * 1.05 + H * .36, zf = -L * .34, zrw = -zf, ar = r + .08;
  const zw = -hl + L * .26, zc = -hl + L * .52;
  const lower: P2[] = [[-hl + .06, yb + .06], [-hl, yb + .18], [-hl, belt - .08], [-hl + .08, belt - .02], [zw, belt + .005],
    [hl, belt + .02], [hl, yb + .18], [hl - .06, yb + .06], ...archPts(zrw, r, ar, yb, false), ...archPts(zf, r, ar, yb, false)];
  mesh(sideExtrude(lower, W, .06), paint, body);
  const rise = H - belt, cw = W * .9;
  mesh(sideExtrude([[zw + .02, belt - .02], [zw + rise * .7, H - .02], [zc - .08, H - .02], [zc, belt - .02]], cw, .05), GLS, body, false);
  mesh(sideExtrude([[zw + rise * .7 - .03, H - .05], [zw + rise * .7 + .05, H + .03], [zc - .1, H + .03], [zc - .02, H - .05]], cw + .03, .03), paint, body);
  { const len = Math.hypot(rise * .7, rise), a = Math.atan2(rise * .7, rise); for (const sx of [-1, 1]) { const p = mesh(rbox(.07, len, .07, .02), paint, body); p.position.set(sx * (cw / 2 + .005), belt + rise / 2, zw + rise * .35); p.rotation.x = a;
    const c = mesh(rbox(.07, rise, .18, .02), paint, body); c.position.set(sx * (cw / 2 + .005), belt + rise / 2, zc - .1) } }
  // صندوق
  for (const sx of [-1, 1]) { const s = mesh(rbox(.06, .42, hl - zc - .05, .02), paint, body); s.position.set(sx * (W / 2 - .03), belt + .21, (zc + hl) / 2) }
  const tg = mesh(rbox(W, .42, .06, .02), paint, body); tg.position.set(0, belt + .21, hl - .03);
  if (cargo) { const c = mesh(rbox(W * .8, .55, (hl - zc) * .8, .05), new THREE.MeshStandardMaterial({ color: pick([0x6aa84f, 0x8a6a4a, 0xd9d2c0]), roughness: .9 }), body); c.position.set(0, belt + .3, (zc + hl) / 2) }
  return { belt, roof: H + .03, cabW: cw, cf: -zw, hoodY: belt, hoodZ0: -hl + .02, hoodZ1: zw - .01, yb, front: true };
}

// ---- قدام وورا: فوانيس، شبكة، اكصدامات، نمر ----
function ends(body: THREE.Group, d: Spec, info: Info) {
  const { L, W, r } = d, hl = L / 2, fy = info.belt - .2, yB = info.yb + .14;
  // اكصدامات كروم
  for (const s of [-1, 1]) { const b = mesh(rbox(W + .06, .12, .14, .05), d.style === 'bus' ? M2.plastic : M2.chrome, body); b.position.set(0, yB, s * (hl + .04)) }
  // الشبكة
  const gr = mesh(rbox(W * .48, .16, .04, .02), M2.plastic, body, false); gr.position.set(0, fy, -hl - .015);
  if (d.grille === 'chrome' || d.style !== 'sedan') for (let k = 0; k < 3; k++) { const b = mesh(rbox(W * .48, .014, .03, .006), M2.chrome, body, false); b.position.set(0, fy - .05 + k * .05, -hl - .03) }
  if (d.grille === 'mesh') { const f = mesh(rbox(W * .5, .18, .02, .02), M2.chrome, body, false); f.position.set(0, fy, -hl - .005) }
  // الفوانيس: لمبة بتنور (MAT.head) جوه برواز كروم
  for (const sx of [-1, 1]) {
    if (d.round) {
      const lamp = mesh(once('hl_r', () => new THREE.CylinderGeometry(.085, .085, .05, 24).rotateX(Math.PI / 2)), MAT.head(), body, false); lamp.position.set(sx * W * .34, fy, -hl - .02);
      const rim = mesh(once('hl_rr', () => new THREE.TorusGeometry(.09, .014, 8, 24)), M2.chrome, body, false); rim.position.set(sx * W * .34, fy, -hl - .045);
    } else {
      const lamp = mesh(rbox(.3, .13, .04, .02), MAT.head(), body, false); lamp.position.set(sx * W * .34, fy, -hl - .02);
      const rim = mesh(rbox(.33, .16, .02, .02), M2.chrome, body, false); rim.position.set(sx * W * .34, fy, -hl - .005);
    }
    const ind = mesh(rbox(.1, .05, .03, .01), MAT.amber(), body, false); ind.position.set(sx * W * .4, yB + .1, -hl - .03);
    const tl = mesh(rbox(d.style === 'sedan' ? .3 : .2, d.style === 'sedan' ? .12 : .22, .04, .02), MAT.tail(), body, false); tl.position.set(sx * W * .37, info.belt - .14, hl + .015);
  }
  // النمر
  for (const s of [-1, 1]) { const pl = mesh(once('plate', () => new THREE.PlaneGeometry(.34, .17)), plateMat(pick(PLATES)), body, false); pl.position.set(0, s > 0 ? info.yb + .32 : yB + .12, s * (hl + .12) * (s > 0 ? .985 : 1)); pl.rotation.y = s > 0 ? 0 : Math.PI }
  // تحت العربية + شكمان
  const un = mesh(new THREE.BoxGeometry(W - .25, .1, L - .5), M2.under, body, false); un.position.y = info.yb + .02;
  const ex = mesh(once('exh', () => new THREE.CylinderGeometry(.03, .03, .25, 10).rotateX(Math.PI / 2)), M2.chrome, body, false); ex.position.set(W * .3, info.yb + .02, hl + .08);
}

export function buildReal(type: string, color?: number | null, opt: Dict = {}): THREE.Group {
  const d = SPECS[type] || SPECS.fiat;
  const paintC = color ?? (type === 'taxi' ? 0x1a1a1c : type === 'taxiw' ? 0xf2f2ee : type === 'police' ? 0x1f2a44 : type === 'micro' ? 0xf0efe8
    : type === 'bus' ? pick([0x2a62a8, 0xc84a2a, 0xe0d8c0]) : type === 'ramses' ? 0xe8e2d0 : pick(TRAFFIC_PAINTS));
  const accent = type === 'ramses' ? 0x2a62a8 : type === 'micro' ? pick([0x2a62a8, 0xb8302a, 0x2f8f4e]) : type === 'bus' ? 0xf2f2ee : null;
  const own = opt.worn != null && opt.seed != null;
  const paint = paintOf(paintC, own);
  GLS = own ? MAT.glass() : M2.glass;
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const info = d.style === 'sedan' ? sedan(body, d, paint) : d.style === 'pickup' ? pickup(body, d, paint, !!opt.cargo) : van(body, d, paint, accent, !!opt.cargo);
  ends(body, d, info);
  // تاكسي: شريط ولمبة سقف
  if (type === 'taxi' || type === 'taxiw') {
    const sm = new THREE.MeshStandardMaterial({ color: type === 'taxi' ? 0xf2f2ee : 0x1a1a1a, roughness: .4 });
    for (const sx of [-1, 1]) { const st = mesh(rbox(.015, .1, d.L * .86, .01), sm, body, false); st.position.set(sx * (d.W / 2 + .012), info.belt - .17, 0) }
    const sg = mesh(rbox(.5, .16, .2, .04), new THREE.MeshStandardMaterial({ color: 0xf2d24a, emissive: 0x6a5a10, roughness: .4 }), body); sg.position.set(0, info.roof + .08, .15);
  }
  if (type === 'police') {
    const lb = new THREE.Group(); lb.position.set(0, info.roof + .06, .1); body.add(lb);
    const bl = new THREE.MeshStandardMaterial({ color: 0x2050ff, emissive: 0x1030ff, emissiveIntensity: 1.2 }), rd = new THREE.MeshStandardMaterial({ color: 0xff2020, emissive: 0xff1010, emissiveIntensity: 1.2 });
    mesh(rbox(1.1, .08, .25, .03), M2.plastic, lb); const a = mesh(rbox(.45, .1, .2, .04), bl, lb); a.position.set(-.3, .07, 0); const b = mesh(rbox(.45, .1, .2, .04), rd, lb); b.position.set(.3, .07, 0);
    for (const sx of [-1, 1]) { const st = mesh(rbox(.015, .12, d.L * .8, .01), new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: .4 }), body, false); st.position.set(sx * (d.W / 2 + .012), info.belt - .2, 0) }
    g.userData.lights = [bl, rd];
  }
  // العجل (كاوتش حقيقي بجنب مدوّر وجنط وطاسة)
  const wheels: THREE.Object3D[] = [], wb = (d.wb ?? .68) / 2, tw = d.style === 'bus' ? .3 : .19;
  for (const [z, sx, name] of [[-d.L * wb, 1, 'fr'], [-d.L * wb, -1, 'fl'], [d.L * wb, 1, 'rr'], [d.L * wb, -1, 'rl']] as [number, number, string][]) {
    const w = makeWheel(d.r, tw, sx, d.style === 'sedan' && type !== 'taxi' ? MAT.chrome() : null); w.position.set(sx * (d.W / 2 - .13), d.r, z); w.name = name; g.add(w); wheels.push(w);
  }
  // الكبوت: بيتفتح من عند الإزاز (rotation.x موجب = لفوق)
  const hz0 = info.hoodZ0, hz1 = info.hoodZ1, hLen = hz1 - hz0;
  const hw = info.front ? d.W - .1 : d.W * .7;
  const hoodGeo = new RoundedBoxGeometry(hw, .045, hLen, 3, .02).translate(0, .0, -hLen / 2);
  const pivot = new THREE.Group(); pivot.position.set(0, info.front ? info.belt + .035 : info.belt + .03, hz1);
  mesh(hoodGeo, paint, pivot); body.add(pivot);
  // الماتور تحت الكبوت
  const engine = new THREE.Group(); body.add(engine); engine.visible = false;
  { const ez = (hz0 + hz1) / 2, ey = info.belt + .17;
    const blk = mesh(rbox(d.W * .45, .3, Math.min(.6, hLen * .6), .04), M2.engine, engine); blk.position.set(0, ey, ez);
    const ac = mesh(once('acf', () => new THREE.CylinderGeometry(.16, .16, .08, 20)), M2.plastic, engine); ac.position.set(0, ey + .2, ez);
    const bat = mesh(rbox(.22, .2, .16, .02), M2.plastic, engine); bat.position.set(-d.W * .3, ey + .02, ez + .1);
    const cap = mesh(once('oilc', () => new THREE.CylinderGeometry(.05, .05, .05, 12)), M2.red, engine); cap.position.set(d.W * .2, ey + .17, ez - .1);
    const rad = mesh(rbox(d.W * .7, .3, .05, .01), M2.plastic, engine); rad.position.set(0, ey + .02, hz0 + .12) }
  const cw = info.cabW;
  Object.assign(g.userData, {
    body, wheels, hood: pivot, engine, L: d.L, W: d.W, H: info.roof + .02, r: d.r, hoodY: info.hoodY, hoodZ: hz0, paint,
    eye: new THREE.Vector3(-cw * .22, info.belt + .3, -(info.cf - .95)), roofY: info.roof, cabW: cw, belt: info.belt, real: 1,
  });
  return g;
}
