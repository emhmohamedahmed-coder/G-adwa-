// ================= العربيات المصرية متبنية بالكود =================
import * as THREE from 'three';
import { Builder } from './builder';
import type { BodyType } from '../data/cars';
import { R } from '../core/rng';

export type TrafficType = BodyType | 'micro' | 'bus' | 'tuk' | 'cart' | 'moto';

export const VEH_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.1 });
export const LIGHT_MAT = new THREE.MeshBasicMaterial({ vertexColors: true });
const GLASS = 0x22303a, TIRE = 0x1b1b1b, RIM = 0x9a9a9a, CHROME = 0xc8c8c8, BLACK = 0x161616, HEAD = 0xfff6d8, TAIL = 0xc0101a;

interface Dims { L: number; W: number; H: number; r: number }
export interface VehicleInfo extends Dims {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  hood: THREE.Object3D | null;
  /** للحمار/الحصان: أنيميشن */
  animate?: (t: number, v: number) => void;
}

type Style = 'sedan' | 'wagon' | 'van' | 'pickup' | 'bus' | 'micro';
const SPECS: Record<BodyType | 'micro' | 'bus', Dims & { style: Style }> = {
  fiat:    { L: 3.9, W: 1.6, H: 1.4, r: 0.3, style: 'sedan' },
  shahin:  { L: 4.2, W: 1.66, H: 1.42, r: 0.31, style: 'sedan' },
  lada:    { L: 4.1, W: 1.62, H: 1.44, r: 0.31, style: 'sedan' },
  peugeot: { L: 4.5, W: 1.7, H: 1.45, r: 0.33, style: 'sedan' },
  taxi:    { L: 4.1, W: 1.62, H: 1.44, r: 0.31, style: 'sedan' },
  lanos:   { L: 4.24, W: 1.68, H: 1.43, r: 0.31, style: 'sedan' },
  suzuki:  { L: 3.4, W: 1.45, H: 1.9, r: 0.28, style: 'van' },
  ramses:  { L: 4.6, W: 1.75, H: 2.05, r: 0.33, style: 'micro' },
  pickup:  { L: 4.9, W: 1.75, H: 1.75, r: 0.36, style: 'pickup' },
  micro:   { L: 5.0, W: 1.85, H: 2.2, r: 0.34, style: 'micro' },
  bus:     { L: 10.5, W: 2.5, H: 3.1, r: 0.5, style: 'bus' },
};

function bodyShell(b: Builder, d: Dims, style: Style, paint: number, accent: number | null) {
  const { L, W, H, r } = d;
  const y0 = r * 1.05;
  const glass = new THREE.Color(GLASS);
  if (style === 'sedan') {
    const bh = H * 0.42;
    b.add('box', [W, bh, L], [0, y0 + bh / 2, 0], paint);
    const cl = L * 0.48, ch = H - bh - y0 + 0.05;
    b.add('box', [W * 0.86, ch, cl], [0, y0 + bh + ch / 2, L * 0.03], glass);
    b.add('box', [W * 0.88, 0.07, cl * 0.92], [0, y0 + bh + ch, L * 0.03], paint);       // السقف
    b.add('box', [0.08, ch * 0.9, 0.08], [W * 0.43, y0 + bh + ch / 2, L * 0.03 - cl / 2 + 0.05], paint); // الكوليه
    b.add('box', [0.08, ch * 0.9, 0.08], [-W * 0.43, y0 + bh + ch / 2, L * 0.03 - cl / 2 + 0.05], paint);
    b.add('box', [W * 0.875, ch * 0.75, 0.08], [0, y0 + bh + ch * 0.45, L * 0.03], paint);   // العمود النص
    if (accent != null) b.add('box', [W + 0.02, 0.12, L * 0.9], [0, y0 + bh * 0.55, 0], accent);
  } else if (style === 'van' || style === 'micro' || style === 'bus') {
    const bh = (H - y0) * 0.55;
    b.add('box', [W, bh, L], [0, y0 + bh / 2, 0], paint);
    const gh = (H - y0) * 0.32;
    b.add('box', [W * 0.97, gh, L * (style === 'bus' ? 0.98 : 0.9)], [0, y0 + bh + gh / 2, style === 'bus' ? 0 : L * 0.04], glass);
    const rh = H - y0 - bh - gh;
    b.add('box', [W, rh, L * (style === 'bus' ? 1 : 0.92)], [0, y0 + bh + gh + rh / 2, style === 'bus' ? 0 : L * 0.04], paint);
    for (let i = -2; i <= 2; i++) b.add('box', [W * 0.99, gh, 0.08], [0, y0 + bh + gh / 2, (i * L) / 6], paint);
    if (accent != null) b.add('box', [W + 0.02, 0.18, L * 0.96], [0, y0 + bh * 0.6, 0], accent);
    if (style === 'micro' && R.chance(0.5)) b.add('box', [W * 0.8, 0.1, L * 0.6], [0, H + 0.08, 0.2], 0x3a3a3a); // شبكة شنط
  } else if (style === 'pickup') {
    const bh = H * 0.36;
    b.add('box', [W, bh, L], [0, y0 + bh / 2, 0], paint);
    const cl = L * 0.34, ch = H - y0 - bh;
    b.add('box', [W * 0.96, ch * 0.6, cl], [0, y0 + bh + ch * 0.3, -L * 0.22], glass);
    b.add('box', [W * 0.97, ch * 0.4, cl], [0, y0 + bh + ch * 0.8, -L * 0.22], paint);
    const bedL = L * 0.55;
    for (const sx of [-1, 1]) b.add('box', [0.06, 0.45, bedL], [sx * (W / 2 - 0.03), y0 + bh + 0.22, L * 0.2], paint);
    b.add('box', [W, 0.45, 0.06], [0, y0 + bh + 0.22, L / 2 - 0.03], paint);
  }
}

function lights(b: Builder, d: Dims, round: boolean) {
  const { L, W, r } = d, y = r * 1.05 + 0.32;
  for (const sx of [-1, 1]) {
    if (round) b.add('cyl', [0.13, 0.04, 0.13], [sx * W * 0.34, y, -L / 2 - 0.01], HEAD, [Math.PI / 2, 0, 0], 'light');
    else b.add('box', [0.32, 0.14, 0.04], [sx * W * 0.33, y, -L / 2 - 0.01], HEAD, [0, 0, 0], 'light');
    b.add('box', [0.22, 0.14, 0.04], [sx * W * 0.38, y, L / 2 + 0.01], TAIL, [0, 0, 0], 'light');
  }
  b.add('box', [W * 0.5, 0.16, 0.04], [0, y, -L / 2 - 0.015], 0x2a2a2a);  // الشبكة
  b.add('box', [W * 1.02, 0.1, 0.12], [0, r * 1.05 + 0.08, -L / 2], CHROME); // الاكصدام
  b.add('box', [W * 1.02, 0.1, 0.12], [0, r * 1.05 + 0.08, L / 2], CHROME);
  b.add('box', [0.34, 0.11, 0.02], [0, r * 1.05 + 0.24, L / 2 + 0.03], 0xf2f2f2); // النمرة
}

function wheelMesh(r: number, w = 0.2): THREE.Group {
  const b = new Builder();
  b.add('cyl', [r, w, r], [0, 0, 0], TIRE, [0, 0, Math.PI / 2]);
  b.add('cyl', [r * 0.55, w + 0.02, r * 0.55], [0, 0, 0], RIM, [0, 0, Math.PI / 2]);
  b.add('box', [w + 0.03, r * 0.9, 0.06], [0, 0, 0], 0x555555);
  const g = new THREE.Group();
  g.add(b.build('main', VEH_MAT)!);
  return g;
}
function wheelsInto(b: Builder, d: Dims, wheelbase = 0.68, count = 4) {
  const { L, W, r } = d;
  const zs = count === 3 ? [-L * wheelbase / 2] : [-L * wheelbase / 2, L * wheelbase / 2];
  for (const z of zs) for (const sx of [-1, 1]) {
    b.add('cyl', [r, 0.2, r], [sx * (W / 2 - 0.08), r, z], TIRE, [0, 0, Math.PI / 2]);
    b.add('cyl', [r * 0.55, 0.22, r * 0.55], [sx * (W / 2 - 0.08), r, z], RIM, [0, 0, Math.PI / 2]);
  }
}

/** عربية اللاعب: الجسم + عجل بيلف + كبوت بيتفتح */
export function buildPlayerCar(body: BodyType, paint: number): VehicleInfo {
  const spec = SPECS[body];
  const d: Dims = { L: spec.L, W: spec.W, H: spec.H, r: spec.r };
  const b = new Builder();
  const accent = body === 'taxi' ? 0xf2f2ee : body === 'ramses' ? 0x2a62a8 : null;
  bodyShell(b, d, spec.style, paint, accent);
  lights(b, d, body === 'fiat' || body === 'lada' || body === 'ramses');
  if (body === 'taxi') b.add('box', [0.5, 0.18, 0.22], [0, spec.H + 0.1, 0.2], 0xf2d24a);
  // تحت العربية
  b.add('box', [d.W * 0.9, 0.12, d.L * 0.9], [0, d.r * 0.9, 0], BLACK);
  const group = new THREE.Group();
  group.add(b.build('main', VEH_MAT)!);
  group.add(b.build('light', LIGHT_MAT, { cast: false, receive: false })!);

  const wheels: THREE.Object3D[] = [];
  const zs = [-d.L * 0.34, d.L * 0.34];
  for (const z of zs) for (const sx of [-1, 1]) {
    const w = wheelMesh(d.r);
    w.position.set(sx * (d.W / 2 - 0.08), d.r, z);
    group.add(w);
    wheels.push(w);
  }
  // الكبوت (للعربيات اللي ماتورها قدام)
  let hood: THREE.Object3D | null = null;
  if (spec.style === 'sedan' || spec.style === 'pickup') {
    const hb = new Builder();
    const hl = d.L * 0.28;
    hb.add('box', [d.W * 0.96, 0.05, hl], [0, 0, hl / 2], paint);
    const pivot = new THREE.Group();
    pivot.position.set(0, d.r * 1.05 + d.H * 0.42 + 0.03, -d.L / 2 + 0.02);
    const hm = hb.build('main', VEH_MAT)!;
    pivot.add(hm);
    // الماتور تحت الكبوت
    const eb = new Builder();
    eb.add('box', [d.W * 0.5, 0.35, hl * 0.6], [0, -0.2, hl * 0.5], 0x4a4a4a);
    eb.add('cyl', [0.12, 0.2, 0.12], [d.W * 0.25, -0.05, hl * 0.3], 0xb02020);
    pivot.add(eb.build('main', VEH_MAT)!);
    group.add(pivot);
    hood = pivot;
  }
  group.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; } });
  return { group, wheels, hood, ...d };
}

// ------------- المرور -------------
const TRAFFIC_PAINTS = [0xe6dcc2, 0xece9e0, 0x1f1f22, 0xb8302a, 0x2f4a3a, 0x3a4a6b, 0x9a9a94, 0x8fb0c4, 0xd9b44a, 0x6b6b6b];

export function pickTrafficType(): TrafficType {
  const table: [TrafficType, number][] = [['micro', 0.18], ['lanos', 0.3], ['taxi', 0.08], ['tuk', 0.13], ['pickup', 0.06], ['suzuki', 0.04], ['bus', 0.05], ['cart', 0.07], ['moto', 0.09]];
  let r = Math.random();
  for (const [t, w] of table) if ((r -= w) < 0) return t;
  return 'lanos';
}

export function buildTraffic(type: TrafficType): VehicleInfo {
  const b = new Builder();
  const group = new THREE.Group();
  let d: Dims;
  let animate: VehicleInfo['animate'];
  if (type === 'tuk') {
    d = { L: 2.7, W: 1.3, H: 1.75, r: 0.22 };
    const col = R.pick([0xb8302a, 0x1f1f22, 0x2a62a8, 0x2f8f4e]);
    b.add('box', [1.2, 0.5, 2.5], [0, 0.5, 0.1], col);
    b.add('box', [1.25, 0.08, 2.3], [0, 1.72, 0.15], col);
    for (const [x, z] of [[-0.58, -0.6], [0.58, -0.6], [-0.58, 1.2], [0.58, 1.2]] as const) b.add('box', [0.05, 1.0, 0.05], [x, 1.22, z], 0x222222);
    b.add('box', [1.1, 0.7, 0.04], [0, 1.25, -0.8], GLASS);
    b.add('cyl', [0.22, 0.14, 0.22], [0, 0.22, -1.1], TIRE, [0, 0, Math.PI / 2]);
    for (const sx of [-1, 1]) b.add('cyl', [0.22, 0.14, 0.22], [sx * 0.58, 0.22, 0.9], TIRE, [0, 0, Math.PI / 2]);
    b.add('cyl', [0.09, 0.04, 0.09], [0, 0.85, -1.32], HEAD, [Math.PI / 2, 0, 0], 'light');
    for (const sx of [-1, 1]) b.add('box', [0.12, 0.08, 0.03], [sx * 0.5, 0.6, 1.36], TAIL, [0, 0, 0], 'light');
  } else if (type === 'moto') {
    d = { L: 1.9, W: 0.7, H: 1.6, r: 0.3 };
    b.add('cyl', [0.3, 0.1, 0.3], [0, 0.3, -0.7], TIRE, [0, 0, Math.PI / 2]);
    b.add('cyl', [0.3, 0.1, 0.3], [0, 0.3, 0.7], TIRE, [0, 0, Math.PI / 2]);
    b.add('box', [0.3, 0.35, 1.2], [0, 0.62, 0], R.pick([0x1f1f22, 0xb8302a, 0x2a62a8]));
    b.add('box', [0.62, 0.05, 0.05], [0, 1.05, -0.6], CHROME);
    rider(b, 0, 0.75, 0.05);
    b.add('cyl', [0.08, 0.04, 0.08], [0, 0.9, -0.85], HEAD, [Math.PI / 2, 0, 0], 'light');
    b.add('box', [0.1, 0.06, 0.03], [0, 0.7, 0.75], TAIL, [0, 0, 0], 'light');
  } else if (type === 'cart') {
    d = { L: 5, W: 1.5, H: 1.7, r: 0.45 };
    const animal = R.chance(0.5) ? 0x8a7a6a : 0x6b4a2e;
    // العربية الخشب
    b.add('box', [1.5, 0.12, 2.4], [0, 0.75, 1.1], 0x8a5a32);
    for (const sx of [-1, 1]) b.add('box', [0.06, 0.3, 2.4], [sx * 0.72, 0.95, 1.1], 0x7a4a28);
    for (const sx of [-1, 1]) b.add('cyl', [0.55, 0.08, 0.55], [sx * 0.8, 0.55, 1.2], 0x5a3a1a, [0, 0, Math.PI / 2]);
    for (const sx of [-1, 1]) b.add('box', [0.06, 0.06, 1.8], [sx * 0.35, 0.85, -0.7], 0x7a4a28);
    if (R.chance(0.6)) b.add('box', [1.2, 0.5, 1.6], [0, 1.05, 1.1], R.pick([0x6aa84f, 0xe69138, 0xf1c232])); // خضار
    rider(b, 0, 0.85, 0.4);
    // الحمار/الحصان
    const ag = new Builder();
    ag.add('box', [0.45, 0.55, 1.15], [0, 1.05, 0], animal);
    ag.add('box', [0.28, 0.3, 0.55], [0, 1.45, -0.7], animal, [0.7, 0, 0]);
    ag.add('box', [0.22, 0.24, 0.4], [0, 1.6, -1.0], animal);
    for (const sx of [-1, 1]) ag.add('box', [0.06, 0.22, 0.06], [sx * 0.08, 1.85, -0.9], animal);
    const body = new THREE.Group();
    body.add(ag.build('main', VEH_MAT)!);
    body.position.z = -1.9;
    const legs: THREE.Object3D[] = [];
    for (const [x, z] of [[-0.15, -0.45], [0.15, -0.45], [-0.15, 0.45], [0.15, 0.45]] as const) {
      const lb = new Builder();
      lb.add('box', [0.1, 0.8, 0.1], [0, -0.4, 0], animal);
      const leg = new THREE.Group();
      leg.add(lb.build('main', VEH_MAT)!);
      leg.position.set(x, 0.8, z);
      body.add(leg);
      legs.push(leg);
    }
    group.add(body);
    animate = (t, v) => { const a = Math.min(v, 3) * 0.25; legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 7 + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.6 : 0)) * a; }); body.position.y = Math.abs(Math.sin(t * 7)) * 0.03 * Math.min(v, 1); };
  } else {
    const isSedan = !(type in { micro: 1, bus: 1, pickup: 1, suzuki: 1, ramses: 1 });
    const bt = type as BodyType | 'micro' | 'bus';
    const spec = SPECS[bt];
    d = { L: spec.L, W: spec.W, H: spec.H, r: spec.r };
    const paint = type === 'taxi' ? 0x1a1a1c : type === 'micro' ? 0xf0efe8 : type === 'bus' ? R.pick([0x2a62a8, 0xc84a2a, 0xe0d8c0]) : R.pick(TRAFFIC_PAINTS);
    const accent = type === 'taxi' ? 0xf2f2ee : type === 'micro' ? R.pick([0x2a62a8, 0xb8302a, 0x2f8f4e]) : type === 'bus' ? 0xf2f2ee : null;
    bodyShell(b, d, spec.style, paint, accent);
    lights(b, d, isSedan && R.chance(0.4));
    wheelsInto(b, d, spec.style === 'bus' ? 0.62 : 0.68);
    if (type === 'pickup' && R.chance(0.6)) b.add('box', [1.5, 0.6, 2.2], [0, 1.4, 1.0], R.pick([0x6aa84f, 0x8a6a4a, 0xd9d2c0]));
  }
  group.add(b.build('main', VEH_MAT)!);
  const lm = b.build('light', LIGHT_MAT, { cast: false, receive: false });
  if (lm) group.add(lm);
  group.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  return { group, wheels: [], hood: null, animate, ...d };
}

/** راكب بسيط (سواق موتوسيكل/عربية كارو) */
function rider(b: Builder, x: number, y: number, z: number) {
  const shirt = R.pick([0x2a62a8, 0xb8302a, 0xe0d8c0, 0x3a5a3a, 0x7a5a3a]);
  b.add('box', [0.42, 0.55, 0.26], [x, y + 0.45, z], shirt);
  b.add('sph', [0.13, 0.15, 0.13], [x, y + 0.86, z], 0xb07850);
  b.add('box', [0.16, 0.4, 0.4], [x - 0.12, y + 0.05, z - 0.1], 0x2a2a35);
  b.add('box', [0.16, 0.4, 0.4], [x + 0.12, y + 0.05, z - 0.1], 0x2a2a35);
}
