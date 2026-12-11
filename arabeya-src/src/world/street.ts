// ================= الشارع اللي مالوش آخر: بيتبني قطعة قطعة قدامك وبيتشال من وراك =================
import * as THREE from 'three';
import { Builder, disposeTree } from '../render/builder';
import { materials, signTexture, type Materials } from '../render/materials';
import { Rng, hash2 } from '../core/rng';
import { DECO_SHOPS, SHOPS, type ShopKind } from '../data/shops';

export const SEG = 40;
export const ROAD_HALF = 7;
export const WALK_OUT = 10.2;
export const WALK_Y = 0.2;
const BACK = 2;

export interface ShopInfo { kind: Exclude<ShopKind, 'deco'>; name: string; bg: string; fg: string; seg: number; s: number }

const PLASTER = [0xe9dcc0, 0xd9c39a, 0xe6cfa8, 0xcfb894, 0xe8d8c8, 0xc9d3d0, 0xe0c0a8, 0xd8b890, 0xf0e6d2, 0xbfa888];
const KIND_ORDER: Exclude<ShopKind, 'deco'>[] = ['fuel', 'mech', 'elec', 'tire', 'smith', 'drink', 'food'];

/** أي محل في القطعة دي (على اليمين) — دالة ثابتة: نفس القطعة دايمًا نفس المحل */
export function shopAt(seg: number): ShopInfo | null {
  if (seg < 2) return seg === 1 ? { kind: 'drink', ...style('drink', 0), seg, s: seg * SEG + SEG / 2 } : null;
  const rng = new Rng(hash2(seg, 4242));
  for (const kind of KIND_ORDER) {
    if (rng.chance(SEG / SHOPS[kind].gap)) return { kind, ...style(kind, rng.int(0, 9)), seg, s: seg * SEG + SEG / 2 };
  }
  return null;
}
function style(kind: Exclude<ShopKind, 'deco'>, n: number) {
  const st = SHOPS[kind];
  return { name: st.names[n % st.names.length]!, bg: st.bg, fg: st.fg };
}

/** أقرب محل من نوع معين قدامك */
export function findNextShop(kinds: readonly ShopKind[], fromS: number, maxMeters = 6000): ShopInfo | null {
  const start = Math.floor(fromS / SEG);
  for (let i = start; i < start + maxMeters / SEG; i++) {
    const sh = shopAt(i);
    if (sh && kinds.includes(sh.kind) && sh.s > fromS - 8) return sh;
  }
  return null;
}

interface Segment { i: number; group: THREE.Group }

export class Street {
  readonly root = new THREE.Group();
  private segs = new Map<number, Segment>();
  private M: Materials;
  origin = 0;
  private roadGeo = new THREE.PlaneGeometry(ROAD_HALF * 2, SEG).rotateX(-Math.PI / 2);
  private dashGeo = new THREE.PlaneGeometry(0.14, SEG).rotateX(-Math.PI / 2);
  private ground: THREE.Mesh;
  ahead: number;

  constructor(scene: THREE.Scene, highQuality: boolean, ahead: number) {
    this.M = materials(highQuality);
    this.ahead = ahead;
    this.M.lane.map!.repeat.set(1, SEG / 6);
    scene.add(this.root);
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 600).rotateX(-Math.PI / 2), this.M.ground);
    this.ground.position.y = -0.02;
    this.ground.receiveShadow = true;
    scene.add(this.ground);
  }

  toZ(s: number) { return -(s - this.origin); }

  /** تحديث القطع حوالين اللاعب. force = ابني كل الناقص دلوقتي (أول مرة أو بعد ونش) */
  update(playerS: number, force = false): void {
    const newOrigin = Math.floor(playerS / 1000) * 1000;
    if (newOrigin !== this.origin) {
      this.origin = newOrigin;
      for (const sg of this.segs.values()) sg.group.position.z = this.toZ(sg.i * SEG);
    }
    this.ground.position.z = this.toZ(playerS) - 120;
    const cur = Math.floor(playerS / SEG);
    const lo = cur - BACK, hi = cur + this.ahead;
    for (const [i, sg] of this.segs) if (i < lo || i > hi) { this.root.remove(sg.group); disposeTree(sg.group); this.segs.delete(i); }
    let built = 0;
    for (let i = lo; i <= hi; i++) {
      if (this.segs.has(i)) continue;
      // قطعة واحدة في الفريم عشان مفيش تقطيع، إلا لو القطعة قريبة أوي
      if (!force && built > 0 && i > cur + 2) break;
      this.build(i);
      built++;
    }
  }

  reset(): void {
    for (const sg of this.segs.values()) { this.root.remove(sg.group); disposeTree(sg.group); }
    this.segs.clear();
    this.origin = 0;
  }

  private build(i: number): void {
    const M = this.M;
    const rng = new Rng(hash2(i, 77));
    const g = new THREE.Group();
    g.position.z = this.toZ(i * SEG);
    const z0 = -SEG / 2; // جوه القطعة: z من 0 لـ -SEG

    // الأسفلت والخطوط
    const road = new THREE.Mesh(this.roadGeo, M.road);
    road.position.z = z0;
    road.receiveShadow = true;
    g.add(road);
    for (const x of [-3.5, 3.5]) { const d = new THREE.Mesh(this.dashGeo, M.lane); d.position.set(x, 0.01, z0); g.add(d); }
    const b = new Builder();
    // الخط اللي في النص (متصل) بين الرايح والجاي
    for (const x of [-0.12, 0.12]) b.add('box', [0.1, 0.01, SEG], [x, 0.008, z0], 0xe8d27a, [0, 0, 0], 'plain');

    // الأرصفة والبردورة الأبيض والإسود
    for (const sx of [-1, 1]) {
      const w = WALK_OUT - ROAD_HALF;
      b.boxUV([w, WALK_Y, SEG], [sx * (ROAD_HALF + w / 2), WALK_Y / 2, z0], 0xffffff, 'walk', 2);
      b.boxUV([0.25, WALK_Y + 0.04, SEG], [sx * (ROAD_HALF + 0.12), (WALK_Y + 0.04) / 2, z0], 0xffffff, 'curb', 2);
    }
    // مطبات وبلاعات وترقيع
    if (rng.chance(0.35)) b.add('cyl', [0.45, 0.03, 0.45], [rng.range(-5, 5), 0.012, -rng.range(4, 36)], 0x3a3a3a, [0, 0, 0], 'plain', undefined);
    for (let k = rng.int(0, 2); k > 0; k--) b.add('box', [rng.range(1, 3), 0.012, rng.range(1, 4)], [rng.range(-6, 6), 0.006, -rng.range(3, 37)], 0x55524c, [0, rng.range(-0.3, 0.3), 0], 'plain');

    const shop = shopAt(i);
    const signs: THREE.Mesh[] = [];
    for (const sx of [-1, 1]) {
      const isShopSide = sx === 1 && shop;
      const fuel = isShopSide && shop.kind === 'fuel';
      let s = 0;
      while (s < SEG) {
        const w = Math.min(SEG - s, rng.range(7, 13));
        const mid = s + w / 2;
        const inStation = fuel && mid > 6 && mid < 34;
        if (!inStation && !(rng.chance(0.08) && w > 6)) this.building(b, rng, sx, -mid, w - (rng.chance(0.3) ? 1.2 : 0.2));
        s += w;
      }
      // اللمبات والشجر
      for (let z = 6; z < SEG; z += 20) {
        const x = sx * (ROAD_HALF + 0.6);
        b.add('cyl', [0.07, 6.2, 0.07], [x, 3.1, -z], 0x4a4f55, [0, 0, 0], 'plain');
        b.add('box', [1.3, 0.08, 0.08], [x - sx * 0.6, 6.15, -z], 0x4a4f55, [0, 0, 0], 'plain');
        b.add('box', [0.45, 0.12, 0.25], [x - sx * 1.2, 6.08, -z], 0xffffff, [0, 0, 0], 'lamp');
      }
      if (rng.chance(0.4)) {
        const z = -rng.range(10, 30), x = sx * (ROAD_HALF + 1.8);
        b.add('cyl', [0.15, 2.6, 0.15], [x, WALK_Y + 1.3, z], 0x6b4f33, [0, 0, 0], 'plain');
        b.add('sph', [1.4, 1.2, 1.4], [x, WALK_Y + 3.2, z], 0xffffff, [0, 0, 0], 'leaf');
      }
      // محل زينة على الشمال
      if (sx === -1 && rng.chance(0.45)) {
        const [name, bg, fg] = rng.pick(DECO_SHOPS);
        signs.push(this.sign(name, bg, fg, -1, -rng.range(8, 32), 4.4));
      }
    }
    // جامع كل شوية
    if (rng.chance(0.06)) {
      const z = -20, x = -(WALK_OUT + 6);
      b.add('cyl', [0.9, 22, 0.9], [x, 11, z], 0xe9dcc0, [0, 0, 0], 'plain');
      b.add('cyl', [1.2, 0.6, 1.2], [x, 16, z], 0xd9c39a, [0, 0, 0], 'plain');
      b.add('cone', [0.9, 2.4, 0.9], [x, 23.2, z], 0x7a8a6a, [0, 0, 0], 'plain');
      b.add('sph', [4, 3, 4], [x - 5, 9, z], 0xe9dcc0, [0, 0, 0], 'plain');
    }

    if (shop) {
      if (shop.kind === 'fuel') this.station(b, z0);
      signs.push(this.sign(shop.name, shop.bg, shop.fg, 1, z0, shop.kind === 'fuel' ? 6.2 : 4.4, shop.kind === 'fuel' ? 7 : 5.5));
      // علامة على الأرض قدام المحل: هنا تقف
      b.add('box', [2.4, 0.01, 6], [5.3, 0.008, z0], 0xf2c230, [0, 0, 0], 'plain');
    }

    const layers: [string, THREE.Material][] = [['walk', M.walk], ['curb', M.curb], ['facade', M.facade], ['shutter', M.shutter], ['brick', M.brick], ['plain', M.plain], ['lamp', M.lamp], ['leaf', M.leaf], ['rust', M.rust]];
    for (const [layer, mat] of layers) {
      const mesh = b.build(layer, mat, { cast: layer !== 'walk' && layer !== 'curb', receive: true });
      if (mesh) g.add(mesh);
    }
    signs.forEach((s) => g.add(s));
    this.root.add(g);
    this.segs.set(i, { i, group: g });
  }

  private building(b: Builder, rng: Rng, sx: number, z: number, w: number) {
    const depth = rng.range(9, 12);
    const x = sx * (WALK_OUT + 0.3 + depth / 2);
    const col = new THREE.Color(rng.pick(PLASTER)).multiplyScalar(rng.range(0.9, 1.05));
    const ground = 3.6;
    const floors = rng.int(2, 7);
    const h = floors * 3;
    // الدور الأرضي: رولّات المحلات
    b.boxUV([depth, ground, w], [x, ground / 2, z], new THREE.Color(rng.pick([0x8a9aa0, 0x6a7a7a, 0x9a8a6a, 0x5a6a8a, 0xa0a0a0])), 'shutter', 3.6);
    b.boxUV([depth, h, w], [x, ground + h / 2, z], col, 'facade', 3);
    // دور طوب أحمر مش متشطب (مصري جدًا)
    if (rng.chance(0.45)) {
      const top = ground + h;
      b.boxUV([depth - 0.6, 2.8, w - 0.6], [x - sx * 0.3, top + 1.4, z], new THREE.Color(0xffffff), 'brick', 2);
      for (const dz of [-w / 2 + 0.3, w / 2 - 0.3]) b.add('box', [0.35, 3.6, 0.35], [x - sx * (depth / 2 - 0.4), top + 1.8, z + dz], 0x9a948a, [0, 0, 0], 'plain');
      // أسياخ حديد طالعة من العواميد
      for (const dz of [-w / 2 + 0.3, w / 2 - 0.3]) b.add('box', [0.04, 0.8, 0.04], [x - sx * (depth / 2 - 0.4), top + 4, z + dz], 0x6a3a2a, [0, 0, 0], 'plain');
    } else {
      b.add('box', [depth, 0.5, w], [x, ground + h + 0.25, z], col.clone().multiplyScalar(0.85), [0, 0, 0], 'plain');
      if (rng.chance(0.5)) b.add('cyl', [0.6, 1.1, 0.6], [x + sx * 2, ground + h + 1.05, z + rng.range(-w / 3, w / 3)], 0x3a4a5a, [0, 0, 0], 'plain'); // تانك مية
      if (rng.chance(0.6)) b.add('cyl', [0.05, 1.6, 0.05], [x, ground + h + 1.3, z], 0x888888, [0, 0, 0], 'plain'); // دش
    }
    // تكييفات وبلكونات
    for (let f = 0; f < floors; f++) {
      if (rng.chance(0.35)) b.add('box', [0.6, 0.45, 0.8], [x - sx * (depth / 2 + 0.3), ground + f * 3 + 1, z + rng.range(-w / 3, w / 3)], 0xe8e8e0, [0, 0, 0], 'plain');
      if (rng.chance(0.25)) b.add('box', [0.9, 0.12, w * 0.5], [x - sx * (depth / 2 + 0.45), ground + f * 3 + 0.1, z], col.clone().multiplyScalar(0.8), [0, 0, 0], 'plain');
    }
    // تندة مقلمة فوق المحل
    if (rng.chance(0.4)) {
      const c = rng.pick([0xb8302a, 0x2a62a8, 0x2f8f4e, 0xd9b44a]);
      b.add('box', [1.6, 0.06, w * 0.8], [x - sx * (depth / 2 + 0.75), ground - 0.2, z], c, [0, 0, sx * 0.25], 'plain');
    }
  }

  private station(b: Builder, z0: number) {
    const x0 = WALK_OUT + 4;
    // المظلة والعواميد والطلمبات
    b.add('box', [9, 0.5, 18], [x0 + 2, 5.2, z0], 0xf2f2ee, [0, 0, 0], 'plain');
    b.add('box', [9.1, 0.35, 18.1], [x0 + 2, 4.85, z0], 0xd7263d, [0, 0, 0], 'plain');
    for (const dz of [-6, 6]) {
      b.add('box', [0.4, 4.8, 0.4], [x0, 2.4, z0 + dz], 0xdddddd, [0, 0, 0], 'plain');
      b.add('box', [0.8, 1.7, 0.5], [x0, 0.85, z0 + dz + 1.2], 0xd7263d, [0, 0, 0], 'plain');
      b.add('box', [0.6, 0.5, 0.52], [x0, 1.3, z0 + dz + 1.2], 0xf2f2ee, [0, 0, 0], 'plain');
    }
    b.add('box', [9, 0.06, 26], [x0 + 2, 0.03, z0], 0x8a8478, [0, 0, 0], 'plain');
    // ماركت وحمامات صغيرين
    b.boxUV([6, 3.4, 8], [x0 + 8, 1.7, z0 - 8], new THREE.Color(0xf2f2ee), 'facade', 3);
    b.add('box', [0.1, 0.8, 4], [x0 + 4.9, 2.6, z0 - 8], 0x2f8f4e, [0, 0, 0], 'plain');
  }

  private sign(text: string, bg: string, fg: string, sx: number, z: number, y: number, width = 5.5): THREE.Mesh {
    const mat = new THREE.MeshStandardMaterial({ map: signTexture(text, bg, fg), roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0.08 });
    mat.emissiveMap = mat.map;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(width, width / 4), mat);
    m.position.set(sx * (WALK_OUT + 0.15), y, z);
    m.rotation.y = -sx * Math.PI / 2;
    m.userData.sign = true;
    return m;
  }
}
