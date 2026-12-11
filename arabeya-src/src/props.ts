// ================= مجسمات حقيقية (ممسوحة ضوئيًا، CC0 من Poly Haven) =================
// كل مجسم بيتحمل مرة واحدة، وبعدين بيتدمج في الـ Batch بتاع كل حتة شارع (draw call واحد لكل خامة)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { blobShadow } from './cars';

export const PROP_NAMES = ['plastic_monobloc_chair_01', 'round_wooden_table_01', 'cardboard_box_01',
  'wooden_crate_01', 'metal_trash_can', 'trashbag', 'utility_box_01', 'power_box_01', 'barrel_03', 'covered_car'] as const;
export type PropName = typeof PROP_NAMES[number];
interface Part { geo: THREE.BufferGeometry; mat: THREE.Material }
const PROPS = new Map<string, Part[]>();
export const propsReady = () => PROPS.size > 0;

export function loadProps(onProgress?: (k: number) => void): Promise<void> {
  const loader = new GLTFLoader();
  let done = 0;
  const one = (name: string) => new Promise<void>((res) => {
    loader.load('assets/props/' + name + '.glb', (gl) => {
      const parts: Part[] = [];
      gl.scene.updateMatrixWorld(true);
      gl.scene.traverse((o: any) => {
        if (!o.isMesh) return;
        const geo = (o.geometry as THREE.BufferGeometry).clone(); geo.applyMatrix4(o.matrixWorld);
        const mat = o.material as THREE.MeshStandardMaterial;
        if (mat.map) mat.map.anisotropy = 4;
        parts.push({ geo, mat });
      });
      PROPS.set(name, parts); onProgress?.(++done / PROP_NAMES.length); res();
    }, undefined, (e) => { console.warn('prop', name, e); onProgress?.(++done / PROP_NAMES.length); res(); });
  });
  // لو النت وقع: نكمّل من غير المجسمات بعد ١٥ ثانية
  return Promise.race([Promise.all(PROP_NAMES.map(one)).then(() => {}), new Promise<void>((r) => setTimeout(r, 15000))]);
}

/** إضافة مجسم في الـ Batch: B.add(geo, mat, x, y, z, ry, sx, sy, sz) */
export function addProp(B: any, name: PropName, x: number, y: number, z: number, ry = 0, sc = 1, sy = sc) {
  const parts = PROPS.get(name); if (!parts) return false;
  for (const p of parts) B.add(p.geo, p.mat, x, y, z, ry, sc, sy, sc);
  return true;
}

/** عربية متغطية بغطا (قالب بيتعمل clone زي العربيات الراكنة) */
let coveredTpl: THREE.Group | null = null;
export function coveredCar(): { g: THREE.Group; L: number; W: number } | null {
  const parts = PROPS.get('covered_car'); if (!parts) return null;
  if (!coveredTpl) {
    coveredTpl = new THREE.Group();
    for (const p of parts) { const m = new THREE.Mesh(p.geo, p.mat); m.castShadow = true; m.receiveShadow = true; coveredTpl.add(m) }
    coveredTpl.add(blobShadow(4.38, 1.79));
  }
  const g = coveredTpl.clone(); g.userData.shared = 1;
  return { g, L: 4.38, W: 1.79 };
}
