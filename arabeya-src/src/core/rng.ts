// مولد أرقام عشوائية بـ seed (عشان الشارع يتبني بنفس الشكل لو رجعت لنفس المكان)
export class Rng {
  private s: number;
  constructor(seed: number) { this.s = (seed >>> 0) || 0x9e3779b9; }
  /** mulberry32 */
  next(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a: number, b: number): number { return a + this.next() * (b - a); }
  int(a: number, b: number): number { return Math.floor(this.range(a, b + 1)); }
  pick<T>(arr: readonly T[]): T { return arr[Math.floor(this.next() * arr.length)]!; }
  chance(p: number): boolean { return this.next() < p; }
}

/** هاش بسيط لرقمين -> seed */
export const hash2 = (a: number, b: number): number => {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  return (h ^ (h >>> 13)) >>> 0;
};

/** العشوائي العام للعبة (مش محتاج seed) */
export const R = {
  range: (a: number, b: number) => a + Math.random() * (b - a),
  int: (a: number, b: number) => Math.floor(a + Math.random() * (b - a + 1)),
  pick: <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)]!,
  chance: (p: number) => Math.random() < p,
};
