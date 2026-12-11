// ================= الرسم: إضاءة وظلال وسما وخامات =================
import * as THREE from 'three';
import type { Dict } from './types';
import { Sky } from 'three/addons/objects/Sky.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

// انحناء الطريق والطلعات (الملفات والكباري): بنثني العالم قدام الكاميرا في الشيدر
export const CURVE = { x: { value: 0 }, y: { value: 0 }, z: { value: 0 } };
if (!THREE.ShaderChunk.common.includes('uCurveX')) {
  THREE.ShaderChunk.common = 'uniform float uCurveX; uniform float uCurveY; uniform float uCurveZ;\n' + THREE.ShaderChunk.common;
  THREE.ShaderChunk.project_vertex = THREE.ShaderChunk.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;',
    'vec4 cwp = modelMatrix * mvPosition; float cdz = min(0.0, cwp.z - uCurveZ); cwp.x += uCurveX * cdz * cdz; cwp.y += uCurveY * cdz * cdz; mvPosition = viewMatrix * cwp;');
}
if (!(THREE.Material.prototype.onBeforeCompile as any).__arabeyaCurve) {
  const prevCompile = THREE.Material.prototype.onBeforeCompile;
  function curveCompile(sh) {
    if (prevCompile && prevCompile !== curveCompile) prevCompile.call(this, sh);
    sh.uniforms.uCurveX = CURVE.x; sh.uniforms.uCurveY = CURVE.y; sh.uniforms.uCurveZ = CURVE.z;
    // شيدرات three الداخلية (تحويل الـ HDRI والخلفية) مش بتعمل include للـ common، فنعرّف المتغيرات ليها
    if (!sh.vertexShader.includes('#include <common>') && !sh.vertexShader.includes('uCurveX;')) sh.vertexShader = 'uniform float uCurveX; uniform float uCurveY; uniform float uCurveZ;\n' + sh.vertexShader;
  }
  (curveCompile as any).__arabeyaCurve = 1;
  THREE.Material.prototype.onBeforeCompile = curveCompile;
}
export const isTouch = matchMedia('(pointer:coarse)').matches;
// الجودة: 2 عالية (كمبيوتر)، 1 متوسطة (موبايل)
export let QUALITY = (() => { try { const q = localStorage.getItem('ta3bana_q'); if (q) return +q } catch (e) {} return isTouch ? 1 : 2 })();
export function setQuality(q) { QUALITY = q; try { localStorage.setItem('ta3bana_q', q) } catch (e) {} location.reload() }

export const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector('#cv'), antialias: QUALITY >= 1, powerPreference: 'high-performance' });
export const DPR_MAX = Math.min(devicePixelRatio, QUALITY >= 2 ? 1.6 : QUALITY >= 1 ? (isTouch ? 1.1 : 1.35) : .9);
renderer.setPixelRatio(DPR_MAX);
// دقة متغيرة: لو الفريمات قلّت، بنقلل الدقة لوحدنا (أرخص حاجة تفرّق في الموبايل)، ولما ترجع كويسة نعليها
let _ft = 1 / 60, _acc = 0, _dpr = DPR_MAX;
export function adaptRes(dt) { _ft = _ft * .95 + Math.min(dt, .1) * .05; _acc += dt; if (_acc < 1.2) return; _acc = 0;
  let nd = _dpr; if (_ft > 1 / 34) nd = Math.max(.6, _dpr * .85); else if (_ft < 1 / 52) nd = Math.min(DPR_MAX, _dpr * 1.08);
  if (Math.abs(nd - _dpr) > .02) { _dpr = nd; renderer.setPixelRatio(nd); renderer.setSize(innerWidth, innerHeight, false); dispatchEvent(new Event('resize')) } }
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = QUALITY >= 1; renderer.shadowMap.type = QUALITY >= 2 ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;

export const scene = new THREE.Scene();
export const cam = new THREE.PerspectiveCamera(58, 1, .1, QUALITY >= 2 ? 600 : 380);

// انعكاسات (عشان الطلا والإزاز والكروم يلمعوا)
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
scene.environmentIntensity = .55;
// V11: إضاءة وسما حقيقية (HDRI من Poly Haven): الانعكاسات والضوء المحيط من سما حقيقية، والخلفية صورة سما بجد
let skyBG: THREE.Texture = null;
new RGBELoader().load('assets/sky/sky_1k.hdr', (t) => { t.mapping = THREE.EquirectangularReflectionMapping; const env = pmrem.fromEquirectangular(t).texture; scene.environment = env; t.dispose(); atmoKey = '' });
new THREE.TextureLoader().load('assets/sky/sky_bg.jpg', (t) => { t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; skyBG = t; atmoKey = '' });

// سما حقيقية مع شمس العصر والغبار
// جو V9: سما سادة نضيفة وشبورة دافية (بدل شيدر السما) — الـ Sky لسه موجود بس مستخبي
const sky = new Sky(); sky.scale.setScalar(4000); sky.visible = false; scene.add(sky);
const SKY_DAY = new THREE.Color(0xbfd8ec), SKY_DUSK = new THREE.Color(0xe8a06a), SKY_NIGHT = new THREE.Color(0x0d1424);
scene.background = SKY_DAY.clone();
const su = sky.material.uniforms; su.turbidity.value = 10; su.rayleigh.value = 1.9; su.mieCoefficient.value = .015; su.mieDirectionalG.value = .86;
const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(40), THREE.MathUtils.degToRad(-62));
su.sunPosition.value.copy(sunDir);
scene.fog = new THREE.Fog(0xe8dcc0, 60, 260);

export const hemi = new THREE.HemisphereLight(0xdfeeff, 0x8a7350, 1.1); scene.add(hemi);
export const sun = new THREE.DirectionalLight(0xfff1d6, 2.4);
sun.castShadow = true; const SM = QUALITY >= 2 ? 2048 : 1024; sun.shadow.mapSize.set(SM, SM);
const sc = sun.shadow.camera; sc.left = -38; sc.right = 38; sc.top = 38; sc.bottom = -38; sc.near = 1; sc.far = 220;
sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; scene.add(sun); scene.add(sun.target);
export function sunFollow(x, z) { sun.target.position.set(x, 0, z - 12); sun.position.set(x + sunDir.x * 120, sunDir.y * 120, z - 12 + sunDir.z * 120); }

export function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 70 : 56; cam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
// الفلتر السينمائي القديم كان بيطفّي الصورة مع نسخة الثري دي الحالية، فالرسم مباشر والنغمة من الـ tone mapping
// جودة عالية: ظل الزوايا (AO) — بيتحمّل بس على العالية عشان مايهنّجش الموبايل
let composer = null;
if (QUALITY >= 2) Promise.all([import('three/addons/postprocessing/EffectComposer.js'), import('three/addons/postprocessing/OutputPass.js'), import('n8ao')]).then(([{ EffectComposer }, { OutputPass }, { N8AOPass }]) => {
  const c = new EffectComposer(renderer), ao = new N8AOPass(scene, cam, innerWidth, innerHeight);
  Object.assign(ao.configuration, { aoRadius: 1.6, distanceFalloff: .6, intensity: 1.6, halfRes: true, gammaCorrection: false, screenSpaceRadius: false, color: new THREE.Color(0x1c140c) }); ao.setQualityMode('Performance');
  c.addPass(ao); c.addPass(new OutputPass()); const rs = () => { c.setPixelRatio(renderer.getPixelRatio()); c.setSize(innerWidth, innerHeight) }; addEventListener('resize', rs); rs(); composer = c }).catch(e => console.warn('AO off', e));
export function draw() { if (composer) composer.render(); else renderer.render(scene, cam) }

// ---------- خامات حقيقية (Poly Haven CC0) ----------
const TL = new THREE.TextureLoader(), texCache = {};
export function tex(name, rep = [1, 1], srgb = false) {
  const k = name + rep;
  if (texCache[k]) return texCache[k];
  const t = TL.load('assets/tex/' + name + '.jpg'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  t.anisotropy = QUALITY >= 2 ? 8 : 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return texCache[k] = t;
}
export function pbr(base, rep, color = 0xffffff, extra: Dict = {}) {
  return new THREE.MeshStandardMaterial({ map: tex(base + '_diff', rep, true), normalMap: tex(base + '_nor_gl', rep), roughnessMap: tex(base + '_rough', rep), color, ...extra });
}
export const loadTexturesReady = () => new Promise(r => { THREE.DefaultLoadingManager.onLoad = () => r(undefined); setTimeout(r, 8000) });

const fogDay = new THREE.Color(0xc9c6bd), fogNight = new THREE.Color(0x0b0f18), fogDust = new THREE.Color(0xc6a36c), fogMix = new THREE.Color();
let atmoKey = '', stars = null;
function makeStars() {
  const n = 420, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const th = Math.random() * Math.PI * 2, ph = Math.random() * Math.PI * 0.45, r = 220 + Math.random() * 40;
    pos[i * 3] = Math.cos(th) * Math.sin(ph) * r;
    pos[i * 3 + 1] = Math.cos(ph) * r * 0.55;
    pos[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * r;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: 0xfff6e0, size: 1.15, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
  stars = new THREE.Points(g, m); stars.frustumCulled = false; scene.add(stars);
}
export function setAtmosphere(night, dust = 0) {
  const key = night.toFixed(3) + ':' + dust.toFixed(2);
  if (key === atmoKey) return;
  atmoKey = key;
  const elev = 46 * (1 - night) - 10 * night;
  sunDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - elev), THREE.MathUtils.degToRad(-68 + night * 28));
  sky.material.uniforms.sunPosition.value.copy(sunDir);
  fogMix.copy(fogDay).lerp(fogNight, night);
  if (dust > 0) fogMix.lerp(fogDust, Math.min(1, dust * 0.88));
  const dusk = Math.max(0, 1 - Math.abs(night - 0.45) / 0.3);
  fogMix.lerp(SKY_DUSK, dusk * 0.3);
  scene.fog.color.copy(fogMix);
  if (skyBG && night < 0.97 && dust < 0.5) {
    scene.background = skyBG; scene.backgroundIntensity = Math.max(0.03, 1 - night * 1.05);
    scene.backgroundBlurriness = dust * 0.6;
  } else {
    if (!(scene.background instanceof THREE.Color)) scene.background = new THREE.Color();
    (scene.background as THREE.Color).copy(SKY_DAY).lerp(SKY_NIGHT, night).lerp(SKY_DUSK, dusk * 0.5);
    if (dust > 0) (scene.background as THREE.Color).lerp(fogDust, Math.min(1, dust * 0.8));
  }
  scene.environmentIntensity = 0.85 + (0.12 - 0.85) * night;
  (scene.fog as THREE.Fog).near = 60 + (28 - 60) * Math.max(night * 0.62, dust);
  (scene.fog as THREE.Fog).far = 260 + (170 - 260) * Math.max(night * 0.55, dust * 0.8);
  hemi.intensity = 1.15 + (0.5 - 1.15) * night;
  hemi.color.setHex(night > 0.5 ? 0x2a3650 : 0xdfeeff);
  hemi.groundColor.setHex(night > 0.5 ? 0x16110c : 0x8a7350);
  sun.intensity = 2.5 + (0.08 - 2.5) * night;
  sun.color.setHSL(0.1, 0.6, 0.9 + (0.55 - 0.9) * night);
  renderer.toneMappingExposure = (1.05 + (1.25 - 1.05) * night) * (1 - dust * 0.14);
  const su = sky.material.uniforms;
  su.turbidity.value = 10 + 10 * Math.max(night * 0.25, dust);
  su.rayleigh.value = 1.9 + (0.28 - 1.9) * night;
  su.mieCoefficient.value = 0.015 + dust * 0.045 + night * 0.008;
  if (!stars) makeStars();
  stars.visible = night > 0.32;
  stars.material.opacity = Math.max(0, Math.min(1, (night - 0.32) / 0.35));
}
export function starsFollow(x, z) { if (stars) stars.position.set(x, 30, z); }
