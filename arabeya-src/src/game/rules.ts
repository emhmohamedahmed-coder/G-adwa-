// ================= قوانين اللعبة (أرقام ومعادلات بحتة — متختبرة في tests/) =================
import type { CarSpec } from '../data/cars';
import { FAULTS, FAULT_IDS, type FaultId, type FixOption } from '../data/faults';

export const START_MONEY = 5000;
export const FUEL_PRICE = 20;
/** دقايق اللعبة اللي بتعدي في كل ثانية حقيقية */
export const GAME_MIN_PER_SEC = 1 / 3;
export const START_CLOCK = 7 * 60;
export const AMBULANCE_FEE = 600;
export const HIT_ARREST_KMH = 25;
export const MAX_X = 6.6;

export type PartQuality = 'original' | 'cheap';

/** معدل الأعطال لكل كيلو: العربية الأقل اعتمادية بتعطل أكتر، وكل ما تمشي أكتر بتتعب */
export function faultRatePerKm(car: CarSpec, km: number, serviceBonus: number): number {
  const base = (1 - car.rel) * 1.5;
  const age = 1 + Math.min(km, 150) / 22;
  return base * age * serviceBonus;
}

/** المسافة لحد العطل الجاي (توزيع أُسّي) بالمتر */
export function nextFaultGap(rate: number, u: number): number {
  const km = -Math.log(1 - Math.min(u, 0.999999)) / Math.max(rate, 1e-3);
  return Math.max(250, km * 1000);
}

/** اختيار عطل حسب الأوزان ونوع العربية وحالة القطع */
export function pickFault(car: CarSpec, u: number, wear: Partial<Record<FaultId, number>>, active: ReadonlySet<FaultId>): FaultId | null {
  const pool: [FaultId, number][] = [];
  for (const id of FAULT_IDS) {
    const f = FAULTS[id];
    if (!f.weight || active.has(id)) continue;
    let w = f.weight * (wear[id] ?? 1);
    if (f.kind === 'elec' && car.id === 'lanos') w *= 1.8;
    if (id === 'leak' || id === 'belt') w *= car.heat;
    pool.push([id, w]);
  }
  const total = pool.reduce((a, [, w]) => a + w, 0);
  if (!total) return null;
  let r = u * total;
  for (const [id, w] of pool) if ((r -= w) < 0) return id;
  return pool[pool.length - 1]![0];
}

/** سعر خيار التصليح */
export function fixCost(opt: FixOption, car: CarSpec, quality: PartQuality = 'original'): number {
  if (!opt.parts) return opt.cost;
  const q = quality === 'cheap' ? 0.55 : 1;
  return Math.round((opt.cost * car.parts * q) / 5) * 5;
}

/** احتمال النجاح بعد أثر جودة القطع */
export function fixChance(opt: FixOption, quality: PartQuality = 'original'): number {
  return opt.parts && quality === 'cheap' ? Math.max(0.5, opt.ok - 0.1) : opt.ok;
}

/** أثر جودة القطعة على تكرار نفس العطل */
export function wearAfterFix(opt: FixOption, quality: PartQuality): number {
  if (opt.temp) return 1.6;
  if (!opt.parts) return 0.8;
  return quality === 'cheap' ? 2.2 : 0.3;
}

/** أجرة الونش */
export const towCost = (meters: number) => Math.round((150 + Math.max(0, meters) * 0.35) / 5) * 5;

/** استهلاك البنزين باللتر لكل متر */
export function fuelPerMeter(car: CarSpec, throttle: number, slowFault: boolean): number {
  return car.cons * 0.0009 * (1 + 0.5 * throttle) * (slowFault ? 1.25 : 1);
}

/** رقم اللفات للصوت والعداد */
export function engineRpm(car: CarSpec, v: number, throttle: number, running: boolean): { rpm: number; gear: number } {
  if (!running) return { rpm: 0, gear: 0 };
  const top = car.top, bands = [0, 0.2, 0.42, 0.68, 1.01];
  const sp = Math.max(0, v) / top;
  let g = 1;
  while (g < 4 && sp > bands[g]!) g++;
  const lo = bands[g - 1]!, hi = bands[g]!;
  const frac = Math.min(1, (sp - lo) / (hi - lo));
  const span = car.redline - car.idleRpm;
  const rpm = v < 0.5 ? car.idleRpm + throttle * span * 0.35 : car.idleRpm + span * (0.25 + 0.65 * frac) + throttle * 250;
  return { rpm: Math.min(car.redline, rpm), gear: v < 0.3 ? 0 : g };
}
