// ================= العدادات على الشاشة (بتتحدث كل كام فريم مش كل فريم) =================
import { $ } from './dom';
import { clock, fmt, fmt2 } from '../core/util';
import type { Session } from '../game/session';
import { FAULTS } from '../data/faults';

export class Hud {
  private els = {
    money: $('#hMoney'), pMoney: $('#pMoney'), km: $('#hKm'), fuel: $('#hFuel'), temp: $('#hTemp'), clock: $('#hClock'),
    hunger: $('#nHunger'), thirst: $('#nThirst'), bladder: $('#nBladder'), spd: $('#hSpd'), gear: $('#hGear'), rpm: $('#hRpm'),
    faults: $('#faultList'), next: $('#nextShop'), vignette: $('#vignette'),
  };
  private last = new Map<string, string>();
  private acc = 0;
  private lastMoney = -1;

  private set(key: string, el: HTMLElement, text: string) {
    if (this.last.get(key) === text) return;
    this.last.set(key, text);
    el.textContent = text;
  }
  private width(key: string, el: HTMLElement, frac: number, lo: boolean) {
    const w = `${Math.round(Math.max(0, Math.min(1, frac)) * 100)}%`;
    if (this.last.get(key) !== w) { this.last.set(key, w); el.style.width = w; }
    el.classList.toggle('lo', lo);
  }

  update(dt: number, s: Session, nextShopText: string): void {
    // السرعة كل فريم، الباقي ٨ مرات في الثانية
    this.set('spd', this.els.spd, fmt(Math.abs(s.kmh)));
    this.width('rpm', this.els.rpm, s.rpm / s.car.redline, false);
    this.acc += dt;
    if (this.acc < 0.125) return;
    this.acc = 0;
    const e = this.els;
    this.set('money', e.money, fmt(s.money));
    if (this.lastMoney >= 0 && s.money < this.lastMoney) { e.pMoney.classList.add('flash'); setTimeout(() => e.pMoney.classList.remove('flash'), 500); }
    this.lastMoney = s.money;
    e.pMoney.classList.toggle('neg', s.money < 300);
    this.set('km', e.km, fmt2(s.km));
    this.width('fuel', e.fuel, s.fuel / s.car.tank, s.fuel / s.car.tank < 0.15);
    this.width('temp', e.temp, (s.temp - 40) / 75, s.temp > 100);
    this.set('clock', e.clock, clock(s.clock));
    this.set('gear', e.gear, !s.engineOn || s.hasStopFault ? 'طافية' : s.v < -0.2 ? 'R' : s.gear === 0 ? 'N' : fmt(s.gear));
    const need = (el: HTMLElement, key: string, v: number) => { this.width(key, el, v / 100, v < 20); el.parentElement!.parentElement!.classList.toggle('lo', v < 20); };
    need(e.hunger, 'hunger', s.needs.hunger);
    need(e.thirst, 'thirst', s.needs.thirst);
    need(e.bladder, 'bladder', s.needs.bladder);
    e.vignette.style.opacity = String(Math.max(0, (20 - Math.min(s.needs.thirst, s.needs.hunger)) / 20) * 0.9);
    const faults = [...s.faults.values()].map((f) => `<span class="${FAULTS[f.id].effects.includes('stop') ? '' : 'warn'}">${FAULTS[f.id].name}</span>`).join('')
      + (s.hasSpare ? '' : '<span class="warn">مفيش استبن</span>');
    if (this.last.get('faults') !== faults) { this.last.set('faults', faults); e.faults.innerHTML = faults; }
    this.set('next', e.next, nextShopText);
  }

  reset() { this.last.clear(); this.lastMoney = -1; }
}
