// ================= الشارع: عماير ومحلات وورش بخامات حقيقية =================
import * as THREE from 'three';
import type { Dict } from './types';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { scene, pbr, tex, QUALITY } from './render';
import { SEG, AHEAD, SHOP, OTHER } from './config';
import { buildVehicle, flatten } from './cars';
import { addProp, coveredCar } from './props';

const rnd = (a, b) => a + Math.random() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1)), pick = a => a[Math.floor(Math.random() * a.length)];

// ---------- الخامات ----------
const M: Dict = {};
const std = (k, o) => M[k] || (M[k] = new THREE.MeshStandardMaterial(o));
const WALLS = [0xe2cfa8, 0xd6b48c, 0xeadfc8, 0xc89a78, 0xd9d2c3, 0xe6c49a, 0xbfae95, 0xd8b090, 0xcdbfa6, 0xe0b8a0];
function wallMat() { return M.wall || (M.wall = pbr('painted_plaster_wall', [1, 1], 0xffffff, { vertexColors: true })) }
const fabric = () => M.fabric || (M.fabric = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide }));
const mats = {
  asphalt: () => M.asphalt || (M.asphalt = pbr('asphalt_02', [1, 1], 0xbdb6ab)),
  pave: () => M.pave || (M.pave = pbr('brick_pavement', [1, 1], 0xd8ccb4)),
  shutter: () => M.shutter || (M.shutter = pbr('painted_metal_shutter', [1, 1], 0xc9cdd0, { metalness: .5 })),
  iron: () => M.iron || (M.iron = pbr('rusty_corrugated_iron', [1, 1], 0xffffff, { metalness: .4 })),
  roof: () => std('roof', { color: 0x9e958a, roughness: .95 }),
  curb: () => M.curb || (M.curb = new THREE.MeshStandardMaterial({ map: stripeTex('#ece6d6', '#232120'), roughness: .8 })),
  median: () => M.median || (M.median = new THREE.MeshStandardMaterial({ map: stripeTex('#e8b400', '#1d1b19'), roughness: .8 })),
  medTop: () => std('medTop', { color: 0x8f8574, roughness: .95 }),
  line: () => M.line || (M.line = new THREE.MeshStandardMaterial({ map: lineTex(), transparent: true, depthWrite: false, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2 })),
  frame: () => std('frame', { color: 0xe8e2d4, roughness: .7 }),
  winGlass: () => std('winGlass', { color: 0x1d2328, roughness: .08, metalness: .6, envMapIntensity: 1.2 }),
  wood: () => std('wood', { color: 0x6b4a30, roughness: .8 }),
  woodG: () => std('woodG', { color: 0x3f5f45, roughness: .8 }),
  rail: () => std('rail', { color: 0x2e2c2a, roughness: .5, metalness: .6 }),
  slab: () => std('slab', { color: 0xbab2a2, roughness: .9 }),
  ac: () => std('ac', { color: 0xe4e4de, roughness: .6 }),
  dark: () => std('dark', { color: 0x1d1a17, roughness: .95 }),
  pole: () => std('pole', { color: 0x55534e, roughness: .6, metalness: .5 }),
  lamp: () => std('lamp', { color: 0xfff2c8, emissive: 0xffe6a8, emissiveIntensity: .25 }),
  trunk: () => std('trunk', { color: 0x5c4630, roughness: .95 }),
  leaf: () => M.leaf || (M.leaf = new THREE.MeshStandardMaterial({ color: 0x5d8a40, roughness: .9, map: leafTex(), bumpMap: leafTex(), bumpScale: 2.5 })),
  leaf2: () => M.leaf2 || (M.leaf2 = new THREE.MeshStandardMaterial({ color: 0x7a9a4a, roughness: .9, map: leafTex(), bumpMap: leafTex(), bumpScale: 2.5 })),
  tank: () => std('tank', { color: 0x232323, roughness: .6 }),
  trash: () => std('trash', { color: 0x4a4438, roughness: 1, flatShading: true }),
  bulb: () => std('bulb', { color: 0xfff1c4, emissive: 0xffe9b0, emissiveIntensity: 1.6 }),
  oily: () => std('oily', { color: 0x2c2925, roughness: .6, metalness: .2 }),
  bench: () => std('bench', { color: 0x5a3e28, roughness: .85 }),
  barrelB: () => std('barrelB', { color: 0x2a5aa8, roughness: .5, metalness: .3 }),
  barrelR: () => std('barrelR', { color: 0xa83228, roughness: .5, metalness: .3 }),
  tire: () => std('tireS', { color: 0x1a1a1a, roughness: .9 }),
  kiosk: () => std('kiosk', { color: 0x2f7a46, roughness: .6 }),
  awnR: () => std('awnR', { color: 0xc8352c, roughness: .8 }), awnG: () => std('awnG', { color: 0x2f7a46, roughness: .8 }), awnB: () => std('awnB', { color: 0x2a5aa8, roughness: .8 }), awnY: () => std('awnY', { color: 0xe0a91c, roughness: .8 }),
  cloth: i => std('cloth' + i, { color: [0xe8e6df, 0x8fb0cf, 0x9b3b32, 0xcbb994, 0x3d4a63, 0x7a4f5c][i], roughness: .9, side: THREE.DoubleSide }),
  wire: () => M.wire || (M.wire = new THREE.LineBasicMaterial({ color: 0x1a1a1a })),
  toolboard: () => M.tb || (M.tb = new THREE.MeshStandardMaterial({ map: toolTex(), roughness: .8 })),
  station: () => std('station', { color: 0xf0f0ec, roughness: .5 }), stationR: () => std('stationR', { color: 0xc8202a, roughness: .5 }),
};
function stripeTex(a, b) { const c = document.createElement('canvas'); c.width = 64; c.height = 16; const x = c.getContext('2d'); x.fillStyle = a; x.fillRect(0, 0, 64, 16); x.fillStyle = b; x.fillRect(0, 0, 32, 16);
  for (let i = 0; i < 80; i++) { x.fillStyle = `rgba(60,50,40,${Math.random() * .25})`; x.fillRect(Math.random() * 64, Math.random() * 16, 2, 2) }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t }
function lineTex() { const c = document.createElement('canvas'); c.width = 32; c.height = 128; const x = c.getContext('2d'); x.fillStyle = 'rgba(235,230,214,.9)'; x.fillRect(0, 0, 32, 52);
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 90; i++) x.fillRect(Math.random() * 32, Math.random() * 52, Math.random() * 6, Math.random() * 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t }
function toolTex() { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#6b5a44'; x.fillRect(0, 0, 256, 128);
  x.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 256; i += 10) x.fillRect(i, 0, 1, 128);
  const cols = ['#9aa0a6', '#c0392b', '#2a62a8', '#e0b030', '#7a7a7a', '#bbbbbb']; for (let i = 0; i < 26; i++) { x.fillStyle = pick(cols); x.fillRect(8 + i * 9.5, 14 + Math.random() * 20, 4, rnd(30, 80)) }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }
const signCache: Dict = {};
// لوجو لكل محل (مرسوم بالكود)
const LOGO_BY_WORD = [['كاوتش', 'tire'], ['بنشر', 'tire'], ['ميكانيكي', 'wrench'], ['ورشة', 'wrench'], ['صيانة', 'wrench'], ['كهرب', 'bolt'], ['بطاريات', 'bolt'], ['سمكر', 'hammer'], ['لحام', 'hammer'], ['بنزين', 'pump'],
  ['سوبر', 'cart'], ['كشري', 'bowl'], ['فول', 'bowl'], ['حلاق', 'scissors'], ['موبايل', 'phone'], ['صيدلية', 'cross'], ['عصير', 'glass'], ['مكوجي', 'iron'], ['أدوات', 'pot'], ['حلواني', 'cake'], ['مخبز', 'bread'], ['كشك', 'cart']];
function drawLogo(x, kind, cx, cy, r, fg, bg) {
  x.save(); x.fillStyle = fg; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.fillStyle = bg; x.strokeStyle = bg; x.lineWidth = r * .14; x.lineCap = 'round'; x.lineJoin = 'round'; x.translate(cx, cy); const s = r * .62;
  const P = (pts, close = true, fill = true) => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0] * s, p[1] * s) : x.moveTo(p[0] * s, p[1] * s)); if (close) x.closePath(); fill ? x.fill() : x.stroke() };
  switch (kind) {
    case 'tire': x.beginPath(); x.arc(0, 0, s, 0, 7); x.lineWidth = r * .26; x.stroke(); for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * Math.PI / 4); x.fillRect(-s * .1, -s * 1.08, s * .2, s * .25); x.restore() } x.beginPath(); x.arc(0, 0, s * .28, 0, 7); x.fill(); break;
    case 'wrench': x.rotate(-.8); x.fillRect(-s * .14, -s * .55, s * .28, s * 1.4); x.beginPath(); x.arc(0, -s * .7, s * .38, 0, 7); x.fill(); x.fillStyle = fg; x.fillRect(-s * .12, -s * 1.1, s * .24, s * .4); break;
    case 'bolt': P([[.15, -1], [-.55, .1], [-.05, .1], [-.2, 1], [.55, -.15], [.05, -.15]]); break;
    case 'hammer': x.rotate(-.6); x.fillRect(-s * .1, -s * .3, s * .2, s * 1.25); x.fillRect(-s * .6, -s * .7, s * 1.1, s * .4); break;
    case 'pump': x.fillRect(-s * .6, -s * .8, s * .8, s * 1.6); x.fillStyle = fg; x.fillRect(-s * .48, -s * .65, s * .56, s * .4); x.fillStyle = bg; P([[.2, -.4], [.6, -.2], [.6, .6]], false, false); break;
    case 'cart': P([[-.9, -.6], [-.6, -.6], [-.35, .35], [.7, .35], [.85, -.35], [-.5, -.35]], false, false); x.beginPath(); x.arc(-.25 * s, .65 * s, s * .14, 0, 7); x.arc(.55 * s, .65 * s, s * .14, 0, 7); x.fill(); break;
    case 'bowl': x.beginPath(); x.arc(0, -s * .05, s * .85, 0, Math.PI); x.fill(); x.fillRect(-s * .35, s * .75, s * .7, s * .15); for (const dx of [-.3, 0, .3]) { x.beginPath(); x.moveTo(dx * s, -s * .3); x.quadraticCurveTo((dx + .15) * s, -s * .6, dx * s, -s * .9); x.stroke() } break;
    case 'scissors': for (const a of [-.45, .45]) { x.save(); x.rotate(a); x.fillRect(-s * .07, -s, s * .14, s * 1.15); x.restore() } x.lineWidth = r * .12; for (const dx of [-.4, .4]) { x.beginPath(); x.arc(dx * s, s * .55, s * .26, 0, 7); x.stroke() } break;
    case 'phone': x.fillRect(-s * .45, -s * .9, s * .9, s * 1.8); x.fillStyle = fg; x.fillRect(-s * .32, -s * .7, s * .64, s * 1.2); x.beginPath(); x.arc(0, s * .7, s * .1, 0, 7); x.fill(); break;
    case 'cross': x.fillRect(-s * .28, -s * .85, s * .56, s * 1.7); x.fillRect(-s * .85, -s * .28, s * 1.7, s * .56); break;
    case 'glass': P([[-.55, -.8], [.55, -.8], [.38, .85], [-.38, .85]]); x.fillStyle = fg; x.fillRect(-s * .4, -s * .7, s * .8, s * .3); break;
    case 'iron': P([[-.9, .45], [.9, .45], [.7, -.15], [-.3, -.15]]); x.fillRect(-s * .3, -s * .6, s * .9, s * .18); break;
    case 'pot': x.fillRect(-s * .7, -s * .3, s * 1.4, s * .95); x.fillRect(-s * 1, -s * .4, s * 2, s * .14); x.fillRect(-s * .15, -s * .7, s * .3, s * .3); break;
    case 'cake': x.fillRect(-s * .8, 0, s * 1.6, s * .75); x.fillRect(-s * .55, -s * .5, s * 1.1, s * .5); x.fillRect(-s * .06, -s * .95, s * .12, s * .45); break;
    case 'bread': x.beginPath(); x.ellipse(0, 0, s * .95, s * .55, 0, 0, 7); x.fill(); x.strokeStyle = fg; for (const dx of [-.4, 0, .4]) { x.beginPath(); x.moveTo((dx - .1) * s, -s * .3); x.lineTo((dx + .1) * s, s * .3); x.stroke() } break;
    default: x.font = `${r}px Lalezar`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('★', 0, 0);
  }
  x.restore() }
function signMat(text, bg, fg) { const k = text + bg + fg; if (signCache[k]) return signCache[k];
  const lk = (LOGO_BY_WORD.find(([w]) => text.includes(w)) || [0, 'star'])[1];
  const c = document.createElement('canvas'); c.width = 768; c.height = 160; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 160); g.addColorStop(0, bg); g.addColorStop(1, shade(bg, -.18)); x.fillStyle = g; x.fillRect(0, 0, 768, 160);
  x.strokeStyle = fg; x.lineWidth = 8; x.strokeRect(12, 12, 744, 136); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; let s = 88;
  do { x.font = `${s}px Lalezar, Cairo, sans-serif`; s -= 4 } while (x.measureText(text).width > 560 && s > 28);
  x.shadowColor = 'rgba(0,0,0,.25)'; x.shadowOffsetY = 3; x.fillText(text, 430, 88); x.shadowColor = 'transparent';
  drawLogo(x, lk, 92, 80, 54, fg, bg);
  for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(60,40,20,${Math.random() * .15})`; x.fillRect(Math.random() * 768, Math.random() * 160, rnd(4, 40), rnd(1, 3)) }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return signCache[k] = new THREE.MeshStandardMaterial({ map: t, roughness: .55, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .08 }) }
function shade(hex, f) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; r = Math.max(0, Math.min(255, r * (1 + f))); g = Math.max(0, Math.min(255, g * (1 + f))); b = Math.max(0, Math.min(255, b * (1 + f))); return `rgb(${r | 0},${g | 0},${b | 0})` }

// ---------- تجميع الهندسة (عشان الأداء) ----------
class Batch {
  map: Map<any, any>; extra: any[];
  constructor() { this.map = new Map(); this.extra = [] }
  add(geo, mat, x = 0, y = 0, z = 0, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0, tint = 0xffffff) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (g.attributes.color) g.deleteAttribute('color');
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups(); const n = g.attributes.position.count, ca = new Float32Array(n * 3), tc = new THREE.Color(tint);
    for (let k = 0; k < n; k++) { ca[k * 3] = tc.r; ca[k * 3 + 1] = tc.g; ca[k * 3 + 2] = tc.b } g.setAttribute('color', new THREE.BufferAttribute(ca, 3));
    if (!this.map.has(mat)) this.map.set(mat, []); this.map.get(mat).push(g); return g }
  build(shadow = true) { const grp = new THREE.Group();
    this.map.forEach((list, mat) => { const g = mergeGeometries(list, false); list.forEach(x => x.dispose()); const o = new THREE.Mesh(g, mat); o.castShadow = shadow && mat !== mats.line() && mat !== mats.asphalt() && mat !== mats.pave() && !mat.transparent; o.receiveShadow = true; grp.add(o) });
    this.extra.forEach(o => grp.add(o)); return grp }
}
// صندوق بـ UV بالمتر (عشان الخامة ماتتمطش)
const boxCache = {};
function mbox(w, h, d, tile = 3) { const k = [w, h, d, tile].map(v => v.toFixed(2)).join(); if (boxCache[k]) return boxCache[k];
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); const su = nx > .5 ? d : w, sv = ny > .5 ? d : h; uv.setXY(i, uv.getX(i) * su / tile, uv.getY(i) * sv / tile) }
  if (Object.keys(boxCache).length > 400) for (const kk in boxCache) delete boxCache[kk];
  return boxCache[k] = g }
// شجر طبيعي: كورة ورق متكسّرة (مش بلورة) + خامة ورق
function foliageGeo() { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + .16 * Math.sin(v.x * 5.1 + v.y * 2.3) * Math.cos(v.z * 4.7 - v.y * 3.1) + .08 * Math.sin(v.x * 11 + v.z * 9); v.multiplyScalar(n); p.setXYZ(i, v.x, v.y * .9, v.z) }
  g.computeVertexNormals(); return g }
let _leafT = null;
function leafTex() { if (_leafT) return _leafT; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#6f8f4f'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const l = 22 + Math.random() * 38; x.fillStyle = `hsl(${88 + Math.random() * 28},${30 + Math.random() * 25}%,${l}%)`; x.beginPath(); x.ellipse(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 4, 1.2 + Math.random() * 2.2, Math.random() * 3, 0, 7); x.fill() }
  _leafT = new THREE.CanvasTexture(c); _leafT.colorSpace = THREE.SRGBColorSpace; _leafT.wrapS = _leafT.wrapT = THREE.RepeatWrapping; _leafT.repeat.set(2, 2); return _leafT }
const G = { foliage: foliageGeo(), box: new THREE.BoxGeometry(1, 1, 1), plane: new THREE.PlaneGeometry(1, 1), cyl: new THREE.CylinderGeometry(.5, .5, 1, 12), ico: new THREE.IcosahedronGeometry(1, 1), ico0: new THREE.IcosahedronGeometry(1, 0), tire: new THREE.TorusGeometry(.28, .11, 8, 16) };

// ---------- بناء قطعة شارع ----------
export const W: Dict = { segs: new Map(), genNext: -2, shops: [], bumps: [], holes: [], lastShop: {}, keepSeg: null, solids: [], blocks: [], bridges: [], radars: [], lights: [], nextLight: 6, nextBridge: ri(14, 22) };
// طلعة الكوبري: موجب قبل البداية، سالب قبل النهاية
W.onBridge = z => W.bridges.some(b => z < b.z0 + 2 && z > b.z1 - 2);
// نوع الشارع: مدينة أو طريق سريع (بالتبادل) — بيتحفظ عشان لو رجعت بيوتيرن تلاقي نفس النوع
W.kind = new Map(); W.uturns = []; W.foods = []; W.tunnels = [];
W.zoneOf = i => { const k = ((i % 34) + 34) % 34; return i > 8 && k >= 24 ? 'hw' : 'city' };
W.isHW = z => W.zoneOf(Math.floor(-z / SEG)) === 'hw';
W.noPed = z => W.onBridge(z) || W.isHW(z) || (W.inTunnel && W.inTunnel(z));
W.crosses = []; W.nextCross = 5; W.firstCross = null; W.squares = [];
const STREETS = ['شارع النصر', 'شارع الهرم', 'شارع فيصل', 'شارع الجيش', 'شارع شبرا', 'شارع الأزهر', 'شارع رمسيس', 'شارع قصر النيل', 'شارع البحر', 'شارع الجمهورية', 'شارع التحرير', 'شارع عباس العقاد', 'شارع مكرم عبيد', 'شارع جامعة الدول', 'شارع السودان', 'شارع المعز', 'شارع بورسعيد', 'شارع الثورة', 'شارع الملك فيصل', 'شارع ٢٦ يوليو'];
const SQUARES = ['ميدان التحرير', 'ميدان رمسيس', 'ميدان الجيزة', 'ميدان العتبة', 'ميدان السيدة زينب', 'ميدان الحسين', 'ميدان لبنان', 'ميدان المطرية'];
W.nextTunnel = 30;
W.inTunnel = z => W.tunnels.some(t => z < t.z0 - 3 && z > t.z1 + 3);
W.bridgeAt = pz => { for (const t of W.tunnels) { const a = pz - t.z0, e = pz - t.z1; if (a > -5 && a < 120) return -.0008; if (e > 0 && e < 120 && pz < t.z0) return .0008 } for (const b of W.bridges) { const a = pz - b.z0, e = pz - b.z1; if (a > -5 && a < 130) return .0009; if (e > 0 && e < 130 && pz < b.z0) return -.0009 } return 0 };
const jersey = (() => { const s = new THREE.Shape(); s.moveTo(-.3, 0); s.lineTo(-.28, .25); s.lineTo(-.08, .45); s.lineTo(-.08, .82); s.lineTo(.08, .82); s.lineTo(.08, .45); s.lineTo(.28, .25); s.lineTo(.3, 0); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: SEG, bevelEnabled: false }); g.translate(0, 0, -SEG / 2); return g })();
const AD = ['كوبري ٦ أكتوبر', 'المحور', 'الطريق الدائري', 'رمسيس', 'التحرير', 'مدينة نصر'];
function chooseShop(d) { let best = null, ov = 0; for (const k in SHOP) { const o = d - (W.lastShop[k] ?? -SHOP[k].gap * rnd(.3, .8)) - SHOP[k].gap; if (o > ov) { ov = o; best = k } } return best }

function windowAt(B, s, X, y, z, ww, wh, kind) {
  // برواز بارز حوالين فتحة غويطة: الإزاز لجوه والبرواز طالع لبره (بيعمل ضل حقيقي)
  const fd = .17, fw = .11, fx = X - s * fd / 2;
  B.add(G.box, mats.frame(), fx, y + wh / 2 + fw / 2, z, 0, fd, fw, ww + fw * 2);
  B.add(G.box, mats.frame(), fx, y - wh / 2 - fw / 2, z, 0, fd, fw, ww + fw * 2);
  for (const k of [-1, 1]) B.add(G.box, mats.frame(), fx, y, z + k * (ww / 2 + fw / 2), 0, fd, wh, fw);
  B.add(G.box, mats.dark(), X - s * .01, y, z, 0, .02, wh, ww);
  B.add(G.box, mats.winGlass(), X - s * .03, y, z, 0, .02, wh * .96, ww * .96);
  B.add(G.box, mats.frame(), X - s * .04, y, z, 0, .03, wh, .05);
  if (kind === 1) { for (const k of [-1, 1]) { const op = Math.random() < .3; B.add(G.box, Math.random() < .5 ? mats.wood() : mats.woodG(), op ? X - s * (fd + .02) : X - s * .07, y, op ? z + k * (ww * .75 + fw) : z + k * ww / 4, 0, op ? .04 : .04, wh, ww / 2 - .02) } }
  else if (kind === 2) { B.add(G.box, mats.wood(), X - s * .06, y + wh * .25, z, 0, .04, wh * .5, ww) }
  B.add(G.box, mats.slab(), X - s * .16, y - wh / 2 - fw - .03, z, 0, .32, .07, ww + .34);   // عتبة بارزة
  B.add(G.box, mats.slab(), X - s * .13, y + wh / 2 + fw + .06, z, 0, .26, .12, ww + .4);    // عتب فوق الشباك
  if (Math.random() < .55) B.add(G.plane, streakMat(), X - s * .005, y - wh / 2 - .75, z, -s * Math.PI / 2, ww * .9, 1.3, 1); // سيلان مية تحت الشباك
}
let _streak; function streakMat() { if (_streak) return _streak; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d');
  for (let k = 0; k < 26; k++) { const px = Math.random() * 64, gr = x.createLinearGradient(0, 0, 0, 40 + Math.random() * 88); gr.addColorStop(0, `rgba(45,35,25,${.15 + Math.random() * .25})`); gr.addColorStop(1, 'rgba(45,35,25,0)'); x.fillStyle = gr; x.fillRect(px, 0, 1 + Math.random() * 4, 128) }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return _streak = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3 }) }
let _grime, _stain;
function grimeMat() { if (_grime) return _grime; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, 'rgba(40,30,20,.7)'); gr.addColorStop(.35, 'rgba(40,30,20,.32)'); gr.addColorStop(1, 'rgba(40,30,20,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 128);
  for (let k = 0; k < 140; k++) { x.fillStyle = `rgba(30,22,14,${Math.random() * .25})`; x.fillRect(Math.random() * 64, 60 + Math.random() * 68, 1 + Math.random() * 3, 2 + Math.random() * 10) }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return _grime = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3 }) }
function stainMat() { if (_stain) return _stain; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  for (let k = 0; k < 9; k++) { const cx = 64 + (Math.random() - .5) * 50, cy = 64 + (Math.random() - .5) * 70, r = 12 + Math.random() * 30, gr = x.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, 'rgba(10,8,6,.5)'); gr.addColorStop(1, 'rgba(10,8,6,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128) }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return _stain = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .35, polygonOffset: true, polygonOffsetFactor: -3 }) }
// خامات إضافية: طوب أحمر (الأدوار اللي لسه ماتشطبتش)، وتندات مقلمة
let _brick, _awn = [];
function brickMat() { if (_brick) return _brick; const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#7a5a48'; x.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 16; r++) for (let k = 0; k < 9; k++) { const off = r % 2 ? 14 : 0, v = 120 + Math.random() * 50 | 0; x.fillStyle = `rgb(${v + 40},${v * .45 | 0},${v * .3 | 0})`; x.fillRect(k * 30 - off + 1, r * 16 + 1, 28, 14) }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return _brick = new THREE.MeshStandardMaterial({ map: t, roughness: .95 }) }
function awningMat() { if (_awn.length < 5) { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'), col = pick(['#d7263d', '#1d6fb0', '#2f8f4e', '#e8a21a', '#7a3b8f']);
    for (let k = 0; k < 8; k++) { x.fillStyle = k % 2 ? '#f4efe4' : col; x.fillRect(k * 16, 0, 16, 64) } x.fillStyle = 'rgba(0,0,0,.15)'; x.fillRect(0, 52, 128, 12);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshStandardMaterial({ map: t, roughness: .9, side: THREE.DoubleSide }); _awn.push(m); return m } return pick(_awn) }
// ===== حياة الشارع بمجسمات حقيقية: كراسي قهوة، صناديق، زبالة، علب كهربا =====
const CAFE = /كشري|فول|عصير|حلواني|مخبز/;
function wallStuff(B, s, X, cz, w) {
  const ry = -s * Math.PI / 2;
  if (Math.random() < .3) addProp(B, 'utility_box_01', X - s * .27, .2, cz + rnd(-w / 2 + .6, w / 2 - .6), ry, 1);
  if (Math.random() < .25) addProp(B, 'power_box_01', X - s * .02, 1.9, cz + rnd(-w / 2 + .5, w / 2 - .5), ry, 1);
}
function streetLife(B, s, X, cz, sw, name) {
  const ry = -s * Math.PI / 2;
  if (CAFE.test(name) && Math.random() < .75) {
    // ترابيزات وكراسي بلاستيك على الرصيف
    const n = ri(1, 2);
    for (let k = 0; k < n; k++) {
      const tx = s * 8.7, tz = cz + (n === 1 ? rnd(-.5, .5) : (k ? 1 : -1) * sw * .25);
      addProp(B, 'round_wooden_table_01', tx, .2, tz, rnd(0, 6), .62, .76);
      for (let c = 0; c < 3; c++) { const a = c * 2.1 + rnd(-.3, .3); addProp(B, 'plastic_monobloc_chair_01', tx + Math.cos(a) * .72, .2, tz + Math.sin(a) * .72, -a - Math.PI / 2 + rnd(-.3, .3), 1) }
    }
  } else if (Math.random() < .4) {
    // صناديق كرتون وخشب جنب باب المحل
    const bz = cz + rnd(-sw / 2 + .5, sw / 2 - .5), bx = X - s * .55;
    addProp(B, 'cardboard_box_01', bx, .2, bz, rnd(0, 3), 1.2);
    if (Math.random() < .6) addProp(B, 'cardboard_box_01', bx, .2 + .4, bz + rnd(-.05, .05), rnd(0, 3), 1.1);
    if (Math.random() < .5) addProp(B, 'wooden_crate_01', bx - s * .1, .2, bz + .75, ry, 1);
  }
  if (Math.random() < .2) addProp(B, 'barrel_03', X - s * .5, .2, cz + rnd(-sw / 2, sw / 2), rnd(0, 6), 1);
  wallStuff(B, s, X, cz, sw);
}
/** صناديق زبالة وأكياس على حرف الرصيف */
function curbTrash(B, s, z, y = .2, cx = 7.95) {
  if (Math.random() < .55) addProp(B, 'metal_trash_can', s * cx, y, z, Math.PI / 2 + (s < 0 ? Math.PI : 0), 1);
  const n = ri(0, 4); for (let k = 0; k < n; k++) addProp(B, 'trashbag', s * (cx + rnd(-.2, .35)), y, z + rnd(-1.6, 1.6), rnd(0, 6), rnd(.8, 1.15));
}
function buildBuilding(B, s, cz, w, i, type) {
  B.add(G.plane, grimeMat(), s * 10.47, .95, cz, -s * Math.PI / 2, w, 1.5, 1);
  const X = s * 10.5, d = 10, fl = ri(3, 8), h = fl * 3.1, ci = ri(0, WALLS.length - 1), wm = wallMat(), WT = WALLS[ci], bays = Math.max(2, Math.round(w / 3.2)), bw = w / bays, wk = ri(0, 2);
  const bay = type && type !== 'fuel';
  // ٣٥٪ من العمارات آخر دور أو دورين طوب أحمر من غير محارة وأعمدة خرسانة وحديد طالع — شكل مصري أصيل
  if (!bay && Math.random() < .35) { const nb = ri(1, 2), bh = nb * 3.1, bx = s * (10.5 + d / 2), conc = mats.slab();
    B.add(mbox(d, bh, w, 3), brickMat(), bx, h + bh / 2, cz);
    for (const k of [-1, 0, 1]) { B.add(G.box, conc, s * (10.5 - .05), h + bh / 2, cz + k * (w / 2 - .2), 0, .3, bh, .4); for (let q = 0; q < 3; q++) B.add(G.box, mats.rail(), s * (10.5 + .05 * q), h + bh + .6, cz + k * (w / 2 - .2) + (q - 1) * .08, 0, .025, 1.2, .025) }
    for (let f = 0; f < nb; f++) { B.add(G.box, conc, bx, h + f * 3.1 + 3.05, cz, 0, d + .1, .14, w + .1); for (let q = 0; q < Math.max(1, Math.floor(w / 3.4)); q++) B.add(G.box, mats.dark(), s * (10.5 - .02), h + f * 3.1 + 1.6, cz - w / 2 + 1.7 + q * 3.4, 0, .04, 1.5, 1.2) } }
  // الجسم (الدور الأرضي مفتوح لو ورشة)
  if (bay) {
    const D = 7.6, opw = Math.min(6.2, w - 1.6), pw = (w - opw) / 2, uh = h - 3.6;
    B.add(mbox(d, uh, w), wm, s * (10.5 + d / 2), 3.6 + uh / 2, cz, 0, 1, 1, 1, 0, 0, WT);
    for (const k of [-1, 1]) B.add(mbox(d, 3.6, pw), wm, s * (10.5 + d / 2), 1.8, cz + k * (opw / 2 + pw / 2), 0, 1, 1, 1, 0, 0, WT);
    B.add(mbox(d - D, 3.6, opw), wm, s * (10.5 + D + (d - D) / 2), 1.8, cz, 0, 1, 1, 1, 0, 0, WT);
    B.add(mbox(D, .08, opw, 2), mats.oily(), s * (10.5 + D / 2), .04, cz);
    B.add(G.box, mats.dark(), s * (10.5 + D / 2), 3.52, cz, 0, D, .15, opw);
    for (const k of [-1, 1]) B.add(mbox(D, 3.5, .06, 2), mats.slab(), s * (10.5 + D / 2), 1.75, cz + k * (opw / 2 - .03));
    B.add(G.plane, mats.toolboard(), s * (10.5 + D - .04), 1.7, cz, -s * Math.PI / 2, opw * .7, 1.4, 1);
    B.add(mbox(.8, .9, 2.2, 1), mats.bench(), s * (10.5 + D - .5), .45, cz - opw / 2 + 1.4);
    for (let k = 0; k < 2; k++) B.add(G.cyl, k ? mats.barrelR() : mats.barrelB(), s * (10.5 + D - .6), .45, cz + opw / 2 - .6 - k * .7, 0, .58, .9, .58);
    B.add(G.ico, mats.bulb(), s * (10.5 + D / 2), 3.0, cz, 0, .12, .14, .12);
    // معدات الورشة: رافعة عربيات بعمودين، كمبروسر، عربية عِدّة، أنابيب لحام، كرين ماتور، كريك تمساح، ولمبات نيون
    { const bx = s * (10.5 + D / 2), yel = std('liftY', { color: 0xe8b818, roughness: .45, metalness: .3 }), red = std('toolR', { color: 0xc0262a, roughness: .4, metalness: .3 }), gry = std('steelG', { color: 0x8a8f94, metalness: .8, roughness: .35 }), grn = std('gasG', { color: 0x2f6a3a, roughness: .4, metalness: .4 });
      for (const k of [-1, 1]) { B.add(G.box, yel, bx, 1.65, cz + k * 1.45, 0, .28, 3.3, .3); B.add(G.box, yel, bx, 3.28, cz + k * 1.45, 0, .5, .1, .5); B.add(G.box, gry, bx + s * .5, .2, cz + k * 1.05, 0, 1.0, .07, .12); B.add(G.box, gry, bx - s * .5, .2, cz + k * 1.05, 0, 1.0, .07, .12); B.add(G.box, red, bx, .35, cz + k * 1.62, 0, .3, .5, .12) }
      B.add(G.box, yel, bx, 3.4, cz, 0, .2, .2, 3.1);
      B.add(G.cyl, red, s * (10.5 + .9), .55, cz + opw / 2 - .55, 0, .45, .9, .45, 0, Math.PI / 2); B.add(G.box, gry, s * (10.5 + .9), .95, cz + opw / 2 - .55, 0, .3, .22, .3);   // كمبروسر
      B.add(G.box, red, s * (10.5 + D - 1.4), .55, cz + opw / 2 - .45, 0, .7, 1.1, .5); for (let q = 0; q < 4; q++) B.add(G.box, gry, s * (10.5 + D - 1.4 - .36), .22 + q * .25, cz + opw / 2 - .45, 0, .02, .03, .38); // عربية عِدّة بأدراج
      for (let q = 0; q < 2; q++) B.add(G.cyl, q ? grn : gry, s * (10.5 + D - .35), .7, cz - opw / 2 + .35 + q * .38, 0, .3, 1.4, .3);              // أنابيب لحام
      if (type === 'mech') { B.add(G.box, yel, s * (10.5 + D - 2.6), 1.2, cz - opw / 2 + .5, 0, .14, 2.4, .14); B.add(G.box, yel, s * (10.5 + D - 3.3), 2.35, cz - opw / 2 + .5, 0, 1.5, .12, .12); B.add(G.box, gry, s * (10.5 + D - 2.6), .08, cz - opw / 2 + .5, 0, 1.2, .1, .5) } // كرين ماتور
      if (type === 'tire') { B.add(G.box, std('tcB', { color: 0x1f4f9a, roughness: .5 }), s * (10.5 + D - 2.4), .5, cz - opw / 2 + .6, 0, .7, 1, .7); B.add(G.cyl, gry, s * (10.5 + D - 2.4), 1.05, cz - opw / 2 + .6, 0, .55, .08, .55) } // ماكينة فك كاوتش
      B.add(G.box, red, s * (10.5 + 2.2), .12, cz - opw / 2 + .4, 0, .3, .16, 1.1); // كريك تمساح
      for (const k of [-1, 1]) B.add(G.box, std('neon', { color: 0xffffff, emissive: 0xf4fbff, emissiveIntensity: 1.6 }), bx, 3.42, cz + k * 1.1, 0, 2.4, .05, .08) }
    if (type === 'tire') for (let k = 0; k < 8; k++) B.add(G.tire, mats.tire(), s * (10.5 + .7), .12 + (k % 4) * .23, cz - opw / 2 + .55 + Math.floor(k / 4) * .75, 0, 1, 1, 1, Math.PI / 2);
    if (type === 'elec') for (let k = 0; k < 4; k++) B.add(G.box, mats.dark(), s * (10.5 + D - 1.3), .13 + k * .25, cz + opw / 2 - .4, 0, .35, .24, .5);
    // رولّا فوق الفتحة
    B.add(mbox(.15, .55, opw, 1.5), mats.shutter(), X - s * .07, 3.32, cz);
    // يافطة
    const nm = pick(SHOP[type].names); const sg = new THREE.Mesh(G.plane, signMat(nm, SHOP[type].bg, SHOP[type].fg)); sg.scale.set(opw + .4, 1.0, 1); sg.position.set(X - s * .22, 4.15, cz); sg.rotation.y = -s * Math.PI / 2; B.extra.push(sg);
    B.add(G.box, mats.dark(), X - s * .12, 4.15, cz, 0, .15, 1.1, opw + .55);
    B.add(mbox(3.4, .06, opw + .6, 3), mats.asphalt(), X - s * 1.65, .2, cz); // مدخل الورشة من غير رصيف
    W.shops.push({ type, z: cz, name: nm, seg: i, bay: { x: s * (10.5 + D * .52), D, bw: opw } });
  } else {
    B.add(mbox(d, h, w), wm, s * (10.5 + d / 2), h / 2, cz, 0, 1, 1, 1, 0, 0, WT);
    // دور أرضي: محل أو باب عمارة
    if (Math.random() < .78) { const o = pick(OTHER), sw = w * .82; if (Math.random() < .7) B.add(G.box, awningMat(), X - s * .65, 2.92, cz, 0, 1.2, .03, sw * .96, 0, s * .38); // تندة if (s === 1 && /كشري|فول|سوبر|عصير|مخبز|حلواني/.test(o[0])) W.foods.push({ z: cz, kind: /كشري/.test(o[0]) ? 'koshary' : /فول/.test(o[0]) ? 'foul' : 'shop', name: o[0], seg: i });
      B.add(G.box, mats.dark(), X - s * .03, 1.4, cz, 0, .1, 2.8, sw);
      const op = rnd(.3, 1); B.add(mbox(.14, 2.8 * (1 - op) + .4, sw, 1.5), mats.shutter(), X - s * .08, 2.8 - (2.8 * (1 - op)) / 2, cz);
      const sg = new THREE.Mesh(G.plane, signMat(o[0], o[1], o[2])); sg.scale.set(sw * .98, .95, 1); sg.position.set(X - s * .2, 3.4, cz); sg.rotation.y = -s * Math.PI / 2; B.extra.push(sg);
      B.add(G.box, mats.dark(), X - s * .11, 3.4, cz, 0, .14, 1.05, sw + .1);
      if (Math.random() < .55) B.add(G.box, fabric(), X - s * .75, 2.95, cz, 0, 1.4, .05, sw, 0, s * -.25, pick([0xc8352c, 0x2f7a46, 0x2a5aa8, 0xe0a91c]));
      // بضاعة على الرصيف
      if (Math.random() < .4) for (let k = 0; k < 3; k++) { const bx = X - s * rnd(.7, 1.3), bz = cz + rnd(-sw / 2 + .4, sw / 2 - .4), fc = pick([0xe07a1f, 0x6a9a2a, 0xc8322a, 0xe8c840]);
        if (!addProp(B, 'wooden_crate_01', bx, .2, bz, Math.PI / 2 + rnd(-.15, .15), .75, .9)) B.add(mbox(.55, .32, .42, 1), mats.bench(), bx, .36, bz); for (let q = 0; q < 6; q++) B.add(G.ico, fabric(), bx + rnd(-.16, .16), .55, bz + rnd(-.2, .2), 0, .085, .085, .085, 0, 0, fc) }
      streetLife(B, s, X, cz, sw, o[0]);
    } else { wallStuff(B, s, X, cz, w); B.add(G.box, mats.wood(), X - s * .04, 1.25, cz + rnd(-w / 4, w / 4), 0, .1, 2.5, 1.3); B.add(G.box, mats.frame(), X - s * .03, 2.6, cz, 0, .1, .2, w * .9) }
  }
  // الأدوار: شبابيك وبلكونات وتكييفات وغسيل
  for (let f = 1; f < fl; f++) { const y = f * 3.1 + 1.55;
    for (let b = 0; b < bays; b++) { const z = cz - w / 2 + bw * (b + .5);
      if (Math.random() < .28 && b % 2 === 0) { // بلكونة
        B.add(G.box, mats.slab(), X - s * .6, y - 1.45, z, 0, 1.2, .14, bw * .9);
        for (let k = 0; k < 7; k++) B.add(G.box, mats.rail(), X - s * 1.15, y - .95, z - bw * .42 + k * bw * .14, 0, .04, .9, .04);
        B.add(G.box, mats.rail(), X - s * 1.15, y - .52, z, 0, .05, .05, bw * .9);
        B.add(G.box, mats.wood(), X - s * .06, y - .25, z, 0, .1, 2.2, 1.0);
        if (Math.random() < .5) for (let k = 0; k < 4; k++) B.add(G.plane, fabric(), X - s * 1.2, y - .35, z - .8 + k * .45, -s * Math.PI / 2, .38, rnd(.35, .6), 1, 0, 0, pick([0xe8e6df, 0x8fb0cf, 0x9b3b32, 0xcbb994, 0x3d4a63, 0x7a4f5c]));
      } else windowAt(B, s, X, y, z, 1.25, 1.35, wk === 0 ? 1 : wk === 1 ? 2 : (Math.random() < .5 ? 1 : 0));
      if (Math.random() < .22) { B.add(mbox(.55, .42, .8, 1), mats.ac(), X - s * .3, y - 1.0, z + .75); }
    } }
  // كرانيش بين الأدوار + عواميد على الأطراف + كورنيش السطح
  const trim = shade('#' + new THREE.Color(WT).getHexString(), -.14), trimC = new THREE.Color(trim).getHex();
  for (let f = 1; f < fl; f++) B.add(mbox(.16, .16, w + .1, 1), wm, X - s * .08, f * 3.1 - .05, cz, 0, 1, 1, 1, 0, 0, trimC);
  for (const k of [-1, 1]) B.add(mbox(.14, h - 3.6, .42, 1), wm, X - s * .07, 3.6 + (h - 3.6) / 2, cz + k * (w / 2 - .21), 0, 1, 1, 1, 0, 0, trimC);
  B.add(mbox(.4, .28, w + .3, 1), wm, X - s * .2, h + .12, cz, 0, 1, 1, 1, 0, 0, trimC); B.add(mbox(.3, .1, w + .2, 1), mats.slab(), X - s * .15, h - .07, cz);
  // دش على بلكونات/شبابيك
  if (Math.random() < .5) { const dy = rnd(1, fl - 1) * 3.1 + 2.6; B.add(G.cyl, mats.ac(), X - s * .5, dy, cz + rnd(-w / 3, w / 3), 0, .7, .05, .7, 0, s * 1.2) }
  // السطح: خزانات ودِش وعواميد خرسانة
  B.add(G.box, mats.slab(), s * (10.5 + d / 2), h + .5, cz - w / 2 + .1, 0, d, 1, .2); B.add(G.box, mats.slab(), s * (10.5 + .1), h + .5, cz, 0, .2, 1, w);
  for (let q = 0; q < ri(1, 3); q++) B.add(G.cyl, mats.tank(), s * rnd(12, 19), h + .7, cz + rnd(-w / 2 + 1, w / 2 - 1), 0, 1, 1.3, 1);
  if (Math.random() < .6) for (const zz of [cz - w / 2 + .4, cz + w / 2 - .4]) B.add(G.box, mats.slab(), s * 10.9, h + .9, zz, 0, .25, rnd(1, 1.8), .25);
  if (Math.random() < .5) { B.add(G.cyl, mats.ac(), s * rnd(12, 18), h + .9, cz + rnd(-2, 2), 0, .9, .06, .9, 0, .5) }
  if (Math.random() < .3) B.add(mbox(2.5, .05, 3, 2), mats.iron(), s * rnd(13, 17), h + 1.6, cz + rnd(-2, 2), 0, 1, 1, 1, .1);
}
function buildBridgeSeg(i, B, z0, zc) {
  for (const s of [1, -1]) {
    B.add(jersey, mats.slab(), s * 7.45, 0, zc);
    addWall(i, s * 11.6, zc, 4.48, SEG / 2, 'wall');
    for (const lz of [z0 - 10, z0 - 30]) { B.add(G.cyl, mats.pole(), s * 7.6, 3.6, lz, 0, .14, 6.2, .14); B.add(G.box, mats.pole(), s * 6.9, 6.6, lz, 0, 1.4, .08, .08); B.add(G.box, mats.lamp(), s * 6.25, 6.53, lz, 0, .45, .12, .28) }
    // المدينة تحت الكوبري
    for (let k = 0; k < 5; k++) { const h = rnd(3, 7.5), w = rnd(7, 13), x = s * rnd(17, 45), z = zc + rnd(-16, 16); B.add(mbox(w, h, w), wallMat(), x, h / 2 - 9, z, 0, 1, 1, 1, 0, 0, pick(WALLS)); B.add(G.box, mats.tank(), x + rnd(-2, 2), h - 8.6, z + rnd(-2, 2), 0, 1, .8, 1) }
    B.add(mbox(60, .4, SEG, 4), mats.medTop(), s * 37, -9.2, zc);
    for (const pz of [z0 - 4, z0 - 24]) B.add(G.box, mats.slab(), s * 4, -4.6, pz, 0, 1.4, 8.8, 1.4);
    if (Math.random() < .5) { const tz = zc + rnd(-15, 15); for (let k = 0; k < 4; k++) B.add(G.foliage, mats.leaf(), s * rnd(12, 16), rnd(-7, -5.5), tz + rnd(-2, 2), 0, rnd(1.5, 2.5), rnd(1, 1.6), rnd(1.5, 2.5)) }
  }
  B.add(mbox(14.4, 1.2, SEG, 3), mats.slab(), 0, -.65, zc);
  // عواميد تحت الكوبري (زي المونوريل): عمود في النص وكابولي عريض شايل البلاطة
  for (const pz of [z0 - 10, z0 - 30]) { B.add(G.box, mats.slab(), 0, -5.2, pz, 0, 2.2, 8.6, 1.8); B.add(G.box, mats.slab(), 0, -1.5, pz, 0, 12, 1.1, 2.2); B.add(G.box, mats.slab(), 0, -9.1, pz, 0, 3.4, .6, 3) }
  // يافطة السرعة ٦٠ أول الكوبري، والرادار في نصه
  if (i === W.nextBridge) speedSign(B, z0 - 6);
  if (i === W.nextBridge + 1) { const rz = zc; W.radars.push({ z: rz, done: 0 });
    B.add(G.cyl, mats.pole(), 7.2, 2.6, rz, 0, .16, 5.2, .16); B.add(G.box, mats.pole(), 6.7, 5.1, rz, 0, 1.1, .1, .1);
    B.add(G.box, std('radarBox', { color: 0xdedcd4, roughness: .5 }), 6.2, 4.85, rz, 0, .45, .4, .7); B.add(G.box, mats.dark(), 6.2, 4.85, rz + .36, 0, .3, .26, .04);
    B.add(G.box, std('radarStripe', { color: 0xe8b400 }), 6.2, 5.07, rz, 0, .46, .06, .71);
    const sg = new THREE.Mesh(G.plane, signMat('رادار', '#1d4fa0', '#ffffff')); sg.scale.set(1.6, .55, 1); sg.position.set(7.2, 3.3, rz + .2); B.extra.push(sg) }
}
// إشارة مرور: عمود على الجنبين + لمبات (خامات منفصلة عشان تنور وتطفي) + خط وقوف + كاميرا مراقبة
const LAMP = { r: [0xff2a1a, 0x3a0a08], y: [0xffb400, 0x3a2a00], g: [0x2aff6a, 0x063a14] };
function trafficLight(B, _, z, i) {
  const L = { z, seg: i, off: Math.random() * 18, mats: [] };
  for (const s of [1, -1]) { const lz = s > 0 ? z : z - 12;
    B.add(G.cyl, mats.pole(), s * 7.15, 2.6, lz, 0, .14, 5.2, .14); B.add(G.box, mats.pole(), s * 5.6, 5.1, lz, 0, 3.2, .1, .1);
    const head = new THREE.Group(); head.position.set(s * 4.4, 4.55, lz); head.rotation.y = s > 0 ? 0 : Math.PI;
    const box = new THREE.Mesh(G.box, std('tlBox', { color: 0x1a1a1a, roughness: .6 })); box.scale.set(.42, 1.15, .3); head.add(box);
    const ls: Dict = {};
    for (const [k, y] of [['r', .36], ['y', 0], ['g', -.36]] as any[]) { const m = new THREE.MeshStandardMaterial({ color: LAMP[k][1], emissive: LAMP[k][1], emissiveIntensity: 1 }); const l = new THREE.Mesh(new THREE.CircleGeometry(.13, 16), m); l.position.set(0, y, .16); head.add(l); ls[k] = m;
      const vis = new THREE.Mesh(G.box, std('tlVisor', { color: 0x111111 })); vis.scale.set(.32, .04, .18); vis.position.set(0, y + .15, .24); head.add(vis) }
    L.mats.push(ls); B.extra.push(head);
    B.add(G.box, mats.line(), s * 3.7, .013, lz, 0, 4.2, .01, .4);   // خط الوقوف
    // كاميرا مراقبة على العمود
    B.add(G.box, std('cctv', { color: 0xe8e8e4, roughness: .4 }), s * 6.9, 5.45, lz + .2, 0, .22, .2, .5); B.add(G.box, mats.dark(), s * 6.9, 5.45, lz - .06, 0, .14, .12, .04);
  }
  for (let k = -6; k <= 6; k++) B.add(G.box, std('zebra', { color: 0xeeeae0, roughness: .8 }), k * 1.1, .012, z - 2.2, 0, .55, .01, 2.6);
  W.lights.push(L);
}
export function lightState(L, t) { const c = (t + L.off) % 19; return c < 9 ? 'g' : c < 11.5 ? 'y' : 'r' }
export function lightPaint(L, st) { for (const ls of L.mats) for (const k of ['r', 'y', 'g']) { const on = k === st, m = ls[k]; m.color.setHex(LAMP[k][on ? 0 : 1]); m.emissive.setHex(LAMP[k][on ? 0 : 1]); m.emissiveIntensity = on ? 2.4 : .6 } }
function speedSign(B, z) { B.add(G.cyl, mats.pole(), 7.2, 1.5, z, 0, .08, 3, .08);
  const s = new THREE.Mesh(new THREE.CircleGeometry(.5, 32), new THREE.MeshBasicMaterial({ map: limitTex() })); s.position.set(7.2, 3.2, z + .06); B.extra.push(s) }
let _lim; function limitTex() { if (_lim) return _lim; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.strokeStyle = '#d0201a'; x.lineWidth = 14; x.beginPath(); x.arc(64, 64, 55, 0, 7); x.stroke();
  x.fillStyle = '#111'; x.font = 'bold 54px Cairo, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('٦٠', 64, 68);
  _lim = new THREE.CanvasTexture(c); _lim.colorSpace = THREE.SRGBColorSpace; return _lim }
function curbPieces(zHi, zLo, gaps) {
  const gs = gaps.map(g => ({ hi: Math.min(zHi, g.hi), lo: Math.max(zLo, g.lo) })).filter(g => g.hi - g.lo > .2).sort((a, b) => b.hi - a.hi);
  const out = []; let z = zHi;
  for (const g of gs) { if (z - g.hi > .4) out.push({ z: (z + g.hi) / 2, len: z - g.hi }); z = Math.min(z, g.lo) }
  if (z - zLo > .4) out.push({ z: (z + zLo) / 2, len: z - zLo });
  return out;
}
function addWall(seg, x, z, hx, hz, kind) { W.blocks.push({ seg, x, z, hx, hz, kind }) }
function buildOverpass(B, zc, seg) {
  const dz = zc + rnd(-10, 10), y = 7.2;
  B.add(mbox(34, 1.1, 9, 3), mats.slab(), 0, y, dz); for (const s of [-1, 1]) B.add(G.box, mats.slab(), 0, y + .9, dz + s * 4.3, 0, 34, .8, .3);
  // الأعمدة على الرصيف، وعمود النص جوّه الجزيرة مش في وش العربيات
  for (const x of [-8.8, 8.8]) for (const zs of [-1, 1]) B.add(G.cyl, mats.slab(), x, y / 2, dz + zs * 2.6, 0, .8, y, .8);
  const open = W.uturns.find(u => u.seg === seg);
  for (const zs of [-1, 1]) { const z = dz + zs * 2.6; if (open && Math.abs(z - open.z) < open.half + .8) continue; B.add(G.cyl, mats.slab(), 0, y / 2, z, 0, .5, y, .5) }
  for (const s of [-1, 1]) { const sg = new THREE.Mesh(G.plane, signMat(pick(AD), '#1f5f3a', '#ffffff')); sg.scale.set(7, 1.0, 1); sg.position.set(rnd(-3, 3), y - .1, dz + s * 4.62); if (s < 0) sg.rotation.y = Math.PI; B.extra.push(sg) }
}
// قالب جاهز للعربيات المركونة (بنبني ١٢ مرة بس ونستنسخ) — بيشيل التهنيج وانت ماشي
const PARK = [];
function parkedTpl() { if (PARK.length < 12) { const src = buildVehicle(pick(['fiat', 'lada', 'peugeot', 'shahin', 'lanos'])); const t = { m: flatten(src), u: src.userData }; PARK.push(t); return t } return pick(PARK) }
function buildSeg(i) {
  const B = new Batch(), z0 = -i * SEG, zc = z0 - SEG / 2;
  let kd = W.kind.get(i);
  if (W.mode === 'alley') { if (!kd) { kd = { cx: i === W.firstCross || (i > 1 && i >= W.nextCross), fresh: 1 }; if (kd.cx && i !== W.firstCross) W.nextCross = i + ri(5, 8); W.kind.set(i, kd) }
    buildAlleySeg(i, B, z0, zc, kd); const grp = B.build(QUALITY >= 1); grp.traverse((o: any) => { if (o.isMesh) o.frustumCulled = false }); scene.add(grp); return grp }
  if (!kd) { const br = i >= W.nextBridge && i < W.nextBridge + 3, hw0 = W.zoneOf(i) === 'hw', tn = !br && !hw0 && i >= W.nextTunnel && i < W.nextTunnel + 3;
    if (i === W.nextTunnel && tn) W.tunnels.push({ z0, z1: z0 - 3 * SEG }); if (i === W.nextTunnel + 2 && tn) W.nextTunnel = i + ri(28, 40); if (!tn && i === W.nextTunnel) W.nextTunnel++;
    let cx = !br && !tn && !hw0 && (i === W.firstCross || (i >= W.nextCross && i > 1)); if (cx && i !== W.firstCross) W.nextCross = i + ri(7, 12);
    kd = { br, tn, cx, sq: cx && i !== W.firstCross && Math.random() < .3, hw: !br && !tn && !cx && hw0, ut: !tn && !cx && i > 2 && i % 6 === 3, fresh: 1 }; W.kind.set(i, kd);
    if (i === W.nextBridge) W.bridges.push({ z0, z1: z0 - 3 * SEG }); if (i === W.nextBridge + 2) W.nextBridge = i + ri(16, 26) } else kd.fresh = 0;
  const isBridge = kd.br, isHW = kd.hw, isTun = kd.tn, isX = kd.cx;
  // الأسفلت والرصيف والجزيرة
  const road = mbox(14.4, .1, SEG, 4); B.add(road, mats.asphalt(), 0, -.05, zc);
  if ((kd.ut || isX) && !isBridge && !kd.sq) { const gap = 14, part = (SEG - gap) / 2; for (const k of [-1, 1]) { const pz = zc + k * (gap / 2 + part / 2); B.add(mbox(.8, .24, part, 1.2), mats.median(), 0, .12, pz); B.add(G.box, mats.medTop(), 0, .245, pz, 0, .7, .01, part); addWall(i, 0, pz, .4, part / 2, 'median') }
    if (!W.uturns.some(u => u.seg === i)) W.uturns.push({ z: zc, half: gap / 2 - 1.2, seg: i });
    if (!isX) { const us = new THREE.Mesh(G.plane, signMat('يوتيرن ↩', '#1d4fa0', '#ffffff')); us.scale.set(1.6, .5, 1); us.position.set(.5, 1.6, zc + gap / 2 + 1); B.extra.push(us); B.add(G.cyl, mats.pole(), .5, .7, zc + gap / 2 + .95, 0, .06, 1.4, .06) } }
  else if (!kd.sq) { B.add(mbox(.8, .24, SEG, 1.2), mats.median(), 0, .12, zc); B.add(G.box, mats.medTop(), 0, .245, zc, 0, .7, .01, SEG); addWall(i, 0, zc, .4, SEG / 2, 'median') }
  for (const x of [-3.7, 3.7]) { const l = new THREE.PlaneGeometry(.16, SEG); const uv = l.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, uv.getY(k) * SEG / 6); B.add(l, mats.line(), x, .012, zc, 0, 1, 1, 1, -Math.PI / 2) }
  if (!isBridge && !isHW && !isTun && !isX && kd.fresh && i >= W.nextLight) { W.nextLight = i + ri(9, 15); trafficLight(B, grpExtra => 0, z0 - 6, i) }
  if (isBridge) buildBridgeSeg(i, B, z0, zc);
  else if (isHW) buildHighwaySeg(i, B, z0, zc);
  else if (isTun) buildTunnelSeg(i, B, z0, zc);
  else if (isX) buildCrossSeg(i, B, z0, zc, kd);
  // (اتشالت الكباري اللي فوق الشارع بعواميد في النص)
  if (!isBridge && !isHW && !isTun && !isX) {
    const plans = [];
    for (const s of [1, -1]) {
      const items = []; let zz = z0;
      while (zz > z0 - SEG + 3) {
        let w = Math.min(rnd(8, 13), zz - (z0 - SEG)); const dist = -(zz - w / 2); let type = null;
        if (s === 1 && i >= 0 && kd.fresh) type = chooseShop(dist);
        if (type && type !== 'fuel' && w < 8.5) { w = Math.min(9.5, zz - (z0 - SEG)); if (w < 8.5) type = null }
        const czb = zz - w / 2; zz -= w;
        if (type) W.lastShop[type] = dist;
        items.push({ w, cz: czb, type });
      }
      plans.push({ s, items });
    }
    const gaps = [];
    for (const { s, items } of plans) for (const it of items) {
      if (it.type && it.type !== 'fuel') { const opw = Math.min(6.2, it.w - 1.6); gaps.push({ s, hi: it.cz + opw / 2, lo: it.cz - opw / 2 }) }
      else if (it.type === 'fuel') gaps.push({ s, hi: it.cz + (it.w - .6) / 2, lo: it.cz - (it.w - .6) / 2 });
    }
    const inGap = (s, z) => gaps.some(g => g.s === s && z < g.hi && z > g.lo);
    for (const { s, items } of plans) {
      for (const p of curbPieces(z0, z0 - SEG, gaps.filter(g => g.s === s))) {
        B.add(mbox(.28, .22, p.len, 1.2), mats.curb(), s * 7.34, .11, p.z);
        addWall(i, s * 9.67, p.z, 2.53, p.len / 2, 'curb');
      }
      B.add(mbox(2.9, .2, SEG, 1.6), mats.pave(), s * 8.95, .1, zc); if (i >= 0 && Math.random() < .35) curbTrash(B, s, zc + rnd(-14, 14));
      for (const lz of [z0 - 8, z0 - 28]) { B.add(G.cyl, mats.pole(), s * 7.75, 2.9, lz, 0, .14, 5.8, .14); B.add(G.box, mats.pole(), s * 7.05, 5.75, lz, 0, 1.5, .08, .08); B.add(G.box, mats.lamp(), s * 6.4, 5.68, lz, 0, .45, .12, .28) }
      const wg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(s * 7.75, 5.6, z0 - 8), new THREE.Vector3(s * 7.75, 5.1, z0 - 18), new THREE.Vector3(s * 7.75, 5.6, z0 - 28), new THREE.Vector3(s * 7.75, 5.1, z0 - 38), new THREE.Vector3(s * 7.75, 5.6, z0 - 48)]);
      B.extra.push(new THREE.Line(wg, mats.wire()));
      if (Math.random() < .55) { let tz = zc + rnd(-15, 15); if (inGap(s, tz)) tz = zc + (tz > zc ? 16 : -16); if (!inGap(s, tz)) { B.add(G.cyl, mats.trunk(), s * 8.2, 1.1, tz, 0, .22, 2.2, .22);
        for (let k = 0; k < 5; k++) B.add(G.foliage, k % 2 ? mats.leaf() : mats.leaf2(), s * (8.2 + rnd(-.7, .7)), 2.6 + rnd(0, 1), tz + rnd(-.7, .7), Math.random() * 3, rnd(.7, 1.1), rnd(.6, .9), rnd(.7, 1.1)) } }
      if (Math.random() < .3) for (let k = 0; k < ri(3, 6); k++) { const tz = zc + rnd(-18, 18); if (!inGap(s, tz) && !addProp(B, 'trashbag', s * rnd(7.7, 8.5), .2, tz, Math.random() * 6, rnd(.8, 1.2))) B.add(G.ico0, mats.trash(), s * rnd(7.7, 8.5), .2, tz, Math.random() * 3, rnd(.25, .45), rnd(.15, .3), rnd(.25, .45)) }
      for (const it of items) { if (it.type === 'fuel') { buildStation(B, s, it.cz, it.w, i); continue } buildBuilding(B, s, it.cz, it.w, i, it.type) }
      if (s === 1 && Math.random() < .3) { let kz = zc + rnd(-12, 12); if (!inGap(1, kz)) { B.add(mbox(1.5, 2.1, 1.8, 1), mats.kiosk(), 8.9, 1.15, kz); W.foods.push({ z: kz, kind: 'kiosk', name: 'الكشك', seg: i }); B.add(mbox(1.9, .06, 2.2, 1.5), mats.iron(), 8.6, 2.25, kz, 0, 1, 1, 1, 0, -.15);
        const ks = new THREE.Mesh(G.plane, signMat('كشك', '#ffc928', '#25170c')); ks.scale.set(.9, .35, 1); ks.position.set(8.12, 1.85, kz - .2); ks.rotation.y = -Math.PI / 2; B.extra.push(ks) } }
    }
  }
  if (i > 0 && !isHW && !isBridge && !isTun && !isX && Math.random() < .28) { const fz = zc + rnd(-14, 14); // عربية فول بشمسية
    B.add(mbox(1.7, .9, .9, 1), std('foulCart', { color: 0x2b6cb0, roughness: .6 }), 8.75, .75, fz); B.add(G.cyl, mats.iron(), 8.75, 1.32, fz - .2, 0, .32, .3, .32); B.add(G.cyl, mats.iron(), 8.75, 1.3, fz + .25, 0, .25, .25, .25);
    for (const k of [-1, 1]) B.add(G.tire, mats.tire(), 8.75 + k * .55, .3, fz, 0, .8, .8, .8, Math.PI / 2); B.add(G.cyl, mats.pole(), 9.3, 1.8, fz, 0, .04, 2.2, .04); B.add(G.cyl, std('umb', { color: 0xd7263d, roughness: .7 }), 9.3, 2.9, fz, 0, 1.6, .1, 1.6);
    const fs = new THREE.Mesh(G.plane, signMat('فول وطعمية', '#f4e8cd', '#25170c')); fs.scale.set(1.5, .4, 1); fs.position.set(8.28, 1.5, fz); fs.rotation.y = -Math.PI / 2; B.extra.push(fs); W.foods.push({ z: fz, kind: 'foul', name: 'عربية الفول', seg: i }) }
  if (!isBridge && !isTun) { for (let k = 0; k < ri(1, 3); k++) B.add(G.cyl, mats.iron(), pick([-3.7, -1.6, 1.6, 3.7]) + rnd(-.4, .4), .013, zc + rnd(-18, 18), 0, .55, .01, .55); // بلاعات
    for (let k = 0; k < ri(0, 2); k++) B.add(G.box, std('patch', { color: 0x2c2b2a, roughness: .9 }), rnd(-6, 6), .011, zc + rnd(-18, 18), rnd(0, 3), rnd(1, 2.6), .005, rnd(1.2, 3)) } // رقع أسفلت
  if (i >= 0 && !isHW && !isTun && !isX && Math.random() < .18) { const bz = zc + rnd(-15, 15); B.add(G.box, mats.median(), 4.2, .07, bz, 0, 2.8, .12, .7); W.bumps.push({ z: bz, seg: i }) }
  for (let k = 0; k < 3; k++) B.add(G.plane, stainMat(), pick([-5.15, -2.2, 2.2, 5.15]), .014, zc + rnd(-19, 19), 0, rnd(1, 1.8), rnd(2, 4), 1, -Math.PI / 2, rnd(0, 3));
  if (i >= 0) for (let k = 0; k < (Math.random() < .55 ? 0 : 1); k++) { const hx = rnd(1.4, 6.2), hz = zc + rnd(-18, 18); B.add(G.cyl, mats.dark(), hx, .006, hz, 0, rnd(.9, 1.3), .012, rnd(.7, 1)); W.holes.push({ x: hx, z: hz, seg: i }) }
  const grp = B.build(QUALITY >= 1);
  // عربيات راكنة في الناحية التانية (وشها في اتجاه السير بتاعها)
  const parked = [];
  for (let k = 0; k < (isBridge || isHW || isTun || isX ? 0 : ri(0, 2)); k++) { const cv = Math.random() < .18 ? coveredCar() : null; const tp = cv ? { u: { L: cv.L, W: cv.W }, m: null } : parkedTpl(), u = tp.u, c = cv ? cv.g : tp.m.clone(); c.userData.shared = 1;
    const x = -(7.16 - u.W / 2); let z = zc + rnd(-15, 15), g = 0; while (g++ < 8 && parked.some(p => Math.abs(p - z) < u.L + .7)) z = zc + rnd(-15, 15); parked.push(z);
    c.position.set(x, 0, z); c.rotation.y = Math.PI; grp.add(c); W.solids.push({ x, z, L: u.L, W: u.W, seg: i }) }
  grp.traverse((o: any) => { if (o.isMesh) o.frustumCulled = false }); scene.add(grp); return grp;
}
// طريق سريع: سور حديد، نخل، يفط إعلانات، أرض رملي، ومدينة بعيدة
// نفق الأزهر: حيطان سيراميك، سقف خرسانة، لمبات صفرا، ومدخل عليه الاسم
function buildTunnelSeg(i, B, z0, zc) {
  const tile = std('tunTile', { color: 0xd9d2c0, roughness: .35 }), stripe = std('tunStripe', { color: 0x1f4f9a, roughness: .4 }), lamp = std('tunLamp', { color: 0xffc070, emissive: 0xffb050, emissiveIntensity: 2.2 });
  for (const s of [1, -1]) { B.add(mbox(.5, 6.4, SEG, 2), tile, s * 7.75, 3.2, zc); B.add(G.box, stripe, s * 7.48, 1.1, zc, 0, .04, .35, SEG); addWall(i, s * 8.5, zc, 1, SEG / 2, 'wall');
    B.add(mbox(.3, .25, SEG, 1.2), mats.curb(), s * 7.35, .12, zc);
    for (let k = 0; k < 8; k++) B.add(G.box, lamp, s * 6.2, 6.1, z0 - 2.5 - k * 5, 0, .5, .1, 1.6) }
  B.add(mbox(16, .6, SEG, 3), mats.slab(), 0, 6.55, zc);
  if (!W.kind.get(i - 1)?.tn) { // مدخل النفق
    B.add(mbox(18, 2.6, 1.2, 2), mats.slab(), 0, 7.6, z0 + .2); for (const s of [1, -1]) B.add(mbox(1.4, 8.8, 1.2, 2), mats.slab(), s * 8.6, 4.4, z0 + .2);
    const sg = new THREE.Mesh(G.plane, signMat('نفق الأزهر', '#1d4fa0', '#ffffff')); sg.scale.set(6, 1.3, 1); sg.position.set(0, 7.7, z0 + .82); B.extra.push(sg) }
}
// تقاطع: شارع جانبي يمين وشمال تقدر تدخله، وناصية عمارات، ويفط بأسماء الشوارع — وساعات ميدان في النص
function buildCrossSeg(i, B, z0, zc, kd) {
  const RW = 9, ped = 1.3, wm = wallMat();
  if (!kd.names) kd.names = (i === W.firstCross && W.firstNames) ? W.firstNames : { r: Math.random() < .6 ? pick(ALLEYS) : pick(STREETS), l: Math.random() < .6 ? pick(ALLEYS) : pick(STREETS) };
  if (!W.crosses.some(c => c.seg === i)) W.crosses.push({ z: zc, half: RW / 2 - .4, seg: i, names: kd.names, sq: kd.sq });
  for (const s of [1, -1]) {
    B.add(mbox(120, .04, RW, 6), mats.asphalt(), s * (7.3 + 60), .01, zc);
    for (let k = 0; k < 10; k++) B.add(G.box, mats.line(), s * (12 + k * 10), .035, zc, 0, 4, .01, .15);
    for (const e of [-1, 1]) {
      B.add(mbox(120, .2, ped, 4), mats.pave(), s * (7.3 + 60), .1, zc + e * (RW / 2 + ped / 2));
      B.add(mbox(120, .22, .28, 1.2), mats.curb(), s * (7.3 + 60), .11, zc + e * (RW / 2 + .14));
      const bd = SEG / 2 - RW / 2 - ped, bz = zc + e * (RW / 2 + ped + bd / 2);
      const h1 = rnd(12, 22), tint = pick(WALLS);
      B.add(mbox(14, h1, bd, 3), wm, s * (10.5 + 7), h1 / 2, bz, 0, 1, 1, 1, 0, 0, tint); addWall(i, s * (10.5 + 7), bz, 7, bd / 2, 'wall');
      for (let f = 0; f < Math.floor(h1 / 3.1) - 1; f++) for (let q = 0; q < 2; q++) windowAt(B, s, s * 10.5, 4.6 + f * 3.1, bz - bd / 2 + 1.6 + q * (bd - 3.2), 1.2, 1.5, 1 + (f + q) % 2);
      B.add(mbox(.3, .22, bd, 1.2), mats.curb(), s * 7.34, .11, bz); B.add(mbox(3.2, .2, bd, 2), mats.pave(), s * 8.9, .1, bz); addWall(i, s * 9.67, bz, 2.53, bd / 2, 'curb');
      for (let k = 0; k < 8; k++) { const hx = rnd(9, 20); B.add(mbox(12, hx, 8, 3), wm, s * (26 + k * 12.5), hx / 2, zc + e * (RW / 2 + ped + 4), 0, 1, 1, 1, 0, 0, pick(WALLS)) }
    }
    const ns = new THREE.Mesh(G.plane, signMat((s > 0 ? kd.names.r : kd.names.l), '#1d4fa0', '#ffffff')); ns.scale.set(3.2, .55, 1); ns.position.set(s * 7.9, 3.1, zc + RW / 2 + .6); B.extra.push(ns);
    B.add(G.cyl, mats.pole(), s * 7.9, 1.5, zc + RW / 2 + .55, 0, .06, 3, .06);
    for (let k = -3; k <= 3; k++) B.add(G.box, std('zebra', { color: 0xeeeae0, roughness: .8 }), s * 9.2, .02, zc + k * 1.5, 0, 2.4, .01, .7);
  }
  if (kd.sq) {
    const isl = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, .3, 40), std('sqCurb', { color: 0xe0dccf, roughness: .7 })); isl.position.set(0, .15, zc); B.extra.push(isl);
    const gr = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, .34, 40), std('grass', { color: 0x4f8a3a, roughness: 1 })); gr.position.set(0, .17, zc); B.extra.push(gr);
    B.add(G.box, std('obel', { color: 0xc9a46a, roughness: .6 }), 0, 3.2, zc, 0, .7, 6.2, .7); B.add(G.box, std('obel', { color: 0xc9a46a }), 0, .55, zc, 0, 1.6, .8, 1.6);
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; B.add(G.foliage, mats.leaf(), Math.cos(a) * 3.2, .8, zc + Math.sin(a) * 3.2, 0, .7, .6, .7) }
    const sn = new THREE.Mesh(G.plane, signMat(kd.sqName || (kd.sqName = pick(SQUARES)), '#2f8f4e', '#ffffff')); sn.scale.set(4, .8, 1); sn.position.set(0, 1.6, zc + 4.7); B.extra.push(sn);
    addWall(i, 0, zc, 3.4, 3.4, 'wall'); if (!W.squares.some(q => q.seg === i)) W.squares.push({ z: zc, seg: i, name: kd.sqName });
  }
}

function buildHighwaySeg(i, B, z0, zc) {
  for (const s of [1, -1]) {
    const stSeg = s === 1 && ((i % 34) + 34) % 34 === 28;
    if (!stSeg) B.add(mbox(.3, .25, SEG, 1.2), mats.curb(), s * 7.35, .12, zc);
    if (!stSeg) addWall(i, s * 11.6, zc, 4.48, SEG / 2, 'wall'); else { addWall(i, s * 11.6, zc - 16, 4.48, 4, 'wall'); addWall(i, s * 11.6, zc + 16, 4.48, 4, 'wall'); addWall(i, s * 23.5, zc, 1, SEG / 2, 'wall') }
    B.add(mbox(110, .1, SEG, 6), std('sand', { color: 0xcdb48a, roughness: 1 }), s * 62.5, -.04, zc);
    for (let k = 0; k < 5; k++) B.add(G.box, mats.pole(), s * 7.9, .45, z0 - 4 - k * 8, 0, .12, .9, .12);
    if (!(s === 1 && ((i % 34) + 34) % 34 === 28)) B.add(G.box, std('guard', { color: 0xb8bcbf, metalness: .7, roughness: .35 }), s * 7.85, .8, zc, 0, .06, .3, SEG);
    for (const lz of [z0 - 12, z0 - 32]) { B.add(G.cyl, mats.pole(), s * 8.6, 4.5, lz, 0, .16, 9, .16); B.add(G.box, mats.pole(), s * 7.6, 8.9, lz, 0, 2.1, .1, .1); B.add(G.box, mats.lamp(), s * 6.7, 8.82, lz, 0, .6, .14, .32) }
    if (Math.random() < .7) { const tz = zc + rnd(-15, 15), tx = s * rnd(10, 13); B.add(G.cyl, mats.trunk(), tx, 3, tz, 0, .3, 6, .3); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28; B.add(G.box, mats.leaf(), tx + Math.cos(a) * 1.1, 6.1, tz + Math.sin(a) * 1.1, a, 2.4, .08, .5, 0, -.45) } }
    for (let k = 0; k < 3; k++) { const h = rnd(10, 30), bw = rnd(10, 18); B.add(mbox(bw, h, bw, 6), wallMat(), s * rnd(45, 80), h / 2, zc + rnd(-15, 15), 0, 1, 1, 1, 0, 0, pick(WALLS)) }
    if (s === 1 && Math.random() < .4) { const bz = zc + rnd(-10, 10); B.add(G.cyl, mats.pole(), 12, 3.5, bz, 0, .3, 7, .3);
      const ad = new THREE.Mesh(G.plane, signMat(pick(['شاي العروسة', 'زيت الشمس', 'كبدة البرنس', 'موبايلات النور', 'مدرسة الفتح للسواقة', 'بلح زغلول']), pick(['#d7263d', '#1d4fa0', '#2f8f4e', '#e8a21a']), '#ffffff')); ad.scale.set(7, 2.6, 1); ad.position.set(11.8, 8, bz); ad.rotation.y = -Math.PI / 2 + .35; B.extra.push(ad) }
  }
  if (i % 10 === 0) speedSign(B, z0 - 3);
  if (((i % 34) + 34) % 34 === 28) buildStation(B, 1, zc, 30, i); // بنزينة على كل طريق سريع
}
function buildStation(B, s, cz, w, i) {
  B.add(mbox(3.4, .06, w - .6, 3), mats.asphalt(), s * 8.85, .2, cz); // مدخل من غير رصيف
  B.add(mbox(11, .06, w, 3), mats.slab(), s * 16, .03, cz);
  const cw = Math.min(9, w - 1); B.add(G.box, mats.station(), s * 16, 4.6, cz, 0, 7, .35, cw); B.add(G.box, mats.stationR(), s * 16, 4.6, cz - cw / 2, 0, 7.04, .4, .1);
  for (const [px, pz] of [[13.5, -3], [18.5, -3], [13.5, 3], [18.5, 3]] as any[]) { const zz = cz + pz * Math.min(1, (w - 1) / 9); B.add(G.box, mats.station(), s * px, 2.2, zz, 0, .3, 4.4, .3); addWall(i, s * px, zz, .28, .28, 'wall') }
  for (const pz of [-1.8, 1.8]) { B.add(mbox(.7, 1.6, .5, 1), mats.stationR(), s * 15.5, .8, cz + pz); B.add(G.box, mats.station(), s * 15.5, 1.3, cz + pz, 0, .72, .4, .52) }
  B.add(G.cyl, mats.pole(), s * 11, 3.5, cz - w / 2 + 1, 0, .25, 7, .25);
  const sg = new THREE.Mesh(G.plane, signMat('بنزينة', '#d7263d', '#ffffff')); sg.scale.set(2.8, 1.1, 1); sg.position.set(s * 10.85, 6.4, cz - w / 2 + 1); sg.rotation.y = -s * Math.PI / 2; B.extra.push(sg);
  // مغسلة أوتوماتيك + حمام + ماركت
  const wz = cz + Math.min(9, w / 2 - 3.5); B.add(mbox(4.6, 3.4, 5.5, 2), mats.slab(), s * 20, 1.7, wz); B.add(G.box, mats.dark(), s * 17.68, 1.5, wz, 0, .05, 2.8, 3.2);
  for (const k of [-1, 1]) B.add(G.cyl, std('brush', { color: 0x2a7bd8, roughness: .9 }), s * 17.4, 1.3, wz + k * 1.9, 0, .45, 2.4, .45);
  const ws = new THREE.Mesh(G.plane, signMat('مغسلة أوتوماتيك', '#2a7bd8', '#ffffff')); ws.scale.set(3.4, .7, 1); ws.position.set(s * 17.66, 3.0, wz); ws.rotation.y = -s * Math.PI / 2; B.extra.push(ws);
  const mz = cz - Math.min(9, w / 2 - 3.5); B.add(mbox(4, 3.2, 5, 2), mats.slab(), s * 20.3, 1.6, mz); B.add(G.box, mats.winGlass(), s * 18.28, 1.3, mz - .9, 0, .04, 2.2, 2.4); B.add(G.box, mats.dark(), s * 18.28, 1.1, mz + 1.6, 0, .04, 2.0, .9);
  const ms = new THREE.Mesh(G.plane, signMat('ماركت • حمام 🚻', '#2f8f4e', '#ffffff')); ms.scale.set(3.6, .7, 1); ms.position.set(s * 18.26, 2.85, mz); ms.rotation.y = -s * Math.PI / 2; B.extra.push(ms);
  W.shops.push({ type: 'fuel', z: cz, name: 'بنزينة', seg: i, wash: wz, market: mz });
}
// أرضية عامة تحت كل حاجة عشان مافيش مبنى يبان طاير
let GROUND = null;
const _set = W.segs.set.bind(W.segs); W.segs.set = (k, g) => { const o = W.segs.get(k); if (o && o !== g) { scene.remove(o); dispose(o) } return _set(k, g) };
export function ensureSegments(pz) {
  if (!GROUND) { GROUND = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9c8664, roughness: 1 })); GROUND.position.y = -9.45; GROUND.receiveShadow = false; scene.add(GROUND) }
  GROUND.position.z = pz;
  const ci = Math.floor(-pz / SEG), back = W.back ? AHEAD : 3, fwd = W.back ? 3 : AHEAD;
  if (W.genNext < ci - back) W.genNext = ci - back; // بعد الونش: مانبنيش كل الشوارع اللي اتشالت فوقها
  { let n = 0; while (W.genNext <= ci + fwd && (n < 2 || W.genNext <= ci + 1)) { if (!W.segs.has(W.genNext)) { W.segs.set(W.genNext, buildSeg(W.genNext)); n++ } W.genNext++ } }
  // بنبني أقرب حتت الأول، وبحد أقصى حتتين في الفريم عشان مايهنّجش (إلا اللي انت واقف فيها)
  { let built = 0; const order = []; for (let i = ci - back; i <= ci + fwd; i++) if (!W.segs.has(i) && i >= -2) order.push(i); order.sort((a, b) => Math.abs(a - ci) - Math.abs(b - ci));
    for (const i of order) { if (built >= 2 && Math.abs(i - ci) > 1) break; W.segs.set(i, buildSeg(i)); built++ } }
  for (const [i, g] of W.segs) if ((i < ci - back - 1 || i > ci + fwd + 1) && W.keepSeg !== i) { scene.remove(g); dispose(g); W.segs.delete(i) }
  const live = s => W.segs.has(s.seg) || s.seg === W.keepSeg; W.foods = W.foods.filter(live); W.crosses = W.crosses.filter(live); W.squares = W.squares.filter(live); W.shops = W.shops.filter(live); W.bumps = W.bumps.filter(live); W.holes = W.holes.filter(live); W.solids = W.solids.filter(live); W.blocks = W.blocks.filter(live); W.lights = W.lights.filter(live); W.uturns = W.uturns.filter(live);
}
function dispose(g) { for (const ch of g.children) { if (ch.userData.shared) continue; ch.traverse((o: any) => { if ((o.isMesh || o.isLine) && o.geometry && !Object.values(G).includes(o.geometry) && o.geometry !== G.plane) o.geometry.dispose() }) } }
// ===================== الحواري: شارع ضيق اتجاه واحد، عربيات راكنة على الجنبين، عمارات لازقة =====================
const ALLEYS = ['حارة السقايين', 'حارة اليهود', 'حارة الشيخ ريحان', 'حارة البرابرة', 'عطفة الصباغين', 'حارة درب الأحمر', 'حارة المناصرة', 'درب سعادة', 'حارة الروم', 'عطفة الحمام', 'حارة الجوهري', 'درب البرابرة'];
export { ALLEYS };
const AX = 5.8; // واجهة العمارات في الحارة
function alleyBuilding(B, s, cz, w, i) {
  const fl = ri(3, 6), h = fl * 3, d = 8, X = s * AX, wm = wallMat(), tint = pick(WALLS);
  B.add(mbox(d, h, w, 3), wm, s * (AX + d / 2), h / 2, cz, 0, 1, 1, 1, 0, 0, tint); addWall(i, s * (AX + d / 2), cz, d / 2, w / 2, 'wall');
  // دور أرضي: محل بباب صاج أو باب خشب
  if (Math.random() < .55) { const sw = w * .7; B.add(mbox(.1, 2.5, sw, 1.5), mats.shutter(), X - s * .06, 1.3, cz); if (Math.random() < .6) { const o = pick(OTHER); const sg = new THREE.Mesh(G.plane, signMat(o[0], o[1], o[2])); sg.scale.set(sw, .7, 1); sg.position.set(X - s * .13, 2.95, cz); sg.rotation.y = -s * Math.PI / 2; B.extra.push(sg);
      if (s === 1 && /كشري|فول|سوبر|عصير|مخبز/.test(o[0])) W.foods.push({ z: cz, kind: /كشري/.test(o[0]) ? 'koshary' : /فول/.test(o[0]) ? 'foul' : 'shop', name: o[0], seg: i }) } }
  else B.add(G.box, mats.wood(), X - s * .05, 1.1, cz + rnd(-w / 4, w / 4), 0, .08, 2.2, 1.1);
  for (let f = 1; f < fl; f++) { const y = f * 3 + 1.4, n = Math.max(1, Math.floor(w / 3.2));
    for (let q = 0; q < n; q++) { const z = cz - w / 2 + (q + .5) * w / n; windowAt(B, s, X, y, z, 1.05, 1.4, 1 + (f + q) % 2);
      if (Math.random() < .25) { B.add(G.box, mats.slab(), X - s * .55, y - .85, z, 0, 1.1, .12, 1.8); B.add(G.box, mats.rail(), X - s * 1.08, y - .45, z, 0, .04, .7, 1.8); }   // بلكونة
      if (Math.random() < .18) B.add(G.box, mats.ac(), X - s * .3, y + .1, z + .9, 0, .55, .4, .7) }
    if (Math.random() < .3) for (let k = 0; k < 5; k++) B.add(G.box, fabric(), X - s * .9, y - .2, cz - w / 3 + k * .5, 0, .02, rnd(.4, .7), .4, 0, 0, pick([0xd7263d, 0x2a62a8, 0xf4efe4, 0xe8a21a, 0x2f8f4e])); }   // غسيل منشور
  if (Math.random() < .4) { const bh = 3; B.add(mbox(d, bh, w, 3), brickMat(), s * (AX + d / 2), h + bh / 2, cz); for (const k of [-1, 1]) for (let q = 0; q < 3; q++) B.add(G.box, mats.rail(), s * (AX + .05 * q), h + bh + .6, cz + k * (w / 2 - .2), 0, .025, 1.2, .025) }
}
function buildAlleySeg(i, B, z0, zc, kd) {
  B.add(mbox(9, .04, SEG, 4), mats.asphalt(), 0, .005, zc);
  for (const s of [1, -1]) { B.add(mbox(1.3, .16, SEG, 2), mats.pave(), s * (4.5 + .65), .08, zc); B.add(mbox(.2, .18, SEG, 1.2), mats.curb(), s * 4.5, .09, zc) }
  // سهم اتجاه واحد مرسوم على الأرض
  for (let k = 0; k < 2; k++) { const az = z0 - 10 - k * 20; B.add(G.box, mats.line(), 0, .02, az, 0, .25, .01, 2.2); B.add(G.box, mats.line(), -.35, .02, az - 1.0, .6, .25, .01, .9); B.add(G.box, mats.line(), .35, .02, az - 1.0, -.6, .25, .01, .9) }
  if (kd.cx) { buildAlleyCross(i, B, z0, zc, kd); return }
  for (const s of [1, -1]) { let zz = z0; while (zz > z0 - SEG + 2) { const w = Math.min(rnd(6, 10), zz - (z0 - SEG)); alleyBuilding(B, s, zz - w / 2, w, i); zz -= w } }
  // كابلات وشماسي فوق الحارة
  for (let k = 0; k < 3; k++) { const cz2 = z0 - 6 - k * 13; B.add(G.box, mats.rail(), 0, rnd(6, 8), cz2, rnd(-.3, .3), 11.4, .02, .02) }
  if (i % 3 === 0) { const ns = new THREE.Mesh(G.plane, signMat('ممنوع الدخول من الناحية التانية ⛔', '#d7263d', '#ffffff')); ns.scale.set(2.6, .45, 1); ns.position.set(4.9, 3, z0 - 2); B.extra.push(ns) }
  // عربيات راكنة على الجنبين (العربيات ركنة على الرصيف شوية)
  for (const s of [1, -1]) for (let k = 0; k < 3; k++) { if (Math.random() < .3) continue; const tp = parkedTpl(), u = tp.u, c = tp.m.clone(); c.userData.shared = 1; const x = s * (4.5 - u.W / 2 + .35), z = z0 - 6 - k * 13 + rnd(-2, 2);
    c.position.set(x, 0, z); c.rotation.y = 0; c.position.y = 0; B.extra.push(c); W.solids.push({ x, z, L: u.L, W: u.W, seg: i }) }
  for (const s of [1, -1]) if (i > 0 && Math.random() < .35) curbTrash(B, s, zc + rnd(-12, 12), .16, 5.35);
  if (i > 0 && Math.random() < .3) { const fz = zc + rnd(-12, 12); B.add(mbox(1.2, .8, .8, 1), std('foulCart', { color: 0x2b6cb0, roughness: .6 }), 5.2, .65, fz); B.add(G.cyl, std('umb', { color: 0xd7263d, roughness: .7 }), 5.2, 2.3, fz, 0, 1.2, .08, 1.2); W.foods.push({ z: fz, kind: 'foul', name: 'عربية الفول', seg: i }) }
}
function buildAlleyCross(i, B, z0, zc, kd) {
  const RW = 9;
  if (!kd.names) kd.names = (i === W.firstCross && W.firstNames) ? W.firstNames : { r: Math.random() < .35 ? pick(STREETS) : pick(ALLEYS), l: Math.random() < .35 ? pick(STREETS) : pick(ALLEYS) };
  if (!W.crosses.some(c => c.seg === i)) W.crosses.push({ z: zc, half: RW / 2 - .3, seg: i, names: kd.names, alley: 1 });
  for (const s of [1, -1]) { B.add(mbox(120, .04, RW, 6), mats.asphalt(), s * (4.5 + 60), .006, zc);
    for (const e of [-1, 1]) { const bd = SEG / 2 - RW / 2 - 1.3, bz = zc + e * (RW / 2 + 1.3 + bd / 2); alleyBuilding(B, s, bz, bd, i);
      for (let k = 0; k < 7; k++) { const hx = rnd(9, 18); B.add(mbox(12, hx, 8, 3), wallMat(), s * (12 + k * 13), hx / 2, zc + e * (RW / 2 + 1.3 + 4), 0, 1, 1, 1, 0, 0, pick(WALLS)) } }
    const ns = new THREE.Mesh(G.plane, signMat(s > 0 ? kd.names.r : kd.names.l, '#1d4fa0', '#ffffff')); ns.scale.set(3, .5, 1); ns.position.set(s * 5, 3, zc + RW / 2 + .4); B.extra.push(ns) }
}

export { STREETS };
export function resetWorld() { for (const [, g] of W.segs) { scene.remove(g); dispose(g) } W.segs.clear(); W.genNext = -2; W.shops = []; W.bumps = []; W.holes = []; W.lastShop = {}; W.solids = []; W.blocks = []; W.keepSeg = null; W.bridges = []; W.radars = []; W.lights = []; W.nextLight = 6; W.kind = new Map(); W.uturns = []; W.back = 0; W.foods = []; W.tunnels = []; W.nextTunnel = 30; W.crosses = []; W.squares = []; W.nextCross = 5; W.nextBridge = ri(14, 22) }
export function findShop(type, pz) { let b = null; for (const s of W.shops) if (s.type === type && s.z < pz - 6 && (!b || s.z > b.z)) b = s; return b }

export function setStreetGlow(k) {
  const lamp = mats.lamp(); lamp.emissiveIntensity = 0.25 + k * 4.2;
  const bulb = mats.bulb(); bulb.emissiveIntensity = 1.6 + k * 4;
  const w = mats.winGlass(); w.emissive.setHex(0xffc56b); w.emissiveIntensity = k * 0.9;
  for (const m of Object.values(signCache)) if (m) m.emissiveIntensity = 0.08 + k * 0.75;
}
