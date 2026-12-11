// ================= عربيات حقيقية جاهزة (ملفات GLB) =================
// أي عربية GLB تتحط في assets/cars وتتسجل في GLB_CARS هنا بتشتغل في اللعبة على طول:
// بنلفّها ونكبّرها لوحدنا، والعجل (أسماء فيها Wheel + Front/Rear) بيلف، والكبوت (اسم فيه Hood) بيتفتح.
import * as THREE from 'three';
import type { Dict } from './types';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

interface GlbDef { id: string; type: string; file: string; L?: number; paints?: number[]; dirt?: string; eye?: number[]; credit: string }
// كل الموديلات دي رخصتها CC-BY 4.0 (لازم نكتب اسم صاحبها) — التفاصيل في CREDITS.txt
export const GLB_CARS: GlbDef[] = [
  { id: 'sport', type: 'sport', file: 'sport.glb', L: 4.45, paints: [0xb0121a, 0xe8e8e6, 0x16171a, 0x9aa0a6, 0x1d3f7a], credit: 'Car Concept — Eric Chadwick / Darmstadt Graphics Group, CC-BY 4.0 (from a CC0 model by Unity Fan)' },
  { id: 'lada2107', type: 'lada', file: 'lada2107.glb', dirt: '^body$', credit: '"Lada Riva 1986" by pinokio21 — CC-BY 4.0' },
  { id: 'cielo', type: 'lanos', file: 'cielo.glb', dirt: '^Body$', credit: '"Daewoo - Nexia\\Cielo" by sMoKi (vsevolod_smoki) — CC-BY 4.0' },
  { id: 'lada2104', type: 'wagon', file: 'lada2104.glb', dirt: '^Body$', credit: '"VAZ-2104 FREE" by sMoKi (vsevolod_smoki) — CC-BY 4.0' },
  { id: 'corolla', type: 'corolla', file: 'corolla.glb', credit: '"Toyota Corola" by danieljorge435 — CC-BY 4.0' },
  { id: 'cielo_old', type: 'oldcar', file: 'cielo_old.glb', credit: '"Small price car" by Oliv1e — CC-BY 4.0' },
  { id: 'suzuki', type: 'suzuki', file: 'suzuki_van.glb', eye: [-.2, .76, -.27], paints: [0xf0eee8, 0xf0eee8, 0xe4dfd2, 0x9aa0a6, 0x2f5d8c, 0x8c2f2f], credit: '"Suzuki Carry Minivan" by ProPolyModels — CC-BY 4.0' },
  { id: 'bus', type: 'bus', file: 'bus.glb', credit: '"Generic Town Bus" by own.guest — CC-BY 4.0' },
  { id: 'tuktuk', type: 'tuk', file: 'tuktuk.glb', credit: '"[HW-XYZ_school] detailed draft of tuk-tuk" by iraida — CC-BY 4.0' },
  { id: 'zil', type: 'truck', file: 'truck_zil.glb', credit: '"ZiL-130" by nghesiyeubuom97 — CC-BY 4.0' },
  { id: 'dump', type: 'truck', file: 'truck_dump.glb', credit: '"Dump Truck" by ElectroNick — CC-BY 4.0' },
];
/** أنواع العربيات الحقيقية اللي بتمشي في الشارع (لو اتحمّلت) */
export const GLB_TRAFFIC = ['lada', 'lanos', 'wagon', 'corolla', 'oldcar'];
const TPL = new Map<string, THREE.Group>();
export const hasGlb = (t: string) => GLB_CARS.some(d => d.type === t && TPL.has(d.id));

/** الملفات المضغوطة (quantized) بنرجّعها أرقام عادية عشان الدمج والتحريك */
function dequantize(g: THREE.BufferGeometry) {
  for (const k of Object.keys(g.attributes)) { const a = g.attributes[k] as THREE.BufferAttribute;
    if (a.array instanceof Float32Array && !a.normalized) continue;
    const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j);
    g.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize)) }
}

function normalize(scene: THREE.Group, def: GlbDef): THREE.Group {
  scene.updateMatrixWorld(true);
  scene.traverse((o: any) => { if (o.isMesh) { o.geometry = o.geometry.clone(); dequantize(o.geometry); o.castShadow = true; o.receiveShadow = true;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) { if (m.transmission) { m.transmission = 0; m.transparent = true; m.opacity = .38; m.depthWrite = false } if (m.iridescence) m.iridescence = 0 } } });
  const wheelsN: THREE.Object3D[] = []; let hoodN: THREE.Object3D = null;
  scene.traverse((o) => { if (/wheel/i.test(o.name) && /(front|rear)/i.test(o.name) && !wheelsN.some(w => { let p = o.parent; while (p) { if (p === w) return true; p = p.parent } return false })) wheelsN.push(o);
    if (!hoodN && /^body ?hood$/i.test(o.name)) hoodN = o });
  // الاتجاه: العجل القدامي لازم يبقى ناحية -z
  const c = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
  const fr = wheelsN.filter(w => /front/i.test(w.name)).map(c), rr = wheelsN.filter(w => /rear/i.test(w.name)).map(c);
  const root = new THREE.Group(); root.add(scene);
  if (fr.length && rr.length) { const f = fr.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(fr.length), r = rr.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(rr.length);
    const dir = f.sub(r); scene.rotation.y = Math.PI - Math.atan2(dir.x, dir.z); } // نخلي اتجاه (قدام - ورا) = -z
  root.updateMatrixWorld(true);
  // المقاس: الطول = L، والأرض y=0، والنص في الوسط
  const b0 = new THREE.Box3().setFromObject(root), sz = b0.getSize(new THREE.Vector3()), k = def.L ? def.L / sz.z : 1;
  scene.scale.multiplyScalar(k); root.updateMatrixWorld(true);
  const b1 = new THREE.Box3().setFromObject(root), cc = b1.getCenter(new THREE.Vector3());
  scene.position.x -= cc.x; scene.position.z -= cc.z; scene.position.y -= b1.min.y; root.updateMatrixWorld(true);
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); body.add(root);
  g.updateMatrixWorld(true);
  // العجل: كل عجلة في محور لوحدها (rotation.x = اللفّ، rotation.y = الدركسيون)
  const wheels: THREE.Object3D[] = []; let r = .33;
  for (const w of wheelsN) { const bb = new THREE.Box3().setFromObject(w), wc = bb.getCenter(new THREE.Vector3()); r = (bb.max.y - bb.min.y) / 2;
    const piv = new THREE.Group(); piv.position.copy(wc); g.add(piv); piv.updateMatrixWorld(true); piv.attach(w);
    piv.name = (/front/i.test(w.name) ? 'f' : 'r') + (wc.x > 0 ? 'r' : 'l'); wheels.push(piv) }
  // الكبوت: مفصّلة عند حرفه اللي ناحية الإزاز
  let hood: THREE.Object3D = null;
  if (hoodN) { const hb = new THREE.Box3().setFromObject(hoodN); const piv = new THREE.Group(); piv.position.set(0, hb.max.y - .02, hb.max.z - .02); body.add(piv); piv.updateMatrixWorld(true); piv.attach(hoodN); hood = piv }
  const engine = new THREE.Group(); engine.visible = false; body.add(engine);
  const bb = new THREE.Box3().setFromObject(body), W = Math.min(2.6, bb.max.x - bb.min.x), H = bb.max.y, L = bb.max.z - bb.min.z;
  if (hood) { const hb = new THREE.Box3().setFromObject(hood); const em = new THREE.MeshStandardMaterial({ color: 0x4d4f52, metalness: .6, roughness: .5 });
    const blk = new THREE.Mesh(new THREE.BoxGeometry(W * .4, .25, (hb.max.z - hb.min.z) * .5), em); blk.position.set(0, hb.max.y - .25, (hb.min.z + hb.max.z) / 2); engine.add(blk) }
  const belt = H * .62;
  Object.assign(g.userData, { body, wheels, hood, engine, L, W, H, r, hoodY: belt, hoodZ: -L / 2, paint: null, glb: 1,
    eye: def.eye ? new THREE.Vector3(W * def.eye[0], H * def.eye[1], L * def.eye[2]) : new THREE.Vector3(-W * .2, H * .82, -L * .02), roofY: H, cabW: W * .8, belt });
  return g;
}

export function loadGlbCars(): Promise<void> {
  const loader = new GLTFLoader();
  return Promise.race([Promise.all(GLB_CARS.map(def => new Promise<void>(res => loader.load('assets/cars/' + def.file,
    gl => { try { TPL.set(def.id, normalize(gl.scene as any, def)) } catch (e) { console.warn('glb car', def.id, e) } res() },
    undefined, e => { console.warn('glb car', def.type, e); res() })))).then(() => {}), new Promise<void>(r => setTimeout(r, 20000))]);
}

/** نسخة جديدة من العربية بلون معيّن (الخامات اللي اسمها Paint بتتلوّن) */
const colored = new Map<string, THREE.Group>();
export function buildGlb(type: string, color?: number | null, opt: Dict = {}): THREE.Group {
  const defs = GLB_CARS.filter(d => d.type === type && TPL.has(d.id)); const def = defs[Math.floor(Math.random() * defs.length)];
  const own = opt.worn != null && opt.seed != null;
  const col = def.paints ? (color ?? def.paints[Math.floor(Math.random() * def.paints.length)]) : null;
  const key = def.id + ':' + col;
  let base = colored.get(key);
  if (!base || own) {
    base = cloneDeep(TPL.get(def.id)!);
    let paint: THREE.MeshStandardMaterial = null; const dirtRe = def.dirt ? new RegExp(def.dirt) : null;
    base.traverse((o: any) => { if (!o.isMesh) return; const swap = (m: any) => {
        const isPaint = col != null && /paint/i.test(m.name), isDirt = own && dirtRe && dirtRe.test(m.name);
        if (!isPaint && !(own && isPaint) && !isDirt) return m; const n = m.clone(); if (isPaint) n.color.setHex(col); if (!paint) paint = n; return n };
      o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material) });
    base.userData.paint = paint;
    if (own) return base;
    colored.set(key, base);
  }
  return cloneDeep(base);
}
/** clone بيحافظ على مراجع userData (body/wheels/hood) للنسخة الجديدة */
function cloneDeep(src: THREE.Group): THREE.Group {
  const g = src.clone(true), u = src.userData, map = new Map<THREE.Object3D, THREE.Object3D>();
  const a: THREE.Object3D[] = [], b: THREE.Object3D[] = []; src.traverse(o => a.push(o)); g.traverse(o => b.push(o)); a.forEach((o, i) => map.set(o, b[i]));
  g.userData = { ...u, body: map.get(u.body), wheels: u.wheels.map((w: any) => map.get(w)), hood: u.hood ? map.get(u.hood) : null, engine: map.get(u.engine), eye: u.eye.clone() };
  return g;
}
