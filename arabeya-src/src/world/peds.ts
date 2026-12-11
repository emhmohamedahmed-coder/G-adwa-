// ================= الناس على الرصيف واللي بيعدّوا الشارع =================
import * as THREE from 'three';
import { animatePerson, buildPerson, type Person } from '../render/people';
import { R } from '../core/rng';
import { ROAD_HALF, WALK_OUT, WALK_Y, type Street } from './street';
import type { Obstacle } from './traffic';

interface Ped {
  p: Person;
  s: number;
  x: number;
  dirS: number;
  speed: number;
  crossing: 0 | 1 | -1;
  wait: number;
  idle: boolean;
}

export class Pedestrians {
  private list: Ped[] = [];

  constructor(private scene: THREE.Scene, private street: Street, count: number) {
    for (let k = 0; k < count; k++) {
      const p = buildPerson(k % 7 === 0 ? 'kid' : undefined);
      scene.add(p.group);
      this.list.push({ p, s: 0, x: 0, dirS: 1, speed: 1.2, crossing: 0, wait: 0, idle: false });
    }
  }

  dispose(): void { for (const d of this.list) this.scene.remove(d.p.group); }

  private place(d: Ped, playerS: number, first: boolean): void {
    const side = R.chance(0.5) ? 1 : -1;
    d.x = side * R.range(ROAD_HALF + 0.9, WALK_OUT - 0.4);
    d.s = playerS + (first ? R.range(-30, 160) : R.range(120, 190));
    d.dirS = R.chance(0.5) ? 1 : -1;
    d.speed = R.range(0.9, 1.5);
    d.crossing = 0;
    d.idle = R.chance(0.25);
    d.wait = R.range(2, 12);
  }

  reset(playerS: number): void { for (const d of this.list) this.place(d, playerS, true); }

  /** بيرجع true لو اللاعب خبط حد */
  update(dt: number, player: Obstacle): boolean {
    let hit = false;
    for (const d of this.list) {
      const rel = d.s - player.s;
      if (rel < -50 || rel > 220) { this.place(d, player.s, false); }
      let moving = !d.idle;
      if (d.crossing) {
        // لو العربية قربت أوي بيتسمّر مكانه (زي الحقيقة)
        const danger = Math.abs(d.s - player.s) < 9 && Math.abs(player.v) > 3 && Math.abs(d.x - player.x) < 3;
        if (!danger) d.x += d.crossing * 1.5 * dt;
        moving = !danger;
        if (Math.abs(d.x) > ROAD_HALF + 1) { d.x = Math.sign(d.x) * (ROAD_HALF + 1.2); d.crossing = 0; }
      } else {
        if (!d.idle) d.s += d.dirS * d.speed * dt;
        d.wait -= dt;
        if (d.wait <= 0) {
          d.wait = R.range(4, 14);
          // يعدّي الشارع بس لو العربية بعيدة كفاية
          if (R.chance(0.22) && rel > 45 && rel < 140) d.crossing = d.x > 0 ? -1 : 1;
          else d.idle = R.chance(0.3);
        }
      }
      const onWalk = Math.abs(d.x) > ROAD_HALF;
      const g = d.p.group;
      g.position.set(d.x, onWalk ? WALK_Y : 0, this.street.toZ(d.s));
      g.rotation.y = d.crossing ? (d.crossing > 0 ? Math.PI / 2 : -Math.PI / 2) : d.dirS > 0 ? Math.PI : 0;
      animatePerson(d.p, dt, moving ? (d.crossing ? 1.5 : d.speed) : 0, moving ? 'walk' : 'idle');
      if (!onWalk && Math.abs(d.x - player.x) < player.W / 2 + 0.25 && Math.abs(d.s - player.s) < player.L / 2 + 0.25 && Math.abs(player.v) > 0.8) {
        hit = true;
        d.crossing = d.x > player.x ? 1 : -1; // يتزق على جنب
        d.x += d.crossing * 1.2;
      }
    }
    return hit;
  }
}
