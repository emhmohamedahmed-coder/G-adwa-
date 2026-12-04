// ================= الناس (موديلات Quaternius - CC0) =================
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SRC = {};
export function loadPeople(onProg) {
  const L = new GLTFLoader(); let n = 0;
  return Promise.all(['animated_man', 'animated_woman'].map(f => new Promise((res, rej) => L.load(`assets/people/${f}.json`, g => { SRC[f] = g; onProg && onProg(++n / 2); res() }, undefined, rej))));
}
export const SKIN = ['#c08a5e', '#a8744f', '#d4a27a', '#8d5a3b', '#b98058', '#9c6a48'], HAIR = ['#1d1712', '#2b211a', '#6e6a66', '#3a2c22', '#bdb8b0'],
  SHIRT = ['#e8e6df', '#8fb0cf', '#6d7f8c', '#9b3b32', '#4a5d3f', '#cbb994', '#3d4a63', '#d9cfc0', '#7a4f5c', '#b7a27c'], PANT = ['#2d3340', '#46505e', '#5c4c3d', '#2a2a2a', '#6b6656', '#3b4656'],
  ABAYA = ['#1e1e22', '#2f3445', '#5b3a3a', '#4a4340', '#3d3530', '#6b5d52'], HIJAB = ['#c9a3a3', '#2f3445', '#e2d6c4', '#7d5a6b', '#1e1e22', '#8a9a7a', '#a36b4f'], SHOE = ['#1c1a18', '#3b2a1e', '#4a3b2e'];
const MAN_B = [[0, 6], [6, 11], [11, 17], [17, 23], [23, 32]], WOM_B = [[0, 6], [6, 11], [11, 17], [17, 23], [23, 28], [28, 32]];
const palCache = {};
function palMat(cols, bands) { const k = cols.join(); if (palCache[k]) return palCache[k];
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); bands.forEach((b, i) => { x.fillStyle = cols[i]; x.fillRect(0, b[0], 32, b[1] - b[0]) });
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
  return palCache[k] = new THREE.MeshStandardMaterial({ map: t, roughness: .85 }) }
const AMAP = { man: { walk: 'Walk', run: 'Run', idle: 'Idle', work: 'Working', death: 'Death', punch: 'Punch' }, woman: { walk: 'Walking', run: 'Running', idle: 'Idle', work: 'PickUp' } };
const shadowMat = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }) })();
const blobGeo = new THREE.PlaneGeometry(.8, .8).rotateX(-Math.PI / 2);
export function makePerson(kind, look = {}) {
  kind = kind || (Math.random() < .35 ? 'woman' : 'man');
  const src = SRC[kind === 'woman' ? 'animated_woman' : 'animated_man'];
  const inner = SkeletonUtils.clone(src.scene), sk = look.skin || pick(SKIN);
  const ab = pick(ABAYA);
  const cols = kind === 'woman' ? [sk, '#1a1410', look.hair || pick(HIJAB), look.top || ab, look.bottom || (Math.random() < .6 ? ab : pick(ABAYA)), pick(SHOE)]
    : [sk, '#1a1410', look.hair || pick(HAIR), look.top || pick(SHIRT), look.bottom || pick(PANT)];
  const mat = palMat(cols, kind === 'woman' ? WOM_B : MAN_B);
  inner.traverse(o => { if (o.isMesh) { o.material = mat; o.frustumCulled = false; o.castShadow = true } });
  inner.scale.setScalar(.387 * (look.scale || rnd(.94, 1.06))); inner.rotation.y = Math.PI;
  const g = new THREE.Group(); g.add(inner); const sh = new THREE.Mesh(blobGeo, shadowMat); sh.position.y = .02; g.add(sh);
  const mixer = new THREE.AnimationMixer(inner), A = {};
  for (const k in AMAP[kind]) { const clip = src.animations.find(a => a.name === AMAP[kind][k]); if (clip) A[k] = mixer.clipAction(clip) }
  const b = n => inner.getObjectByName(n);
  g.userData = { kind, inner, mixer, A, cur: null, curName: '', pose: '', fall: 0, fallTo: 0, bones: { spine: b('Spine'), la: b('LeftArm'), ra: b('RightArm'), lf: b('LeftForeArm'), rf: b('RightForeArm') } };
  setAnim(g, 'idle'); mixer.update(Math.random() * 2); return g;
}
export function setAnim(p, name, ts = 1) { const u = p.userData; let a = u.A[name]; if (!a) { a = u.A.idle; name = 'idle' }
  a.timeScale = ts; if (u.cur === a) return;
  a.reset(); a.setLoop(name === 'death' ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = true; a.play();
  if (u.cur) u.cur.crossFadeTo(a, .25, false); u.cur = a; u.curName = name }
export function updPerson(p, dt, near = true) { const u = p.userData; if (!near && Math.random() < .6) return;
  u.mixer.update(near ? dt : dt * 2.5);
  if (u.pose === 'push') { const b = u.bones; b.spine.rotation.x += .45; b.ra.rotation.z -= 1.2; b.la.rotation.z += 1.2; b.rf.rotation.z -= .25; b.lf.rotation.z += .25 }
  if (u.fall !== u.fallTo) { u.fall += clamp(u.fallTo - u.fall, -dt * 2.5, dt * 4); u.inner.rotation.x = -u.fall * 1.45; u.inner.position.y = u.fall * .12 } }
export function personFall(p) { const u = p.userData; if (u.A.death) setAnim(p, 'death'); else { setAnim(p, 'idle'); u.fallTo = 1 } }
export function personGetUp(p) { const u = p.userData; u.fallTo = 0; if (u.A.death) { u.A.death.stop(); u.cur = null } setAnim(p, 'idle') }
