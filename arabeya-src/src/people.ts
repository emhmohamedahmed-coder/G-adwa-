// ================= الناس (موديلات Quaternius - CC0) =================
import * as THREE from 'three';
import type { Dict } from './types';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
// بندمج الحمولة (بطيخ/أقفاص/برتقان) في كام قطعة بس عشان الموبايل مايهنجش
function mergeCargo(g, list) { const by = new Map(); for (const o of list) { o.updateMatrix(); const k = o.material; if (!by.has(k)) by.set(k, []); by.get(k).push(o.geometry.clone().applyMatrix4(o.matrix)); g.remove(o) }
  for (const [m, gs] of by) { const mg = new THREE.Mesh(mergeGeometries(gs, false), m); mg.castShadow = true; g.add(mg) } }

const ri = (a, b) => Math.floor(a + Math.random() * (b - a + 1)), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SRC = {};
export function loadPeople(onProg) {
  // ملفات GLB صغيرة (اتشال منها الحركات اللي مش مستخدمة) + عدّاد بالبايت + إعادة محاولة لو النت قطع
  const L = new GLTFLoader(), files: [string, string, number][] = [['people', 'animated_man', 1334332], ['people', 'animated_woman', 837220], ['animals', 'donkey', 1018652], ['animals', 'horse', 1039296]];
  const tot = files.reduce((s, f) => s + f[2], 0), got: Dict = {}, prog = () => onProg && onProg(Object.values(got).reduce((s, v) => s + v, 0) / tot);
  const one = ([d, f, sz], tries = 0) => new Promise<void>((res, rej) => L.load(`assets/${d}/${f}.glb`, g => { SRC[f] = g; got[f] = sz; prog(); res() },
    e => { got[f] = Math.min(sz, e.loaded || 0); prog() }, err => tries < 2 ? setTimeout(() => one([d, f, sz], tries + 1).then(res, rej), 800) : rej(err)));
  return Promise.all(files.map(f => one(f)));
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
export function makePerson(kind?, look: Dict = {}) {
  kind = kind || (Math.random() < .35 ? 'woman' : 'man');
  const src = SRC[kind === 'woman' ? 'animated_woman' : 'animated_man'];
  const inner = SkeletonUtils.clone(src.scene), sk = look.skin || pick(SKIN);
  const ab = pick(ABAYA);
  const cols = kind === 'woman' ? [sk, '#1a1410', look.hair || pick(HIJAB), look.top || ab, look.bottom || (Math.random() < .6 ? ab : pick(ABAYA)), pick(SHOE)]
    : [sk, '#1a1410', look.hair || pick(HAIR), look.top || pick(SHIRT), look.bottom || pick(PANT)];
  const mat = palMat(cols, kind === 'woman' ? WOM_B : MAN_B);
  inner.traverse((o: any) => { if (o.isMesh) { o.material = mat; o.frustumCulled = false; o.castShadow = true } });
  inner.scale.setScalar(.387 * (look.scale || rnd(.94, 1.06))); inner.rotation.y = Math.PI;
  const g = new THREE.Group(); g.add(inner); const sh = new THREE.Mesh(blobGeo, shadowMat); sh.position.y = .02; g.add(sh);
  const mixer = new THREE.AnimationMixer(inner), A: Dict = {};
  for (const k in AMAP[kind]) { const clip = src.animations.find(a => a.name === AMAP[kind][k]); if (clip) A[k] = mixer.clipAction(clip) }
  const b = n => inner.getObjectByName(n);
  g.userData = { kind, inner, mixer, A, cur: null, curName: '', pose: '', fall: 0, fallTo: 0, bones: { spine: b('Spine'), la: b('LeftArm'), ra: b('RightArm'), lf: b('LeftForeArm'), rf: b('RightForeArm'), lul: b('LeftUpLeg'), rul: b('RightUpLeg'), ll: b('LeftLeg'), rl: b('RightLeg'), hand: b('RightHand') } };
  setAnim(g, 'idle'); mixer.update(Math.random() * 2); return g;
}
export function setAnim(p, name, ts = 1) { const u = p.userData; let a = u.A[name]; if (!a) { a = u.A.idle; name = 'idle' }
  a.timeScale = ts; if (u.cur === a) return;
  a.reset(); a.setLoop(name === 'death' ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = true; a.play();
  if (u.cur) u.cur.crossFadeTo(a, .25, false); u.cur = a; u.curName = name }
export function updPerson(p, dt, near = true) { const u = p.userData; if (!near && Math.random() < .6) return;
  u.mixer.update(near ? dt : dt * 2.5);
  if (u.pose === 'sit' || u.pose === 'sitcart') { const b = u.bones; b.lul.rotation.x -= 1.45; b.rul.rotation.x -= 1.45; b.ll.rotation.x -= (u.pose === 'sit' ? .5 : 1.3); b.rl.rotation.x -= (u.pose === 'sit' ? .5 : 1.3); u.inner.position.y = u.pose === 'sit' ? -.74 : -.42; if (u.pose === 'sit') b.spine.rotation.x -= .12 }
  if (u.beg) { const b = u.bones; b.ra.rotation.z -= 1.0; b.rf.rotation.z -= .6 }
  if (u.eat) { const b = u.bones, s = Math.sin((u.et = (u.et || 0) + dt * 5)); b.ra.rotation.z -= 1.25; b.ra.rotation.x -= .7; b.rf.rotation.z -= 1.9 + s * .35; if (b.head) b.head.rotation.x -= .1 + s * .05 }
  if (u.reins) { const b = u.bones; b.ra.rotation.z -= .7; b.la.rotation.z += .7; b.rf.rotation.z -= .5; b.lf.rotation.z += .5 }
  if (u.pose === 'push') { const b = u.bones, t = (u.pt = (u.pt || 0) + dt * (u.pushRate || 5)), s = Math.sin(t), tired = u.tired || 0;
    // ميل لقدام + دراعين ممدودين بيزقوا وبيتنوا مع كل خطوة، وكل ما يتعب يميل أكتر
    b.spine.rotation.x += .5 + tired * .35 + s * .07; b.ra.rotation.z -= 1.05 + s * .12; b.la.rotation.z += 1.05 + s * .12; b.ra.rotation.x -= .55; b.la.rotation.x -= .55;
    b.rf.rotation.z -= .35 + (1 + s) * .25; b.lf.rotation.z += .35 + (1 + s) * .25 }
  if (u.pose === 'tired') { const b = u.bones, s = Math.sin((u.pt = (u.pt || 0) + dt * 2.2)) * .05; b.spine.rotation.x += .95 + s; b.ra.rotation.z -= .25; b.la.rotation.z += .25; b.rf.rotation.z -= .9; b.lf.rotation.z += .9 }
  if (u.fall !== u.fallTo) { u.fall += clamp(u.fallTo - u.fall, -dt * 2.5, dt * 4); u.inner.rotation.x = -u.fall * 1.45; u.inner.position.y = u.fall * .12 } }
export function personFall(p) { const u = p.userData; if (u.A.death) setAnim(p, 'death'); else { setAnim(p, 'idle'); u.fallTo = 1 } }
export function personGetUp(p) { const u = p.userData; u.fallTo = 0; if (u.A.death) { u.A.death.stop(); u.cur = null } setAnim(p, 'idle') }

// ---------- الحيوانات وعربيات الكارو ----------
export function makeAnimal(kind) { const src = SRC[kind], inner = SkeletonUtils.clone(src.scene);
  inner.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false } });
  inner.scale.setScalar(kind === 'horse' ? .62 : .5); inner.rotation.y = Math.PI; const g = new THREE.Group(); g.add(inner);
  const sh = new THREE.Mesh(blobGeo, shadowMat); sh.scale.set(1.4, 1, 2.4); sh.position.y = .02; g.add(sh);
  const mixer = new THREE.AnimationMixer(inner), A: Dict = {}; for (const n of ['Walk', 'Idle', 'Gallop', 'Eating']) { const c = src.animations.find(a => a.name === n); if (c) A[n] = mixer.clipAction(c) }
  A.Walk.play(); mixer.update(Math.random()); g.userData = { mixer, A, inner, cur: A.Walk }; return g }
const wood = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: .9 }), wood2 = new THREE.MeshStandardMaterial({ color: 0x8a6a44, roughness: .9 }), tireM = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: .9 }), hubM = new THREE.MeshStandardMaterial({ color: 0x6a6a64, metalness: .6, roughness: .5 });
const orangeM = new THREE.MeshStandardMaterial({ color: 0xf08a1c, roughness: .6 }), orangeG = new THREE.SphereGeometry(.07, 8, 6), clothM = new THREE.MeshStandardMaterial({ color: 0x5a3a2a, roughness: 1 });
const bx = (g, w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o };
// بطيخ مقلّم + أقفاص فاكهة
let _mel; function melonTex() { if (_mel) return _mel; const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#3f7a2e'; x.fillRect(0, 0, 128, 64);
  for (let k = 0; k < 10; k++) { x.fillStyle = '#1f4a18'; x.beginPath(); x.moveTo(k * 13, 0); for (let y = 0; y <= 64; y += 8) x.lineTo(k * 13 + Math.sin(y * .3) * 2, y); x.lineTo(k * 13 + 6, 64); for (let y = 64; y >= 0; y -= 8) x.lineTo(k * 13 + 6 + Math.sin(y * .3) * 2, y); x.fill() }
  _mel = new THREE.CanvasTexture(c); _mel.colorSpace = THREE.SRGBColorSpace; return _mel }
const melonG = new THREE.SphereGeometry(.17, 14, 10), melonM = new THREE.MeshStandardMaterial({ map: melonTex(), roughness: .45 }), crateM = new THREE.MeshStandardMaterial({ color: 0xa8814f, roughness: .9 });
const fruitMs = [0xf08a1c, 0xe8c21c, 0xc8261c, 0x7ab03a].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .55 }));
export function buildCart(kind) {
  const g = new THREE.Group(), animal = makeAnimal(kind === 'horse' ? 'horse' : 'donkey'), people = [], beast = kind === 'horse' ? 'horse' : 'donkey';
  // العربية الخشب على كاوتشين عربية
  bx(g, 1.35, .1, 1.9, wood, 0, .78, .4); for (const s of [-1, 1]) bx(g, .06, .16, 1.9, wood2, s * .66, .9, .4); bx(g, 1.35, .16, .06, wood2, 0, .9, 1.33);
  for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.TorusGeometry(.32, .12, 8, 18), tireM); t.rotation.y = Math.PI / 2; t.position.set(s * .78, .42, .55); t.castShadow = true; g.add(t);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .2, 12).rotateZ(Math.PI / 2), hubM); h.position.set(s * .78, .42, .55); g.add(h);
    const sh = bx(g, .07, .07, 2.0, wood, s * .42, .82, -1.4); sh.rotation.x = -.08 }
  bx(g, 1.2, .04, .6, clothM, 0, .85, -.25);
  animal.position.set(0, 0, kind === 'horse' ? -2.6 : -2.2); g.add(animal);
  const ppl = (look, kindP = 'man') => { const p = makePerson(kindP, look); g.add(p); people.push(p); return p };
  const drv = ppl({ top: pick(['#e8e6df', '#d9cfc0', '#9b8a6a']), bottom: pick(['#2d3340', '#3a4a6b']) }); drv.userData.pose = 'sitcart'; drv.userData.reins = 1; drv.position.set(0, .82, -.35);
  // الكارو شايلة فاكهة بس (من غير ركاب): الحمار شايل بطيخ، الحصان شايل أقفاص فاكهة
  const cargo0 = g.children.length;
  if (kind === 'horse') { for (let i = 0; i < 6; i++) { const cr = bx(g, .5, .3, .45, crateM, (i % 2 - .5) * .56, .99 + Math.floor(i / 4) * .31, .05 + (i % 3) * .5); for (let k = 0; k < 6; k++) { const o = new THREE.Mesh(orangeG, pick(fruitMs)); o.position.set(cr.position.x + rnd(-.18, .18), cr.position.y + .17, cr.position.z + rnd(-.15, .15)); g.add(o) } } }
  let walker = null;
  if (kind === 'donkey') { for (let i = 0; i < 16; i++) { const o = new THREE.Mesh(melonG, melonM); o.scale.set(1, .85, 1.25); o.rotation.y = rnd(0, 3); o.position.set(((i % 4) - 1.5) * .3, 1.0 + Math.floor(i / 8) * .26, -.15 + (Math.floor(i / 4) % 2) * .55 + (i >= 8 ? .25 : 0)); o.castShadow = true; g.add(o) } }
  { const cg = g.children.slice(cargo0).filter((o: any) => o.isMesh && !o.isSkinnedMesh); if (cg.length > 1) mergeCargo(g, cg) }
  if (kind === 'donkey') {
    drv.visible = false; walker = ppl({ top: pick(['#b7a27c', '#9aa3a8', '#d9d2c0']), bottom: '#b7a27c' }); walker.position.set(.95, 0, -1.6); setAnim(walker, 'walk', .8) }
  g.userData = { animal, people, walker, L: kind === 'horse' ? 5 : 4.4, W: 1.6 };
  g.userData.update = (dt, v, near) => { const a = animal.userData; const want = v > .2 ? a.A.Walk : a.A.Idle; if (a.cur !== want) { want.reset().play(); a.cur.crossFadeTo(want, .3, false); a.cur = want } want.timeScale = v > .2 ? clamp(v / 1.6, .5, 1.6) : 1;
    if (near) { a.mixer.update(dt); for (const p of people) { if (p === walker) setAnim(p, v > .2 ? 'walk' : 'idle', clamp(v / 1.3, .5, 1.4)); updPerson(p, dt) } } };
  return g }
// شحات (واقف أو قاعد جنب الحيطة ومعاه كوباية)
const cupG = new THREE.CylinderGeometry(.045, .04, .1, 12, 1, true), cupM = new THREE.MeshStandardMaterial({ color: 0xb8b8b4, metalness: .8, roughness: .35, side: THREE.DoubleSide });
export function makeBeggar() { const p = makePerson('man', { top: pick(['#6b5a44', '#5a4a3a', '#7a6a50']), bottom: pick(['#4a4036', '#5a5040']), skin: pick(['#8d5a3b', '#9c6a48']), hair: pick(['#6e6a66', '#8a8680']) });
  p.userData.beg = 1; if (Math.random() < .55) p.userData.pose = 'sit'; const cup = new THREE.Mesh(cupG, cupM); cup.castShadow = true; p.userData.cup = cup; return p }
const _v = new THREE.Vector3();
export function updBeggar(p, dt) { updPerson(p, dt); const u = p.userData; u.bones.hand.getWorldPosition(_v); u.cup.position.copy(_v); u.cup.position.y -= .02 }
// موتوسيكل (صيني رخيص) عليه سواق، وساعات راكب ورا
const motoMats = { body: [0xb01818, 0x1a1a1a, 0x1d3f8a, 0x6a6a6a].map(c => new THREE.MeshStandardMaterial({ color: c, metalness: .5, roughness: .35 })), chrome: new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 1, roughness: .2 }), dark: new THREE.MeshStandardMaterial({ color: 0x151515, roughness: .7 }), seat: new THREE.MeshStandardMaterial({ color: 0x222020, roughness: .6 }) };
export function buildMoto() {
  const g = new THREE.Group(), bm = pick(motoMats.body), wheels = [];
  for (const z of [-.68, .62]) { const w = new THREE.Group(); w.position.set(0, .3, z); g.add(w); wheels.push(w);
    const t = new THREE.Mesh(new THREE.TorusGeometry(.25, .065, 10, 24), tireM); t.rotation.y = Math.PI / 2; t.castShadow = true; w.add(t);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, .06, 16).rotateZ(Math.PI / 2), motoMats.chrome); w.add(r);
    for (let k = 0; k < 6; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.012, .36, .012), motoMats.dark); sp.rotation.x = k * Math.PI / 6; w.add(sp) } }
  const fork = bx(g, .05, .62, .05, motoMats.chrome, 0, .58, -.58); fork.rotation.x = -.35;
  bx(g, .12, .12, 1.0, bm, 0, .58, 0).rotation.x = .12;                       // الشاسيه
  const tank = new THREE.Mesh(new THREE.SphereGeometry(.18, 14, 10), bm); tank.scale.set(.85, .7, 1.4); tank.position.set(0, .82, -.22); tank.castShadow = true; g.add(tank);
  bx(g, .26, .09, .62, motoMats.seat, 0, .86, .25);
  bx(g, .26, .28, .32, motoMats.dark, 0, .45, .02);                           // الماتور
  const ex = new THREE.Mesh(new THREE.CylinderGeometry(.04, .05, .7, 10).rotateX(Math.PI / 2), motoMats.chrome); ex.position.set(.16, .35, .35); g.add(ex);
  bx(g, .7, .03, .03, motoMats.chrome, 0, 1.05, -.62);                        // الجادون
  const hl = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .07, 16).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xfff1c0, emissiveIntensity: .4 })); hl.position.set(0, .92, -.74); g.add(hl);
  bx(g, .12, .06, .04, new THREE.MeshStandardMaterial({ color: 0xb01818, emissive: 0x600000 }), 0, .8, .62);
  bx(g, .3, .04, .5, bm, 0, .62, .62).rotation.x = -.2;                       // الرفرف الوراني
  const people = [], rider = makePerson('man', { top: pick(['#2b2b2b', '#5a6e8a', '#e8e6df', '#8a2a20']), bottom: pick(['#2d3340', '#3a4a6b', '#4a4036']) });
  rider.userData.pose = 'sitcart'; rider.userData.reins = 1; rider.position.set(0, .76, .12); g.add(rider); people.push(rider);
  if (Math.random() < .35) { const p2 = makePerson(Math.random() < .4 ? 'woman' : 'man', {}); p2.userData.pose = 'sitcart'; p2.position.set(0, .8, .5); g.add(p2); people.push(p2) }
  const sh = new THREE.Mesh(blobGeo, shadowMat); sh.scale.set(.5, 1, 1.3); sh.position.y = .02; g.add(sh);
  g.userData = { L: 1.9, W: .8, people, update: (dt, v, near) => { for (const w of wheels) w.rotation.x -= v * dt / .3; if (near) for (const p of people) updPerson(p, dt) } };
  return g }
