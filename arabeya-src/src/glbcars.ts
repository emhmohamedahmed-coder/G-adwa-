// ================= عربيات حقيقية جاهزة (ملفات GLB) =================
// أي عربية GLB تتحط في assets/cars وتتسجل في GLB_CARS هنا بتشتغل في اللعبة على طول:
// بنلفّها ونكبّرها لوحدنا، والعجل (أسماء فيها Wheel + Front/Rear) بيلف، والكبوت (اسم فيه Hood) بيتفتح.
import * as THREE from 'three';
import type { Dict } from './types';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

interface GlbDef { type: string; file: string; L: number; paints?: number[]; credit: string }
export const GLB_CARS: GlbDef[] = [
  { type: 'sport', file: 'sport.glb', L: 4.45, paints: [0xb0121a, 0xe8e8e6, 0x16171a, 0x9aa0a6, 0x1d3f7a], credit: 'Car Concept — Eric Chadwick / Darmstadt Graphics Group, CC-BY 4.0 (from a CC0 model by Unity Fan)' },
];
const TPL = new Map<string, THREE.Group>();
export const hasGlb = (t: string) => TPL.has(t);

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
  const b0 = new THREE.Box3().setFromObject(root), sz = b0.getSize(new THREE.Vector3()), k = def.L / sz.z;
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
  const bb = new THREE.Box3().setFromObject(body), W = Math.min(2.05, bb.max.x - bb.min.x), H = bb.max.y, L = def.L;
  if (hood) { const hb = new THREE.Box3().setFromObject(hood); const em = new THREE.MeshStandardMaterial({ color: 0x4d4f52, metalness: .6, roughness: .5 });
    const blk = new THREE.Mesh(new THREE.BoxGeometry(W * .4, .25, (hb.max.z - hb.min.z) * .5), em); blk.position.set(0, hb.max.y - .25, (hb.min.z + hb.max.z) / 2); engine.add(blk) }
  const belt = H * .62;
  Object.assign(g.userData, { body, wheels, hood, engine, L, W, H, r, hoodY: belt, hoodZ: -L / 2, paint: null, glb: 1,
    eye: new THREE.Vector3(-W * .2, H * .82, -L * .02), roofY: H, cabW: W * .8, belt });
  return g;
}

export function loadGlbCars(): Promise<void> {
  const loader = new GLTFLoader();
  return Promise.race([Promise.all(GLB_CARS.map(def => new Promise<void>(res => loader.load('assets/cars/' + def.file,
    gl => { try { TPL.set(def.type, normalize(gl.scene as any, def)) } catch (e) { console.warn('glb car', def.type, e) } res() },
    undefined, e => { console.warn('glb car', def.type, e); res() })))).then(() => {}), new Promise<void>(r => setTimeout(r, 20000))]);
}

/** نسخة جديدة من العربية بلون معيّن (الخامات اللي اسمها Paint بتتلوّن) */
const colored = new Map<string, THREE.Group>();
export function buildGlb(type: string, color?: number | null, opt: Dict = {}): THREE.Group {
  const def = GLB_CARS.find(d => d.type === type)!; const own = opt.worn != null && opt.seed != null;
  const col = color ?? (def.paints ? def.paints[Math.floor(Math.random() * def.paints.length)] : null);
  const key = type + ':' + col;
  let base = colored.get(key);
  if (!base || own) {
    base = cloneDeep(TPL.get(type)!);
    let paint: THREE.MeshStandardMaterial = null;
    if (col != null) base.traverse((o: any) => { if (!o.isMesh) return; const swap = (m: any) => { if (!/paint/i.test(m.name)) return m; const n = m.clone(); n.color.setHex(col); if (!paint) paint = n; return n };
      o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material) });
    base.userData.paint = paint;
    if (!own) colored.set(key, base);
    if (own) return base;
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
