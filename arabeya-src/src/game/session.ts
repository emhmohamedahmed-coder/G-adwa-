// ================= حالة الدور (رحلة واحدة): الفلوس، البنزين، الأعطال، الاحتياجات، السواقة =================
import { Emitter } from '../core/events';
import { clamp } from '../core/util';
import { R } from '../core/rng';
import type { CarSpec } from '../data/cars';
import { FAULTS, type FaultId, type FixOption } from '../data/faults';
import { LINES } from '../data/lines';
import type { Product } from '../data/shops';
import {
  AMBULANCE_FEE, FUEL_PRICE, GAME_MIN_PER_SEC, MAX_X, START_CLOCK, START_MONEY, engineRpm, faultRatePerKm, fixChance,
  fixCost, fuelPerMeter, nextFaultGap, pickFault, towCost, wearAfterFix, type PartQuality,
} from './rules';

export type Tone = 'info' | 'good' | 'bad';
export type SpendCategory = 'fuel' | 'repairs' | 'food' | 'fines' | 'tow' | 'tips';
export type EndReason = 'broke' | 'arrest' | 'quit' | 'hospital';

export interface DriveInput { throttle: number; brake: number; steer: number }

export interface SessionEvents extends Record<string, unknown> {
  toast: { text: string; tone: Tone };
  fault: { id: FaultId };
  fixed: { id: FaultId; temp: boolean };
  spend: { amount: number; cat: SpendCategory };
  sound: { name: 'cash' | 'crash' | 'start' | 'fail' | 'thud' | 'wrench' | 'pump' | 'cough' | 'fanfare' };
  over: { reason: EndReason };
  achievement: { id: string };
}

export interface ActiveFault { id: FaultId; at: number }

export class Session {
  readonly ev = new Emitter<SessionEvents>();
  money = START_MONEY;
  fuel: number;
  /** المسافة على الطريق بالمتر */
  s = 0;
  maxS = 0;
  x = 3.4;
  v = 0;
  yaw = 0;
  temp = 40;
  throttle = 0;
  rpm = 0;
  gear = 0;
  clock = START_CLOCK;
  needs = { hunger: 85, thirst: 80, bladder: 90 };
  private needZeroMin = 0;
  readonly faults = new Map<FaultId, ActiveFault>();
  private wear: Partial<Record<FaultId, number>> = {};
  private serviceUntil = 0;
  private nextFaultAt: number;
  private tempReturn = new Map<FaultId, number>();
  hasSpare = true;
  engineOn = true;
  /** وقف إجباري (قايمة مفتوحة، زقة، ونش...) */
  frozen = false;
  ended: EndReason | null = null;
  readonly spent: Record<SpendCategory, number> = { fuel: 0, repairs: 0, food: 0, fines: 0, tow: 0, tips: 0 };
  readonly stats = { faults: 0, crashes: 0, pushes: 0, shops: 0, lastIncidentS: 0 };
  private crashCooldown = 0;

  constructor(readonly car: CarSpec, readonly paint: number) {
    this.fuel = Math.round(car.tank * 0.45);
    this.nextFaultAt = 600 + nextFaultGap(this.faultRate(), Math.random());
  }

  get km() { return this.maxS / 1000; }
  get kmh() { return this.v * 3.6; }
  get hasStopFault() { for (const f of this.faults.values()) if (FAULTS[f.id].effects.includes('stop')) return true; return false; }
  has(effect: 'slow' | 'noise' | 'heat' | 'weakBrake') { for (const f of this.faults.values()) if (FAULTS[f.id].effects.includes(effect)) return true; return false; }
  get topSpeed() {
    let t = this.car.top;
    if (this.has('slow')) t *= 0.55;
    if (this.needs.hunger <= 0) t *= 0.8;
    return t;
  }
  get isNight() { const h = (this.clock / 60) % 24; return h < 5.8 || h > 18.3; }

  private faultRate() { return faultRatePerKm(this.car, this.km, this.s < this.serviceUntil ? 0.45 : 1); }

  // ---------------- السواقة ----------------
  update(dt: number, input: DriveInput): void {
    if (this.ended) return;
    this.crashCooldown = Math.max(0, this.crashCooldown - dt);
    const running = this.engineOn && !this.hasStopFault && !this.frozen;
    const throttle = running ? input.throttle : 0;
    this.throttle = throttle;

    // السرعة
    const top = this.topSpeed;
    let a = 0;
    if (throttle > 0) a += this.car.acc * throttle * Math.max(0, 1 - (this.v / top) ** 2);
    const brakeForce = this.has('weakBrake') ? 3.2 : 9;
    if (input.brake > 0) {
      if (this.v > 0.3) a -= brakeForce * input.brake;
      else if (running) a -= 2.5 * input.brake * Math.max(0, 1 + this.v / 4); // رجوع لورا بالراحة
    }
    a -= 0.012 * this.v * Math.abs(this.v) + (throttle ? 0 : 0.35 * Math.sign(this.v));
    if (this.v > top) a -= (this.v - top) * 1.5;
    const vPrev = this.v;
    this.v += a * dt;
    if (input.brake <= 0 && throttle <= 0 && Math.sign(this.v) !== Math.sign(vPrev) && vPrev !== 0) this.v = 0;
    if (Math.abs(this.v) < 0.05 && !throttle && !input.brake) this.v = 0;
    if (this.frozen) this.v *= Math.max(0, 1 - 4 * dt);

    // الدريكسيون
    const sv = Math.min(Math.abs(this.v), 14) * Math.sign(this.v);
    let xRate = input.steer * sv * 0.38;
    if (this.faults.has('tire') && this.v > 1) xRate += 0.35;
    this.x += xRate * dt;
    if (Math.abs(this.x) > MAX_X) {
      this.x = clamp(this.x, -MAX_X, MAX_X);
      if (Math.abs(this.v) > 4) { this.v *= 1 - 1.5 * dt; }
    }
    this.yaw = Math.abs(this.v) > 0.2 ? Math.atan2(xRate, Math.abs(this.v)) * Math.sign(this.v) : 0;

    const ds = this.v * dt;
    this.s += ds;
    if (this.s > this.maxS) {
      const prevKm = Math.floor(this.maxS / 1000);
      this.maxS = this.s;
      const k = Math.floor(this.maxS / 1000);
      if (k > prevKm) this.milestone(k);
    }

    // البنزين
    if (running) {
      this.fuel -= Math.abs(ds) * fuelPerMeter(this.car, throttle, this.has('slow')) + 0.00025 * dt;
      if (this.fuel <= 0) { this.fuel = 0; this.addFault('fuel'); }
    }

    // الحرارة
    const heatFault = this.has('heat');
    const target = running ? 72 + (this.v / this.car.top) * 16 * this.car.heat + (heatFault ? 55 : 0) + (this.isDaytimeHot ? 4 : 0) : 38;
    this.temp += (target - this.temp) * (heatFault ? 0.035 : 0.06) * dt;
    if (this.temp > 112 && running) this.addFault('overheat');

    const r = engineRpm(this.car, this.v, throttle, running);
    this.rpm = r.rpm; this.gear = r.gear;

    // الأعطال العشوائية
    if (running && this.v > 3 && this.s >= this.nextFaultAt) {
      const id = pickFault(this.car, Math.random(), this.wear, new Set(this.faults.keys()));
      if (id) this.addFault(id);
      this.scheduleNextFault();
    }
    for (const [id, at] of this.tempReturn) {
      if (this.s >= at && running) { this.tempReturn.delete(id); this.addFault(id, 'الحل المؤقت ما استحملش! '); }
    }

    this.tick(dt);
  }

  /** العربية بتتزق (الماتور طافي): السرعة بتيجي من الناس */
  pushMove(dt: number, v: number): void {
    this.v = v;
    this.yaw = 0;
    this.s += v * dt;
    if (this.s > this.maxS) this.maxS = this.s;
    this.rpm = 0; this.gear = 0; this.throttle = 0;
    this.tick(dt);
  }

  private get isDaytimeHot() { const h = (this.clock / 60) % 24; return h > 11 && h < 16; }

  /** الوقت والاحتياجات (بيشتغل حتى والعربية واقفة) */
  tick(dt: number, extraMinutes = 0): void {
    if (this.ended) return;
    const min = dt * GAME_MIN_PER_SEC + extraMinutes;
    this.clock += min;
    const n = this.needs;
    n.hunger = clamp(n.hunger - (min * 100) / 360, 0, 100);
    n.thirst = clamp(n.thirst - (min * 100) / (this.isDaytimeHot ? 200 : 260), 0, 100);
    n.bladder = clamp(n.bladder - (min * 100) / 320, 0, 100);
    if (n.hunger <= 0 || n.thirst <= 0 || n.bladder <= 0) {
      this.needZeroMin += min;
      if (this.needZeroMin > 25) this.faint();
    } else this.needZeroMin = 0;
  }

  private faint() {
    this.needZeroMin = 0;
    this.v = 0;
    this.ev.emit('toast', { text: 'الأسطى أغمى عليه من التعب! الإسعاف جت', tone: 'bad' });
    if (!this.pay(AMBULANCE_FEE, 'fines', true)) { this.end('hospital'); return; }
    this.needs.hunger = Math.max(this.needs.hunger, 60);
    this.needs.thirst = Math.max(this.needs.thirst, 60);
    this.needs.bladder = 100;
    this.tick(0, 90);
  }

  private milestone(km: number) {
    if ([1, 5, 10, 25, 50, 100].includes(km)) this.ev.emit('achievement', { id: `km${km}` });
    if (km - this.stats.lastIncidentS / 1000 >= 5) { this.stats.lastIncidentS = this.s; this.ev.emit('achievement', { id: 'clean5' }); }
  }

  private scheduleNextFault() { this.nextFaultAt = this.s + nextFaultGap(this.faultRate(), Math.random()); }

  // ---------------- الأعطال ----------------
  addFault(id: FaultId, prefix = ''): void {
    if (this.faults.has(id) || this.ended) return;
    this.faults.set(id, { id, at: this.s });
    this.stats.faults++;
    this.stats.lastIncidentS = this.s;
    const f = FAULTS[id];
    if (f.effects.includes('stop')) this.ev.emit('sound', { name: 'cough' });
    this.ev.emit('toast', { text: `${prefix}${f.name}: ${f.symptom}`, tone: 'bad' });
    this.ev.emit('fault', { id });
    if (this.stats.faults === 5) this.ev.emit('achievement', { id: 'faults5' });
  }

  /** الخيارات المتاحة لعطل معين: في المحل ولا على الطريق */
  options(id: FaultId, atShop: boolean): FixOption[] {
    return FAULTS[id].fixes.filter((o) => (o.atShop ? atShop : true) && (!o.spare || this.hasSpare) && (!o.push || !atShop));
  }

  /** تنفيذ تصليح: بيرجع نجح ولا لأ، أو null لو الفلوس مش كفاية */
  repair(id: FaultId, opt: FixOption, quality: PartQuality = 'original'): boolean | null {
    const cost = fixCost(opt, this.car, quality);
    if (cost > 0 && !this.pay(cost, 'repairs')) return null;
    if (opt.wait) this.tick(0, 15);
    else this.tick(0, opt.atShop ? 25 : 8);
    if (opt.spare) this.hasSpare = false;
    if (opt.cool) this.temp = 60;
    if (opt.jerry) this.fuel += 5;
    if (opt.push) this.stats.pushes++;
    const ok = Math.random() < fixChance(opt, quality);
    if (!ok) { this.ev.emit('sound', { name: 'fail' }); this.ev.emit('toast', { text: R.pick(LINES.fail), tone: 'bad' }); return false; }
    this.faults.delete(id);
    this.tempReturn.delete(id);
    this.wear[id] = wearAfterFix(opt, quality);
    if (opt.temp && Math.random() < 0.65) this.tempReturn.set(id, this.s + R.range(700, 2600));
    if (id === 'overheat' || id === 'leak' || id === 'belt') this.temp = Math.min(this.temp, 70);
    this.ev.emit('sound', { name: 'start' });
    this.ev.emit('toast', { text: R.pick(LINES.ok), tone: 'good' });
    this.ev.emit('fixed', { id, temp: !!opt.temp });
    if (opt.push) this.ev.emit('achievement', { id: 'push' });
    return true;
  }

  /** أقل حاجة ممكن تعملها لعطل واقف (عشان نعرف لو اللاعب اتزنق) */
  cheapestWayOut(id: FaultId, towMeters: number): number {
    const costs = this.options(id, false).map((o) => fixCost(o, this.car, 'cheap'));
    if (towMeters >= 0) costs.push(towCost(towMeters) + Math.min(...this.options(id, true).filter((o) => o.atShop).map((o) => fixCost(o, this.car, 'cheap')), Infinity));
    return Math.min(...costs);
  }

  /** لو العربية واقفة ومفيش فلوس لأي حل -> خلصت */
  checkStranded(towMeters: number): void {
    for (const f of this.faults.values()) {
      if (!FAULTS[f.id].effects.includes('stop')) continue;
      if (this.cheapestWayOut(f.id, towMeters) > this.money) { this.end('broke'); return; }
    }
  }

  tow(meters: number): boolean {
    if (!this.pay(towCost(meters), 'tow')) return false;
    this.s += meters;
    if (this.s > this.maxS) this.maxS = this.s;
    this.v = 0;
    this.x = 5.4;
    this.tick(0, 20 + meters / 60);
    this.ev.emit('achievement', { id: 'tow' });
    return true;
  }

  /** صيانة دورية: بتقلل الأعطال للـ ١٢ كيلو الجايين */
  service(): boolean {
    const cost = Math.round((700 * this.car.parts) / 5) * 5;
    if (!this.pay(cost, 'repairs')) return false;
    this.serviceUntil = this.s + 12000;
    for (const k of Object.keys(this.wear) as FaultId[]) this.wear[k] = Math.min(this.wear[k]!, 1);
    this.scheduleNextFault();
    this.tick(0, 45);
    this.ev.emit('toast', { text: 'العربية اتعملها صيانة.. هتريّحك شوية', tone: 'good' });
    return true;
  }
  get serviceCost() { return Math.round((700 * this.car.parts) / 5) * 5; }
  get serviced() { return this.s < this.serviceUntil; }

  buySpare(): boolean {
    if (this.hasSpare || !this.pay(400, 'repairs')) return false;
    this.hasSpare = true;
    return true;
  }

  // ---------------- الفلوس والمشتريات ----------------
  pay(amount: number, cat: SpendCategory, force = false): boolean {
    if (amount <= 0) return true;
    if (this.money < amount && !force) { this.ev.emit('toast', { text: 'الفلوس مش مكفية!', tone: 'bad' }); return false; }
    if (this.money < amount) return false;
    this.money -= amount;
    this.spent[cat] += amount;
    this.ev.emit('spend', { amount, cat });
    this.ev.emit('sound', { name: 'cash' });
    return true;
  }

  refuel(liters: number): boolean {
    const room = this.car.tank - this.fuel;
    const l = Math.min(liters, room);
    if (l <= 0.05) { this.ev.emit('toast', { text: 'التانك مليان', tone: 'info' }); return false; }
    if (!this.pay(Math.round(l * FUEL_PRICE), 'fuel')) return false;
    this.fuel += l;
    this.faults.delete('fuel');
    this.tick(0, 4);
    this.ev.emit('sound', { name: 'pump' });
    return true;
  }
  /** أقصى لترات تقدر تدفع تمنها */
  get affordableLiters() { return Math.min(this.car.tank - this.fuel, Math.floor(this.money / FUEL_PRICE)); }

  buy(p: Product): boolean {
    if (!this.pay(p.price, 'food')) return false;
    const n = this.needs;
    n.hunger = clamp(n.hunger + (p.hunger ?? 0), 0, 100);
    n.thirst = clamp(n.thirst + (p.thirst ?? 0), 0, 100);
    n.bladder = clamp(n.bladder + (p.toilet ?? 0), 0, 100);
    this.tick(0, 6);
    return true;
  }

  // ---------------- الحوادث ----------------
  crash(otherSpeed: number): void {
    if (this.crashCooldown > 0) return;
    this.crashCooldown = 2.5;
    const impact = Math.abs(this.v) * 3.6 + otherSpeed * 3.6 * 0.5;
    this.v *= -0.25;
    this.stats.crashes++;
    this.stats.lastIncidentS = this.s;
    this.ev.emit('sound', { name: 'crash' });
    if (impact < 8) { this.ev.emit('toast', { text: 'حكّة خفيفة.. عدّت على خير', tone: 'info' }); return; }
    const cost = Math.round((150 + impact * 12) / 10) * 10;
    this.ev.emit('toast', { text: `${R.pick(LINES.crash)} ${cost.toLocaleString('ar-EG')} جنيه`, tone: 'bad' });
    if (!this.pay(cost, 'fines', true)) this.end('broke');
    if (impact > 35 && Math.random() < 0.5) this.addFault(R.pick(['shocks', 'leak', 'exhaust', 'tire'] as const));
  }

  hitPedestrian(): void {
    if (this.crashCooldown > 0) return;
    this.crashCooldown = 3;
    const kmh = Math.abs(this.kmh);
    this.ev.emit('sound', { name: 'thud' });
    this.v = 0;
    this.stats.lastIncidentS = this.s;
    if (kmh >= 25) { this.ev.emit('toast', { text: 'خبطت واحد ماشي! البوليس جه وقبض عليك', tone: 'bad' }); this.end('arrest'); return; }
    const cost = Math.round((200 + kmh * 25) / 10) * 10;
    this.ev.emit('toast', { text: `الحمد لله جت سليمة.. دفعت مصاريف الكشف ${cost.toLocaleString('ar-EG')} جنيه`, tone: 'bad' });
    if (!this.pay(cost, 'fines', true)) this.end('broke');
  }

  end(reason: EndReason): void {
    if (this.ended) return;
    this.ended = reason;
    this.v = 0;
    this.ev.emit('over', { reason });
  }
}
