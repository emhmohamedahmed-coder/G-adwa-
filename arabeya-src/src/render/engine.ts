// ================= الرسم: المشهد، الكاميرا، الإضاءة، الجودة =================
import * as THREE from 'three';
import { clamp, lerp } from '../core/util';

export type Quality = 'low' | 'medium' | 'high';
export const isTouch = typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches;

const SKY_DAY = new THREE.Color(0xbfd8ec), SKY_DUSK = new THREE.Color(0xe8a06a), SKY_NIGHT = new THREE.Color(0x0d1424);
const FOG_DAY = new THREE.Color(0xe8dcc0), FOG_NIGHT = new THREE.Color(0x0b0f18);

export class Engine {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(60, 1, 0.1, 420);
  readonly sun = new THREE.DirectionalLight(0xfff1d6, 2.4);
  readonly hemi = new THREE.HemisphereLight(0xdfeeff, 0x8a7350, 1.1);
  /** من صفر (نهار) لواحد (ليل) */
  night = 0;
  private dpr = 1;
  private maxDpr = 1;
  private frameTimes: number[] = [];
  readonly fog: THREE.Fog;

  constructor(readonly canvas: HTMLCanvasElement, readonly quality: Quality) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: quality !== 'low', powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = quality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.maxDpr = Math.min(window.devicePixelRatio || 1, quality === 'high' ? 2 : quality === 'medium' ? 1.5 : 1);
    if (isTouch && quality !== 'high') this.maxDpr = Math.min(this.maxDpr, 1.25);
    this.dpr = this.maxDpr;

    this.fog = new THREE.Fog(FOG_DAY, 60, quality === 'low' ? 170 : 240);
    this.scene.fog = this.fog;
    this.scene.background = SKY_DAY.clone();
    this.scene.add(this.hemi, this.sun, this.sun.target);
    if (this.renderer.shadowMap.enabled) {
      const sz = quality === 'high' ? 2048 : 1024;
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(sz, sz);
      const c = this.sun.shadow.camera;
      c.left = -38; c.right = 38; c.top = 38; c.bottom = -38; c.near = 1; c.far = 160;
      this.sun.shadow.bias = -0.0006;
      this.sun.shadow.normalBias = 0.03;
    }
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  get shadows() { return this.renderer.shadowMap.enabled; }

  resize(): void {
    const w = innerWidth, h = innerHeight;
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // في وضع الطول نوسّع زاوية الكاميرا شوية عشان تشوف الشارع
    this.camera.fov = w < h ? 72 : 60;
    this.camera.updateProjectionMatrix();
  }

  /** دقة متغيرة: لو الفريمات تقلت نقلل الدقة، ولو خفّت نرجعها */
  adapt(frameMs: number): void {
    this.frameTimes.push(frameMs);
    if (this.frameTimes.length < 45) return;
    const avg = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    this.frameTimes.length = 0;
    let next = this.dpr;
    if (avg > 24) next = Math.max(0.6, this.dpr - 0.15);
    else if (avg < 15) next = Math.min(this.maxDpr, this.dpr + 0.1);
    if (Math.abs(next - this.dpr) > 0.01) { this.dpr = next; this.resize(); }
  }

  /** الإضاءة حسب الساعة */
  setTimeOfDay(clockMin: number, focus: THREE.Vector3): void {
    const h = ((clockMin / 60) % 24 + 24) % 24;
    // ٦ الصبح لـ ٦ المغرب نهار، والشروق والغروب ساعة
    const day = clamp(Math.min((h - 5.3) / 1.2, (18.8 - h) / 1.2), 0, 1);
    const dusk = clamp(1 - Math.abs(h - 18.2) / 1.1, 0, 1) + clamp(1 - Math.abs(h - 5.8) / 0.9, 0, 1) * 0.6;
    this.night = 1 - day;
    const sky = this.scene.background as THREE.Color;
    sky.copy(SKY_NIGHT).lerp(SKY_DAY, day).lerp(SKY_DUSK, clamp(dusk, 0, 1) * 0.55);
    this.fog.color.copy(FOG_NIGHT).lerp(FOG_DAY, day).lerp(SKY_DUSK, clamp(dusk, 0, 1) * 0.35);
    this.sun.intensity = lerp(0.08, 2.5, day);
    this.sun.color.setHSL(0.1, 0.6, lerp(0.55, 0.9, day));
    this.hemi.intensity = lerp(0.5, 1.15, day);
    this.renderer.toneMappingExposure = lerp(1.25, 1.05, day);
    // الشمس بتلف من الشرق للغرب
    const ang = ((h - 6) / 12) * Math.PI;
    this.sun.position.set(focus.x + Math.cos(ang) * 40 + 8, 18 + Math.max(0, Math.sin(ang)) * 40, focus.z + 14);
    this.sun.target.position.copy(focus);
  }

  render(): void { this.renderer.render(this.scene, this.camera); }
}
