// ================= الرسم: إضاءة وظلال وسما وخامات =================
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// انحناء الطريق والطلعات (الملفات والكباري): بنثني العالم قدام الكاميرا في الشيدر
export const CURVE = { x: { value: 0 }, y: { value: 0 }, z: { value: 0 } };
THREE.ShaderChunk.common = 'uniform float uCurveX; uniform float uCurveY; uniform float uCurveZ;\n' + THREE.ShaderChunk.common;
THREE.ShaderChunk.project_vertex = THREE.ShaderChunk.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;',
  'vec4 cwp = modelMatrix * mvPosition; float cdz = min(0.0, cwp.z - uCurveZ); cwp.x += uCurveX * cdz * cdz; cwp.y += uCurveY * cdz * cdz; mvPosition = viewMatrix * cwp;');
THREE.Material.prototype.onBeforeCompile = function (sh) { sh.uniforms.uCurveX = CURVE.x; sh.uniforms.uCurveY = CURVE.y; sh.uniforms.uCurveZ = CURVE.z };
export const isTouch = matchMedia('(pointer:coarse)').matches;
// الجودة: 2 عالية (كمبيوتر)، 1 متوسطة (موبايل)
export let QUALITY = (() => { try { const q = localStorage.getItem('ta3bana_q'); if (q) return +q } catch (e) {} return isTouch ? 1 : 2 })();
export function setQuality(q) { QUALITY = q; try { localStorage.setItem('ta3bana_q', q) } catch (e) {} location.reload() }

export const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector('#cv'), antialias: QUALITY >= 1, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, QUALITY >= 2 ? 1.75 : QUALITY >= 1 ? 1.35 : 1));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = QUALITY >= 1; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

export const scene = new THREE.Scene();
export const cam = new THREE.PerspectiveCamera(58, 1, .1, 600);

// انعكاسات (عشان الطلا والإزاز والكروم يلمعوا)
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
scene.environmentIntensity = .55;

// سما حقيقية مع شمس العصر والغبار
const sky = new Sky(); sky.scale.setScalar(4000); scene.add(sky);
const su = sky.material.uniforms; su.turbidity.value = 9; su.rayleigh.value = 1.6; su.mieCoefficient.value = .012; su.mieDirectionalG.value = .86;
const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(55), THREE.MathUtils.degToRad(-105));
su.sunPosition.value.copy(sunDir);
scene.fog = new THREE.Fog(0xd8c9ae, 60, 330);

export const hemi = new THREE.HemisphereLight(0xdfe8f5, 0x8a7a62, .9); scene.add(hemi);
export const sun = new THREE.DirectionalLight(0xffe4bf, 3.1);
sun.castShadow = true; const SM = QUALITY >= 2 ? 2048 : 1024; sun.shadow.mapSize.set(SM, SM);
const sc = sun.shadow.camera; sc.left = -38; sc.right = 38; sc.top = 38; sc.bottom = -38; sc.near = 1; sc.far = 220;
sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; scene.add(sun); scene.add(sun.target);
export function sunFollow(x, z) { sun.target.position.set(x, 0, z - 12); sun.position.set(x + sunDir.x * 120, sunDir.y * 120, z - 12 + sunDir.z * 120); }

export function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 70 : 56; cam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
export function draw() { renderer.render(scene, cam) }

// ---------- خامات حقيقية (Poly Haven CC0) ----------
const TL = new THREE.TextureLoader(), texCache = {};
export function tex(name, rep = [1, 1], srgb = false) {
  const k = name + rep;
  if (texCache[k]) return texCache[k];
  const t = TL.load('assets/tex/' + name + '.jpg'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  t.anisotropy = QUALITY >= 2 ? 8 : 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return texCache[k] = t;
}
export function pbr(base, rep, color = 0xffffff, extra = {}) {
  return new THREE.MeshStandardMaterial({ map: tex(base + '_diff', rep, true), normalMap: tex(base + '_nor_gl', rep), roughnessMap: tex(base + '_rough', rep), color, ...extra });
}
export const loadTexturesReady = () => new Promise(r => { THREE.DefaultLoadingManager.onLoad = r; setTimeout(r, 8000) });
