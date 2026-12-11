// ================= المرور: عربيات رايحة وجاية، بتمشي ورا بعض وبتغيّر الحارة وبتزمّر =================
import * as THREE from 'three';
import { buildTraffic, pickTrafficType, type TrafficType, type VehicleInfo } from '../render/vehicles';
import { R } from '../core/rng';
import { LINES } from '../data/lines';
import type { Street } from './street';

/** الحارات: يمين رايح، شمال جاي (مصر بتسوق على اليمين) */
export const LANES_FWD = [1.8, 5.2];
export const LANES_BACK = [-1.8, -5.2];

export interface Car {
  info: VehicleInfo;
  type: TrafficType;
  dir: 1 | -1;
  s: number;
  x: number;
  lane: number;
  v: number;
  vmax: number;
  blocked: number;
  honked: number;
  t: number;
  active: boolean;
}

export interface Obstacle { s: number; x: number; L: number; W: number; v: number }

const SLOW: Partial<Record<TrafficType, number>> = { cart: 3.5, tuk: 9, moto: 13, bus: 11 };

export class Traffic {
  readonly cars: Car[] = [];
  onHonk: (text: string) => void = () => {};

  constructor(private scene: THREE.Scene, private street: Street, count: number) {
    for (let k = 0; k < count; k++) {
      const type = pickTrafficType();
      const info = buildTraffic(type);
      scene.add(info.group);
      this.cars.push({ info, type, dir: k % 3 === 0 ? -1 : 1, s: 0, x: 0, lane: 0, v: 0, vmax: 0, blocked: 0, honked: 0, t: Math.random() * 10, active: false });
    }
  }

  dispose(): void { for (const c of this.cars) this.scene.remove(c.info.group); }

  private laneFree(lane: number, s: number, gap: number, me: Car | null, player: Obstacle): boolean {
    for (const c of this.cars) {
      if (c === me || !c.active) continue;
      if (Math.abs(c.x - lane) < 1.9 && Math.abs(c.s - s) < gap + (c.info.L + (me?.info.L ?? 4)) / 2) return false;
    }
    return !(Math.abs(player.x - lane) < 2.2 && Math.abs(player.s - s) < gap + 5);
  }

  private spawn(c: Car, player: Obstacle, first: boolean): void {
    c.active = false;
    c.info.group.visible = false;
    for (let a = 0; a < 8; a++) {
      const lanes = c.dir === 1 ? LANES_FWD : LANES_BACK;
      const slow = SLOW[c.type];
      const lane = slow ? lanes[1]! : R.pick(lanes);
      let s: number;
      if (first) s = player.s + R.range(-40, 220);
      else if (c.dir === 1) s = R.chance(0.3) && player.v > 4 ? player.s - R.range(60, 90) : player.s + R.range(160, 240);
      else s = player.s + R.range(170, 260);
      if (!this.laneFree(lane, s, 16, c, player)) continue;
      c.s = s; c.x = c.lane = lane;
      c.vmax = (slow ?? R.range(11, 16)) * R.range(0.85, 1.1);
      c.v = c.vmax * R.range(0.6, 1);
      c.blocked = 0;
      c.active = true;
      c.info.group.visible = true;
      c.info.group.rotation.y = c.dir === 1 ? 0 : Math.PI;
      return;
    }
  }

  reset(player: Obstacle): void { for (const c of this.cars) this.spawn(c, player, true); }

  update(dt: number, player: Obstacle, statics: readonly Obstacle[]): void {
    for (const c of this.cars) {
      if (!c.active) { this.spawn(c, player, false); continue; }
      c.t += dt;
      // مين قدامي في نفس الحارة؟
      let gapAhead = Infinity, vAhead = c.vmax, blocker: 'player' | 'car' | 'static' | null = null;
      const look = (o: Obstacle, kind: typeof blocker) => {
        if (Math.abs(o.x - c.x) > (o.W + c.info.W) / 2 + 0.3) return;
        const d = (o.s - c.s) * c.dir - (o.L + c.info.L) / 2;
        if (d > -0.5 && d < gapAhead) { gapAhead = d; vAhead = o.v * c.dir; blocker = kind; }
      };
      look(player, 'player');
      for (const o of this.cars) if (o !== c && o.active) look({ s: o.s, x: o.x, L: o.info.L, W: o.info.W, v: o.v * o.dir }, 'car');
      for (const o of statics) look(o, 'static');

      const safe = 4 + c.v * 1.1;
      let target = c.vmax;
      if (gapAhead < safe + 12) target = Math.min(target, Math.max(0, vAhead) + (gapAhead - safe) * 0.6);
      if (gapAhead < 2.5) target = 0;
      target = Math.max(0, target);
      c.v += Math.sign(target - c.v) * Math.min(Math.abs(target - c.v), (target < c.v ? 7 : 2.5) * dt);

      // واقف ورا حاجة؟ زمّر وغيّر الحارة
      if (c.v < 1 && gapAhead < 10) {
        c.blocked += dt;
        if (blocker === 'player' && c.blocked > 1.2 && c.t - c.honked > 4 && Math.abs(player.s - c.s) < 30) { c.honked = c.t; this.onHonk(R.pick(LINES.honk)); }
        if (c.blocked > 1.6 && !SLOW[c.type]) {
          const lanes = c.dir === 1 ? LANES_FWD : LANES_BACK;
          const other = lanes.find((l) => l !== c.lane)!;
          if (this.laneFree(other, c.s, 6, c, player)) { c.lane = other; c.blocked = 0; }
        }
      } else c.blocked = 0;
      // رجوع للحارة اليمين بعد ما يعدّي
      if (!SLOW[c.type] && c.dir === 1 && c.lane === LANES_FWD[0] && R.chance(dt * 0.15) && this.laneFree(LANES_FWD[1]!, c.s, 10, c, player)) c.lane = LANES_FWD[1]!;

      const dx = c.lane - c.x;
      c.x += Math.sign(dx) * Math.min(Math.abs(dx), 2.2 * dt);
      c.s += c.v * c.dir * dt;

      const rel = c.s - player.s;
      if (rel < -110 || rel > 300) { this.spawn(c, player, false); continue; }
      const g = c.info.group;
      g.position.set(c.x, 0, this.street.toZ(c.s));
      g.rotation.y = (c.dir === 1 ? 0 : Math.PI) - Math.sign(dx) * Math.min(Math.abs(dx), 1) * 0.12 * c.dir;
      c.info.animate?.(c.t, c.v);
    }
  }

  /** لو اللاعب لمس عربية: بيرجع سرعة العربية التانية */
  collide(player: Obstacle): Car | null {
    for (const c of this.cars) {
      if (!c.active) continue;
      if (Math.abs(c.x - player.x) < (c.info.W + player.W) / 2 - 0.1 && Math.abs(c.s - player.s) < (c.info.L + player.L) / 2 - 0.1) return c;
    }
    return null;
  }

  /** زقة صغيرة للعربية اللي خبطناها عشان متفضلش لازقة */
  separate(c: Car, player: Obstacle): void {
    const ds = c.s - player.s;
    const need = (c.info.L + player.L) / 2 + 0.3 - Math.abs(ds);
    if (need > 0) c.s += Math.sign(ds || 1) * need;
    c.v = 0;
  }
}
