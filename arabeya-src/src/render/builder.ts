// ================= بنّاء مجسمات: بيجمع قطع كتير في mesh واحد (أقل draw calls = أسرع على الموبايل) =================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3();
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 12);
const CYL6 = new THREE.CylinderGeometry(1, 1, 1, 6);
const SPH = new THREE.SphereGeometry(1, 10, 8);
const CONE = new THREE.ConeGeometry(1, 1, 7);

export type Shape = 'box' | 'cyl' | 'cyl6' | 'sph' | 'cone';
const SHAPES: Record<Shape, THREE.BufferGeometry> = { box: BOX, cyl: CYL, cyl6: CYL6, sph: SPH, cone: CONE };

export class Builder {
  private parts = new Map<string, THREE.BufferGeometry[]>();

  /** إضافة قطعة: المقاس والمكان والدوران واللون */
  add(shape: Shape | THREE.BufferGeometry, size: [number, number, number], pos: [number, number, number], color: number | THREE.Color,
    rot: [number, number, number] = [0, 0, 0], layer = 'main', uvScale?: [number, number]): this {
    const src = typeof shape === 'string' ? SHAPES[shape] : shape;
    const g = src.clone();
    if (uvScale) {
      const uv = g.getAttribute('uv') as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * uvScale[0], uv.getY(i) * uvScale[1]);
    }
    tmpE.set(rot[0], rot[1], rot[2]);
    tmpQ.setFromEuler(tmpE);
    tmpM.compose(tmpP.set(...pos), tmpQ, tmpS.set(...size));
    g.applyMatrix4(tmpM);
    const c = color instanceof THREE.Color ? color : new THREE.Color(color);
    const n = g.getAttribute('position').count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    let list = this.parts.get(layer);
    if (!list) this.parts.set(layer, (list = []));
    list.push(g);
    return this;
  }

  /** صندوق بـ UV بالمتر (عشان خامات الحيطان والأسفلت تتكرر صح) */
  boxUV(size: [number, number, number], pos: [number, number, number], color: number | THREE.Color, layer: string, unit = 3, rotY = 0): this {
    const g = BOX.clone();
    const uv = g.getAttribute('uv') as THREE.BufferAttribute;
    const [sx, sy, sz] = size;
    // ترتيب الأوجه في BoxGeometry: +x, -x, +y, -y, +z, -z (كل وش ٤ نقط)
    const dims: [number, number][] = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, (uv.getX(i) * dims[f]![0]) / unit, (uv.getY(i) * dims[f]![1]) / unit);
    }
    return this.add(g, size, pos, color, [0, rotY, 0], layer);
  }

  has(layer: string) { return (this.parts.get(layer)?.length ?? 0) > 0; }

  build(layer: string, material: THREE.Material, shadows = { cast: true, receive: true }): THREE.Mesh | null {
    const list = this.parts.get(layer);
    if (!list?.length) return null;
    const merged = mergeGeometries(list, false);
    list.forEach((g) => g.dispose());
    this.parts.delete(layer);
    if (!merged) return null;
    merged.computeBoundingSphere();
    const m = new THREE.Mesh(merged, material);
    m.castShadow = shadows.cast;
    m.receiveShadow = shadows.receive;
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    return m;
  }
}

export function disposeTree(o: THREE.Object3D): void {
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (!m.isMesh) return;
    m.geometry.dispose();
    // خامات اللافتات بتتعمل لكل لافتة (الصورة نفسها متخزنة ومش بتتمسح)
    if (m.userData.sign) (m.material as THREE.Material).dispose();
  });
}
