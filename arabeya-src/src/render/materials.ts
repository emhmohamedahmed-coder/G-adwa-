// ================= الخامات المشتركة (اتعملت مرة واحدة وكل حاجة بتستخدمها) =================
import * as THREE from 'three';

const loader = new THREE.TextureLoader();
const base = import.meta.env.BASE_URL + 'assets/tex/';
let anisotropy = 4;
export const setAnisotropy = (a: number) => { anisotropy = a; };

function tex(name: string, rx = 1, ry = 1, color = true): THREE.Texture {
  const t = loader.load(base + name);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = anisotropy;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = true): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = anisotropy;
  return t;
}

/** واجهة دور واحد بشباك وشيش (اللون بييجي من ألوان الرؤوس) */
function facadeTexture() {
  return canvasTex(128, 128, (g) => {
    g.fillStyle = '#f2ece0'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(90,70,40,${Math.random() * 0.06})`; g.fillRect(Math.random() * 128, Math.random() * 128, 3, 3); }
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 118, 128, 10);           // سقف الدور
    g.fillStyle = '#3a2c20'; g.fillRect(30, 26, 68, 66);                    // فتحة الشباك
    g.fillStyle = '#6d8a96'; g.fillRect(36, 32, 56, 54);                    // الإزاز
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(38, 34, 20, 50);
    g.fillStyle = '#5b3b22'; g.fillRect(36, 32, 14, 54); g.fillRect(78, 32, 14, 54); // الشيش
    g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 34; y < 86; y += 5) { g.fillRect(36, y, 14, 2); g.fillRect(78, y, 14, 2); }
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(26, 92, 76, 5);               // البلكونة
  });
}

/** شباك منوّر بالليل */
function facadeNightTexture() {
  return canvasTex(128, 128, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#ffcf7a'; g.fillRect(50, 32, 28, 54);
  });
}

/** الرصيف الأبيض والأسود المشهور */
function curbTexture() {
  return canvasTex(64, 16, (g) => {
    g.fillStyle = '#f3f1ea'; g.fillRect(0, 0, 64, 16);
    g.fillStyle = '#1c1c1c'; g.fillRect(0, 0, 32, 16);
  });
}

function laneTexture() {
  return canvasTex(16, 64, (g) => { g.fillStyle = '#e8e4d6'; g.fillRect(0, 0, 16, 34); });
}

export interface Materials {
  road: THREE.MeshStandardMaterial;
  walk: THREE.MeshStandardMaterial;
  curb: THREE.MeshStandardMaterial;
  lane: THREE.MeshStandardMaterial;
  facade: THREE.MeshStandardMaterial;
  shutter: THREE.MeshStandardMaterial;
  brick: THREE.MeshStandardMaterial;
  plain: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial;
  rust: THREE.MeshStandardMaterial;
  lamp: THREE.MeshStandardMaterial;
  leaf: THREE.MeshStandardMaterial;
  trunk: THREE.MeshStandardMaterial;
  ground: THREE.MeshStandardMaterial;
}

let M: Materials | null = null;

export function materials(highQuality: boolean): Materials {
  if (M) return M;
  const nor = (n: string, rx: number, ry: number) => (highQuality ? tex(n, rx, ry, false) : null);
  const road = new THREE.MeshStandardMaterial({ map: tex('asphalt_02_diff.jpg', 2, 6), normalMap: nor('asphalt_02_nor_gl.jpg', 2, 6), roughness: 0.92, color: 0xc4beb2 });
  const walk = new THREE.MeshStandardMaterial({ map: tex('brick_pavement_diff.jpg', 1, 1), normalMap: nor('brick_pavement_nor_gl.jpg', 1, 1), roughness: 0.9, color: 0xd8cbb2 });
  const facade = new THREE.MeshStandardMaterial({ map: facadeTexture(), vertexColors: true, roughness: 0.95,
    emissiveMap: facadeNightTexture(), emissive: new THREE.Color(0xffc070), emissiveIntensity: 0 });
  const shutter = new THREE.MeshStandardMaterial({ map: tex('painted_metal_shutter_diff.jpg', 1, 1), vertexColors: true, roughness: 0.75, metalness: 0 });
  const brick = new THREE.MeshStandardMaterial({ color: 0xb4583a, roughness: 0.95, vertexColors: true });
  const brickMap = canvasTex(128, 64, (g) => {
    g.fillStyle = '#c9b7a0'; g.fillRect(0, 0, 128, 64);
    for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) {
      g.fillStyle = `hsl(${12 + Math.random() * 8},${45 + Math.random() * 15}%,${38 + Math.random() * 10}%)`;
      g.fillRect(x * 32 + (y % 2) * 16 + 1, y * 8 + 1, 30, 6);
    }
  });
  brick.map = brickMap;
  const rust = new THREE.MeshStandardMaterial({ map: tex('rusty_corrugated_iron_diff.jpg', 1, 1), roughness: 0.8, metalness: 0.4, side: THREE.DoubleSide });
  M = {
    road, walk, facade, shutter, brick, rust,
    curb: new THREE.MeshStandardMaterial({ map: curbTexture(), roughness: 0.8 }),
    lane: new THREE.MeshStandardMaterial({ map: laneTexture(), transparent: true, alphaTest: 0.5, roughness: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    plain: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x5c6166, roughness: 0.5, metalness: 0.6 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xfff4d0, emissive: new THREE.Color(0xffd890), emissiveIntensity: 0 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x4f7a3a, roughness: 0.9, flatShading: true }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x6b4f33, roughness: 1 }),
    ground: new THREE.MeshStandardMaterial({ color: 0xbfae8a, roughness: 1 }),
  };
  // خامات البلكونة/الحيطة متكررة حسب المتر
  M.lane.map!.repeat.set(1, 1);
  return M;
}

/** تحديث الخامات اللي بتنوّر بالليل */
export function setNightMaterials(night: number): void {
  if (!M) return;
  M.lamp.emissiveIntensity = night > 0.5 ? 2.2 : 0;
  M.facade.emissiveIntensity = night * 0.9;
}

// ------------- لافتات المحلات بالعربي -------------
const signCache = new Map<string, THREE.CanvasTexture>();
export function signTexture(text: string, bg: string, fg: string): THREE.CanvasTexture {
  const key = text + bg + fg;
  const hit = signCache.get(key);
  if (hit) return hit;
  const t = canvasTex(512, 128, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 512, 128);
    g.strokeStyle = fg; g.globalAlpha = 0.5; g.lineWidth = 6; g.strokeRect(8, 8, 496, 112); g.globalAlpha = 1;
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
    let size = 70;
    do { g.font = `${size}px Lalezar, Cairo, Tahoma, sans-serif`; size -= 4; } while (g.measureText(text).width > 470 && size > 20);
    g.fillText(text, 256, 70);
  }, false);
  signCache.set(key, t);
  return t;
}
