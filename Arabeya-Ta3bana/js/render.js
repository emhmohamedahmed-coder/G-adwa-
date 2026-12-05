// ================= الرسم: إضاءة وظلال وسما وخامات =================
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';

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
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.32;
renderer.shadowMap.enabled = QUALITY >= 1; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

export const scene = new THREE.Scene();
export const cam = new THREE.PerspectiveCamera(58, 1, .1, 600);

// انعكاسات (عشان الطلا والإزاز والكروم يلمعوا)
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
scene.environmentIntensity = .9;

// سما حقيقية مع شمس العصر والغبار
const sky = new Sky(); sky.scale.setScalar(4000); scene.add(sky);
const su = sky.material.uniforms; su.turbidity.value = 10; su.rayleigh.value = 1.9; su.mieCoefficient.value = .015; su.mieDirectionalG.value = .86;
const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(40), THREE.MathUtils.degToRad(-62));
su.sunPosition.value.copy(sunDir);
scene.fog = new THREE.Fog(0xd9c7a6, 70, 380);

export const hemi = new THREE.HemisphereLight(0xdfeaf8, 0x9a8468, 1.15); scene.add(hemi);
export const sun = new THREE.DirectionalLight(0xffd9a8, 3.6);
sun.castShadow = true; const SM = QUALITY >= 2 ? 2048 : 1024; sun.shadow.mapSize.set(SM, SM);
const sc = sun.shadow.camera; sc.left = -38; sc.right = 38; sc.top = 38; sc.bottom = -38; sc.near = 1; sc.far = 220;
sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; scene.add(sun); scene.add(sun.target);
export function sunFollow(x, z) { sun.target.position.set(x, 0, z - 12); sun.position.set(x + sunDir.x * 120, sunDir.y * 120, z - 12 + sunDir.z * 120); }

export function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 70 : 56; cam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
// ---------- معالجة الصورة: تلوين سينمائي + لمعة + تنعيم الحواف ----------
const Grade = { uniforms: { tDiffuse: { value: null }, res: { value: new THREE.Vector2(1, 1) }, sharp: { value: QUALITY >= 2 ? .35 : .2 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 res; uniform float sharp; varying vec2 vUv;
  void main(){ vec2 px = 1.0 / res; vec3 c = texture2D(tDiffuse, vUv).rgb;
    vec3 b = (texture2D(tDiffuse, vUv + vec2(px.x, 0.)).rgb + texture2D(tDiffuse, vUv - vec2(px.x, 0.)).rgb + texture2D(tDiffuse, vUv + vec2(0., px.y)).rgb + texture2D(tDiffuse, vUv - vec2(0., px.y)).rgb) * .25;
    c += (c - b) * sharp;                                   // حدة خفيفة
    float l = dot(c, vec3(.299, .587, .114));
    c = mix(vec3(l), c, 1.12);                              // تشبع
    c = (c - .5) * 1.03 + .52;                               // كونتراست
    c *= mix(vec3(.94, .97, 1.05), vec3(1.05, 1.0, .9), smoothstep(.15, .8, l)); // ضل مزرق ونور دافي
    vec2 q = vUv - .5; c *= 1.0 - dot(q, q) * .25;          // فينييت
    gl_FragColor = vec4(clamp(c, 0., 1.), 1.); }` };
let composer = null, gradeP = null;
if (QUALITY >= 1) {
  composer = new EffectComposer(renderer); const rp = new RenderPass(scene, cam); composer.addPass(rp);
  // ظل الزوايا والتلامس (Ambient Occlusion) — بيشيل إحساس المكعبات
  import('n8ao').then(({ N8AOPass }) => { const ao = new N8AOPass(scene, cam, innerWidth, innerHeight);
    Object.assign(ao.configuration, { aoRadius: 1.6, distanceFalloff: .6, intensity: QUALITY >= 2 ? 1.6 : 1.3, halfRes: QUALITY < 2, color: new THREE.Color(0x1c140c), screenSpaceRadius: false, gammaCorrection: false });
    ao.setQualityMode(QUALITY >= 2 ? 'Medium' : 'Performance'); composer.insertPass(ao, 0); composer.removePass(rp); resizeFX() }).catch(e => console.warn('AO off', e));
  if (QUALITY >= 2) composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), .22, .5, .92));
  composer.addPass(new OutputPass()); gradeP = new ShaderPass(Grade); composer.addPass(gradeP);
  if (QUALITY >= 2) composer.addPass(new SMAAPass(innerWidth, innerHeight));
}
function resizeFX() { if (!composer) return; const w = innerWidth, h = innerHeight, pr = renderer.getPixelRatio(); composer.setPixelRatio(pr); composer.setSize(w, h); gradeP.uniforms.res.value.set(w * pr, h * pr) }
addEventListener('resize', resizeFX); resizeFX();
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
export function pbr(base, rep, color = 0xffffff, extra = {}) {
  return new THREE.MeshStandardMaterial({ map: tex(base + '_diff', rep, true), normalMap: tex(base + '_nor_gl', rep), roughnessMap: tex(base + '_rough', rep), color, ...extra });
}
export const loadTexturesReady = () => new Promise(r => { THREE.DefaultLoadingManager.onLoad = r; setTimeout(r, 8000) });
