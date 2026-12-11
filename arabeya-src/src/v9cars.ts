// ================= شكل عربيات V9 (قطع بسيطة نضيفة وألوان صريحة) =================
// نفس الشكل اللي اتعمل في V9، بس بيطلع نفس البيانات اللي باقي اللعبة (V8) محتاجاها:
// body / wheels (fr fl rr rl) / hood بيتفتح / engine / eye للكابينة / lights للبوليس
import * as THREE from 'three';
import type { Dict } from './types';
import { Builder } from './builder';
import { MAT } from './cars';

const pick = <T>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
const GLASS = 0x22303a, TIRE = 0x1b1b1b, RIM = 0x9a9a9a, CHROME = 0xc8c8c8, BLACK = 0x161616;

const TRIM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1 });
const GLASS_MAT = new THREE.MeshStandardMaterial({ color: 0x1c2832, roughness: 0.15, metalness: 0.35 });
const paintCache = new Map<number, THREE.MeshStandardMaterial>();
/** الطلا: لون صريح زي V9، ولكل عربية لاعب خامة لوحدها عشان التراب والغسيل */
function paintOf(color: number, own: boolean) {
  if (own) return new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.12 });
  let m = paintCache.get(color);
  if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.1 }); paintCache.set(color, m); }
  return m;
}

type Style = 'sedan' | 'van' | 'pickup' | 'bus' | 'micro';
interface Spec { L: number; W: number; H: number; r: number; style: Style; round?: boolean; wb?: number }
const SPECS: Record<string, Spec> = {
  fiat:    { L: 3.9, W: 1.6, H: 1.4, r: 0.3, style: 'sedan', round: true },
  shahin:  { L: 4.2, W: 1.66, H: 1.42, r: 0.31, style: 'sedan' },
  lada:    { L: 4.1, W: 1.62, H: 1.44, r: 0.31, style: 'sedan', round: true },
  peugeot: { L: 4.5, W: 1.7, H: 1.45, r: 0.33, style: 'sedan' },
  taxi:    { L: 3.9, W: 1.6, H: 1.4, r: 0.3, style: 'sedan', round: true },
  taxiw:   { L: 4.2, W: 1.66, H: 1.42, r: 0.31, style: 'sedan' },
  lanos:   { L: 4.24, W: 1.68, H: 1.43, r: 0.31, style: 'sedan' },
  police:  { L: 4.24, W: 1.68, H: 1.43, r: 0.31, style: 'sedan' },
  suzuki:  { L: 3.4, W: 1.45, H: 1.9, r: 0.28, style: 'van' },
  ramses:  { L: 4.6, W: 1.75, H: 2.05, r: 0.33, style: 'micro', round: true },
  pickup:  { L: 4.9, W: 1.75, H: 1.75, r: 0.36, style: 'pickup' },
  micro:   { L: 5.0, W: 1.85, H: 2.2, r: 0.34, style: 'micro' },
  bus:     { L: 10.5, W: 2.5, H: 3.1, r: 0.5, style: 'bus', wb: 0.62 },
};
export const V9_TYPES = Object.keys(SPECS);
const TRAFFIC_PAINTS = [0xe6dcc2, 0xece9e0, 0x1f1f22, 0xb8302a, 0x2f4a3a, 0x3a4a6b, 0x9a9a94, 0x8fb0c4, 0xd9b44a, 0x6b6b6b];

/** طبقات: paint (لون العربية) / trim (ألوان ثابتة) / glass / head / tail */
function shell(b: Builder, d: Spec, accent: number | null, cargo: boolean) {
  const { L, W, H, r, style } = d, y0 = r * 1.05;
  const info: Dict = {};
  if (style === 'sedan') {
    const bh = H * 0.42, cl = L * 0.48, ch = H - bh - y0 + 0.05, cz = L * 0.03;
    b.add('box', [W, bh, L], [0, y0 + bh / 2, 0], 0xffffff, [0, 0, 0], 'paint');
    b.add('box', [W * 0.86, ch, cl], [0, y0 + bh + ch / 2, cz], GLASS, [0, 0, 0], 'glass');
    b.add('box', [W * 0.88, 0.07, cl * 0.92], [0, y0 + bh + ch, cz], 0xffffff, [0, 0, 0], 'paint');
    for (const sx of [-1, 1]) {
      b.add('box', [0.08, ch * 0.9, 0.08], [sx * W * 0.43, y0 + bh + ch / 2, cz - cl / 2 + 0.05], 0xffffff, [0, 0, 0], 'paint'); // الكوليه
      b.add('box', [0.08, ch * 0.9, 0.08], [sx * W * 0.43, y0 + bh + ch / 2, cz + cl / 2 - 0.05], 0xffffff, [0, 0, 0], 'paint');
      b.add('box', [0.08, ch * 0.75, 0.08], [sx * W * 0.435, y0 + bh + ch * 0.45, cz], 0xffffff, [0, 0, 0], 'paint'); // العمود النص
      b.add('box', [0.06, 0.07, 0.12], [sx * (W / 2 + 0.05), y0 + bh + 0.08, cz - cl / 2 + 0.1], BLACK, [0, 0, 0], 'trim'); // المراية
      b.add('box', [0.012, bh * 0.75, 0.012], [sx * (W / 2 + 0.002), y0 + bh * 0.5, cz], BLACK, [0, 0, 0], 'trim'); // خط الباب
    }
    if (accent != null) b.add('box', [W + 0.02, 0.12, L * 0.9], [0, y0 + bh * 0.55, 0], accent, [0, 0, 0], 'trim');
    Object.assign(info, { belt: y0 + bh, roof: y0 + bh + ch + 0.035, cabW: W * 0.86, cf: cl / 2 - cz, hoodY: y0 + bh, front: true });
  } else if (style === 'van' || style === 'micro' || style === 'bus') {
    const bh = (H - y0) * 0.55, gh = (H - y0) * 0.32, rh = H - y0 - bh - gh, isBus = style === 'bus';
    b.add('box', [W, bh, L], [0, y0 + bh / 2, 0], 0xffffff, [0, 0, 0], 'paint');
    b.add('box', [W * 0.97, gh, L * (isBus ? 0.98 : 0.9)], [0, y0 + bh + gh / 2, isBus ? 0 : L * 0.04], GLASS, [0, 0, 0], 'glass');
    b.add('box', [W, rh, L * (isBus ? 1 : 0.92)], [0, y0 + bh + gh + rh / 2, isBus ? 0 : L * 0.04], 0xffffff, [0, 0, 0], 'paint');
    for (let i = -2; i <= 2; i++) b.add('box', [W * 0.99, gh, 0.08], [0, y0 + bh + gh / 2, (i * L) / 6], 0xffffff, [0, 0, 0], 'paint');
    if (accent != null) b.add('box', [W + 0.02, 0.18, L * 0.96], [0, y0 + bh * 0.6, 0], accent, [0, 0, 0], 'trim');
    if (style === 'micro' && cargo) { b.add('box', [W * 0.8, 0.1, L * 0.6], [0, H + 0.08, 0.2], 0x3a3a3a, [0, 0, 0], 'trim'); b.add('box', [W * 0.6, 0.35, L * 0.35], [0, H + 0.3, 0.2], pick([0x8a6a4a, 0x2a62a8, 0xd9d2c0]), [0, 0, 0], 'trim') }
    const fz = isBus ? L / 2 : L * 0.04 + L * 0.45;
    Object.assign(info, { belt: y0 + bh, roof: H, cabW: W * 0.97, cf: fz - 0.25, hoodY: y0 + bh, front: false });
  } else {
    const bh = H * 0.36, cl = L * 0.34, ch = H - y0 - bh;
    b.add('box', [W, bh, L], [0, y0 + bh / 2, 0], 0xffffff, [0, 0, 0], 'paint');
    b.add('box', [W * 0.96, ch * 0.6, cl], [0, y0 + bh + ch * 0.3, -L * 0.22], GLASS, [0, 0, 0], 'glass');
    b.add('box', [W * 0.97, ch * 0.4, cl], [0, y0 + bh + ch * 0.8, -L * 0.22], 0xffffff, [0, 0, 0], 'paint');
    const bedL = L * 0.55;
    for (const sx of [-1, 1]) b.add('box', [0.06, 0.45, bedL], [sx * (W / 2 - 0.03), y0 + bh + 0.22, L * 0.2], 0xffffff, [0, 0, 0], 'paint');
    b.add('box', [W, 0.45, 0.06], [0, y0 + bh + 0.22, L / 2 - 0.03], 0xffffff, [0, 0, 0], 'paint');
    if (cargo) b.add('box', [1.5, 0.6, 2.2], [0, y0 + bh + 0.35, 1.0], pick([0x6aa84f, 0x8a6a4a, 0xd9d2c0]), [0, 0, 0], 'trim');
    Object.assign(info, { belt: y0 + bh, roof: H, cabW: W * 0.96, cf: L * 0.22 + cl / 2, hoodY: y0 + bh, front: true });
  }
  return info;
}

function lights(b: Builder, d: Spec) {
  const { L, W, r } = d, y = r * 1.05 + 0.32;
  for (const sx of [-1, 1]) {
    if (d.round) b.add('cyl', [0.13, 0.04, 0.13], [sx * W * 0.34, y, -L / 2 - 0.01], 0xffffff, [Math.PI / 2, 0, 0], 'head');
    else b.add('box', [0.32, 0.14, 0.04], [sx * W * 0.33, y, -L / 2 - 0.01], 0xffffff, [0, 0, 0], 'head');
    b.add('box', [0.22, 0.14, 0.04], [sx * W * 0.38, y, L / 2 + 0.01], 0xffffff, [0, 0, 0], 'tail');
  }
  b.add('box', [W * 0.5, 0.16, 0.04], [0, y, -L / 2 - 0.015], 0x2a2a2a, [0, 0, 0], 'trim');   // الشبكة
  b.add('box', [W * 1.02, 0.1, 0.12], [0, r * 1.05 + 0.08, -L / 2], CHROME, [0, 0, 0], 'trim'); // الاكصدام
  b.add('box', [W * 1.02, 0.1, 0.12], [0, r * 1.05 + 0.08, L / 2], CHROME, [0, 0, 0], 'trim');
  b.add('box', [0.34, 0.11, 0.02], [0, r * 1.05 + 0.24, L / 2 + 0.03], 0xf2f2f2, [0, 0, 0], 'trim'); // النمرة
  b.add('box', [0.34, 0.11, 0.02], [0, r * 1.05 + 0.12, -L / 2 - 0.07], 0xf2f2f2, [0, 0, 0], 'trim');
  b.add('box', [W * 0.9, 0.12, L * 0.9], [0, r * 0.9, 0], BLACK, [0, 0, 0], 'trim'); // تحت العربية
}

function wheelMesh(r: number, w = 0.2): THREE.Group {
  const b = new Builder();
  b.add('cyl', [r, w, r], [0, 0, 0], TIRE, [0, 0, Math.PI / 2]);
  b.add('cyl', [r * 0.55, w + 0.02, r * 0.55], [0, 0, 0], RIM, [0, 0, Math.PI / 2]);
  b.add('box', [w + 0.03, r * 0.9, 0.06], [0, 0, 0], 0x555555);
  const g = new THREE.Group(); g.add(b.build('main', TRIM)!); return g;
}

export function buildV9(type: string, color?: number | null, opt: Dict = {}): THREE.Group {
  const d = SPECS[type] || SPECS.fiat;
  const paintC = color ?? (type === 'taxi' ? 0x1a1a1c : type === 'taxiw' ? 0xf2f2ee : type === 'police' ? 0x1f2a44 : type === 'micro' ? 0xf0efe8
    : type === 'bus' ? pick([0x2a62a8, 0xc84a2a, 0xe0d8c0]) : type === 'ramses' ? 0xe8e2d0 : pick(TRAFFIC_PAINTS));
  const accent = type === 'taxi' ? 0xf2f2ee : type === 'taxiw' ? 0x1a1a1a : type === 'police' ? 0xf2f2ee : type === 'ramses' ? 0x2a62a8
    : type === 'micro' ? pick([0x2a62a8, 0xb8302a, 0x2f8f4e]) : type === 'bus' ? 0xf2f2ee : null;
  const b = new Builder();
  const info = shell(b, d, accent, !!opt.cargo);
  lights(b, d);
  if (type === 'taxi' || type === 'taxiw') b.add('box', [0.5, 0.18, 0.22], [0, info.roof + 0.1, 0.2], 0xf2d24a, [0, 0, 0], 'trim');
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const own = opt.worn != null && opt.seed != null; // عربية اللاعب
  const paint = paintOf(paintC, own);
  const add = (layer: string, m: THREE.Material, cast = true) => { const x = b.build(layer, m, { cast, receive: cast }); if (x) body.add(x); return x };
  add('paint', paint); add('trim', TRIM); if (own) add('glass', MAT.glass(), false); else add('glass', GLASS_MAT); add('head', MAT.head(), false); add('tail', MAT.tail(), false);
  // عربية البوليس: سارينة
  if (type === 'police') {
    const lb = new THREE.Group(); lb.position.set(0, info.roof + 0.06, 0.1); body.add(lb);
    const bl = new THREE.MeshStandardMaterial({ color: 0x2050ff, emissive: 0x1030ff, emissiveIntensity: 1.2 }), rd = new THREE.MeshStandardMaterial({ color: 0xff2020, emissive: 0xff1010, emissiveIntensity: 1.2 });
    const box = new THREE.BoxGeometry(0.45, 0.1, 0.2);
    const m1 = new THREE.Mesh(box, bl); m1.position.set(-0.3, 0.05, 0); lb.add(m1);
    const m2 = new THREE.Mesh(box, rd); m2.position.set(0.3, 0.05, 0); lb.add(m2);
    g.userData.lights = [bl, rd];
  }
  // العجل
  const wheels: THREE.Object3D[] = [], wb = (d.wb ?? 0.68) / 2;
  for (const [z, sx, name] of [[-d.L * wb, 1, 'fr'], [-d.L * wb, -1, 'fl'], [d.L * wb, 1, 'rr'], [d.L * wb, -1, 'rl']] as [number, number, string][]) {
    const w = wheelMesh(d.r); w.position.set(sx * (d.W / 2 - 0.08), d.r, z); w.name = name; g.add(w); wheels.push(w);
  }
  // الكبوت: مفصّلته عند الإزاز القدامي وبيتفتح لفوق (rotation.x)
  let hood: THREE.Object3D | null = null, engine: THREE.Object3D | null = null;
  const hoodLen = d.L / 2 - info.cf;
  if (info.front && hoodLen > 0.3) {
    const hb = new Builder();
    hb.add('box', [d.W * 0.96, 0.05, hoodLen], [0, 0.025, -hoodLen / 2], 0xffffff, [0, 0, 0], 'paint');
    const pivot = new THREE.Group(); pivot.position.set(0, info.belt + 0.005, -info.cf);
    pivot.add(hb.build('paint', paint)!); body.add(pivot); hood = pivot;
  } else {
    // الميكروباص والسوزوكي: الماتور تحت الكرسي، بنفتح غطا صغير قدام
    const hb = new Builder(), hl = 0.5;
    hb.add('box', [d.W * 0.7, 0.04, hl], [0, 0.02, -hl / 2], 0xffffff, [0, 0, 0], 'paint');
    const pivot = new THREE.Group(); pivot.position.set(0, info.belt + 0.01, -d.L / 2 + hl); pivot.add(hb.build('paint', paint)!); body.add(pivot); hood = pivot;
  }
  {
    const eb = new Builder(), hz = info.front ? -info.cf - hoodLen / 2 : -d.L / 2 + 0.3, ey = info.belt - 0.22;
    eb.add('box', [d.W * 0.5, 0.35, 0.6], [0, ey, hz], 0x4a4a4a);
    eb.add('cyl', [0.12, 0.2, 0.12], [d.W * 0.25, ey + 0.15, hz - 0.15], 0xb02020);
    eb.add('box', [0.25, 0.2, 0.2], [-d.W * 0.28, ey + 0.08, hz + 0.1], 0x1c1c1c);
    const em = eb.build('main', TRIM)!; engine = new THREE.Group(); engine.add(em); engine.visible = false; body.add(engine);
  }
  const cw = info.cabW;
  Object.assign(g.userData, {
    body, wheels, hood, engine, L: d.L, W: d.W, H: d.H + 0.05, r: d.r, hoodY: info.hoodY, hoodZ: -d.L / 2, paint,
    eye: new THREE.Vector3(-cw * 0.22, info.belt + 0.3, -(info.cf - 0.95)), roofY: info.roof, cabW: cw, belt: info.belt, v9: 1,
  });
  return g;
}
