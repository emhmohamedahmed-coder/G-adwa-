// ================= الناس (مجسمات خفيفة متبنية بالكود وبتمشي) =================
import * as THREE from 'three';
import { Builder } from './builder';
import { VEH_MAT } from './vehicles';
import { R } from '../core/rng';

const SKIN = [0xc68a5e, 0xb07850, 0x8d5a3a, 0xd9a47a];
const CLOTHES = [0x2a62a8, 0xb8302a, 0xe0d8c0, 0x3a5a3a, 0x7a5a3a, 0x5a3a6b, 0xf2f2ee, 0x1f1f22, 0xc49a3a];
const GALABEYA = [0xe8e0cc, 0x8a8070, 0x4a5a6a, 0x6b5a4a];

export interface Person {
  group: THREE.Group;
  legs: [THREE.Object3D, THREE.Object3D];
  arms: [THREE.Object3D, THREE.Object3D];
  phase: number;
}

function limb(len: number, w: number, color: number): THREE.Group {
  const b = new Builder();
  b.add('box', [w, len, w], [0, -len / 2, 0], color);
  const g = new THREE.Group();
  g.add(b.build('main', VEH_MAT)!);
  return g;
}

export function buildPerson(kind: 'man' | 'woman' | 'kid' = R.pick(['man', 'man', 'woman'] as const)): Person {
  const s = kind === 'kid' ? 0.65 : R.range(0.92, 1.06);
  const skin = R.pick(SKIN);
  const b = new Builder();
  const long = kind === 'woman' || (kind === 'man' && R.chance(0.3));
  const top = long ? (kind === 'woman' ? R.pick([0x1f1f22, 0x5a3a6b, 0x3a4a6b, 0x7a3a3a]) : R.pick(GALABEYA)) : R.pick(CLOTHES);
  const pants = R.pick([0x2a2a35, 0x3a3a3a, 0x4a5a7a, 0x5a4a3a]);
  if (long) b.add('box', [0.44, 1.05, 0.28], [0, 0.95, 0], top);           // جلابية/عباية
  else { b.add('box', [0.44, 0.6, 0.26], [0, 1.2, 0], top); b.add('box', [0.4, 0.2, 0.24], [0, 0.82, 0], pants); }
  b.add('sph', [0.14, 0.16, 0.15], [0, 1.66, 0], skin);
  if (kind === 'woman') b.add('sph', [0.165, 0.18, 0.17], [0, 1.68, 0.01], R.pick([0x1f1f22, 0xe0d8c0, 0x8a1538, 0x2a62a8])); // طرحة
  else b.add('sph', [0.145, 0.08, 0.15], [0, 1.74, 0.01], 0x1f1a14);
  const group = new THREE.Group();
  group.add(b.build('main', VEH_MAT)!);
  const legC = long ? top : pants;
  const legs: [THREE.Group, THREE.Group] = [limb(0.78, 0.15, legC), limb(0.78, 0.15, legC)];
  legs[0].position.set(-0.11, 0.8, 0); legs[1].position.set(0.11, 0.8, 0);
  const arms: [THREE.Group, THREE.Group] = [limb(0.62, 0.11, top), limb(0.62, 0.11, top)];
  arms[0].position.set(-0.28, 1.46, 0); arms[1].position.set(0.28, 1.46, 0);
  group.add(...legs, ...arms);
  group.scale.setScalar(s);
  group.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  return { group, legs, arms, phase: Math.random() * 6 };
}

/** مشي: سرعة الخطوة بتتناسب مع السرعة. mode=push يعني بيزق (إيده لقدام) */
export function animatePerson(p: Person, dt: number, speed: number, mode: 'walk' | 'push' | 'idle' = 'walk'): void {
  p.phase += dt * (2 + speed * 4.2);
  const a = mode === 'idle' ? 0 : Math.min(0.7, 0.25 + speed * 0.3);
  const sw = Math.sin(p.phase) * a;
  p.legs[0].rotation.x = sw; p.legs[1].rotation.x = -sw;
  if (mode === 'push') { p.arms[0].rotation.x = p.arms[1].rotation.x = 1.35; p.group.rotation.x = -0.25; } // واقف ورا العربية وباصص لـ -z
  else { p.arms[0].rotation.x = -sw * 0.8; p.arms[1].rotation.x = sw * 0.8; p.group.rotation.x = 0; }
}
