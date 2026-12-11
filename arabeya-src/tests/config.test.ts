import { describe, expect, it } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { CARS, FAULTS, SHOP, START_MONEY, FUEL_PRICE } from '../src/config';

describe('بيانات اللعبة', () => {
  it('كل العربيات أرقامها منطقية', () => {
    const ids = new Set<string>();
    for (const c of CARS) {
      expect(ids.has(c.id), `id مكرر: ${c.id}`).toBe(false);
      ids.add(c.id);
      expect(c.rel).toBeGreaterThan(0); expect(c.rel).toBeLessThanOrEqual(1);
      expect(c.top).toBeGreaterThan(10); expect(c.tank).toBeGreaterThan(20);
      expect(c.redline).toBeGreaterThan(c.idle);
    }
  });
  it('كل عطل بيتصلّح في محل موجود وليه حل واحد على الأقل', () => {
    for (const [id, f] of Object.entries(FAULTS)) {
      expect(SHOP[f.place], `${id} → ${f.place}`).toBeDefined();
      expect(f.fix.length, id).toBeGreaterThan(0);
      for (const o of f.fix) {
        expect(o.ok).toBeGreaterThan(0); expect(o.ok).toBeLessThanOrEqual(1);
        expect(o.cost).toBeGreaterThanOrEqual(0);
        expect(o.cost, `${id}: ${o.t} أغلى من فلوس البداية`).toBeLessThan(START_MONEY);
      }
    }
  });
  it('فيه أعطال بتيجي عشوائي', () => {
    expect(Object.values(FAULTS).filter((f) => f.w > 0).length).toBeGreaterThan(8);
  });
  it('سعر البنزين يسمح بتانك كامل من فلوس البداية', () => {
    for (const c of CARS) expect(c.tank * FUEL_PRICE).toBeLessThan(START_MONEY / 2);
  });
  it('ملفات الصوت والموديلات موجودة', () => {
    for (const f of ['people/animated_man.glb', 'people/animated_woman.glb', 'animals/donkey.glb', 'animals/horse.glb', 'snd/engine_main.mp3', 'snd/Car_Horn.mp3']) {
      const p = `public/assets/${f}`;
      expect(existsSync(p), p).toBe(true);
      expect(statSync(p).size).toBeGreaterThan(1000);
    }
  });
});
