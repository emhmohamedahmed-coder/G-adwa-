// ================= التحكم: كيبورد + أزرار اللمس + ميل الموبايل =================
import { clamp, damp } from '../core/util';

export interface InputState { throttle: number; brake: number; steer: number; horn: boolean }

type Key = 'gas' | 'brake' | 'left' | 'right' | 'horn';
const KEYMAP: Record<string, Key> = {
  ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', KeyH: 'horn',
};

export class Input {
  private down = new Set<Key>();
  private steerSmooth = 0;
  tilt = false;
  tiltInvert = false;
  private tiltValue = 0;
  /** أوامر لمرة واحدة (كاميرا، إيقاف، تفاعل) */
  onAction: (a: 'cam' | 'pause' | 'interact' | 'push') => void = () => {};

  constructor() {
    addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement)?.tagName === 'SELECT') return;
      const k = KEYMAP[e.code];
      if (k) { this.down.add(k); e.preventDefault(); }
      if (e.repeat) return;
      if (e.code === 'KeyV' || e.code === 'KeyC') this.onAction('cam');
      if (e.code === 'Escape' || e.code === 'KeyP') this.onAction('pause');
      if (e.code === 'KeyE' || e.code === 'Enter') this.onAction('interact');
      if (e.code === 'Space') { this.onAction('push'); e.preventDefault(); }
    });
    addEventListener('keyup', (e) => { const k = KEYMAP[e.code]; if (k) this.down.delete(k); });
    addEventListener('blur', () => this.down.clear());

    // أزرار اللمس (multi-touch: كل صباع لوحده)
    document.querySelectorAll<HTMLButtonElement>('#touch [data-k]').forEach((btn) => {
      const k = btn.dataset.k as Key;
      const on = (e: PointerEvent) => { e.preventDefault(); btn.setPointerCapture(e.pointerId); this.down.add(k); btn.classList.add('on'); };
      const off = () => { this.down.delete(k); btn.classList.remove('on'); };
      btn.addEventListener('pointerdown', on);
      btn.addEventListener('pointerup', off);
      btn.addEventListener('pointercancel', off);
      btn.addEventListener('lostpointercapture', off);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    });

    addEventListener('deviceorientation', (e) => {
      if (!this.tilt || e.gamma == null || e.beta == null) return;
      // في وضع العرض الميل يمين/شمال بيبقى في beta
      const landscape = innerWidth > innerHeight;
      const angle = (screen.orientation?.angle ?? 0) === 270 ? -1 : 1;
      const raw = landscape ? e.beta * angle : e.gamma;
      this.tiltValue = clamp(raw / 25, -1, 1) * (this.tiltInvert ? -1 : 1);
    });
  }

  async enableTilt(): Promise<boolean> {
    const DOE = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    if (typeof DOE?.requestPermission === 'function') {
      try { if ((await DOE.requestPermission()) !== 'granted') return false; } catch { return false; }
    }
    this.tilt = true;
    return true;
  }

  clear() { this.down.clear(); this.tiltValue = 0; document.querySelectorAll('#touch .on').forEach((b) => b.classList.remove('on')); }

  read(dt: number): InputState {
    const d = this.down;
    // يمين على الشاشة = +x في العالم
    let target = (d.has('right') ? 1 : 0) - (d.has('left') ? 1 : 0);
    if (this.tilt && target === 0) target = Math.abs(this.tiltValue) < 0.06 ? 0 : this.tiltValue;
    this.steerSmooth = damp(this.steerSmooth, target, target === 0 ? 10 : 6, dt);
    return { throttle: d.has('gas') ? 1 : 0, brake: d.has('brake') ? 1 : 0, steer: this.steerSmooth, horn: d.has('horn') };
  }
}
