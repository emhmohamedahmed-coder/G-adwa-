import { describe, expect, it } from 'vitest';
import { CARS } from '../src/data/cars';
import { FAULTS } from '../src/data/faults';
import { engineRpm, faultRatePerKm, fixCost, nextFaultGap, pickFault, towCost } from '../src/game/rules';
import { Session } from '../src/game/session';
import { Rng } from '../src/core/rng';

const fiat = CARS.find((c) => c.id === 'fiat')!;
const lanos = CARS.find((c) => c.id === 'lanos')!;

describe('rules', () => {
  it('less reliable cars break more often, and wear grows with distance', () => {
    expect(faultRatePerKm(fiat, 0, 1)).toBeGreaterThan(faultRatePerKm(lanos, 0, 1));
    expect(faultRatePerKm(fiat, 50, 1)).toBeGreaterThan(faultRatePerKm(fiat, 0, 1));
    expect(faultRatePerKm(fiat, 0, 0.45)).toBeLessThan(faultRatePerKm(fiat, 0, 1));
  });
  it('fault gap is at least 250m and finite', () => {
    expect(nextFaultGap(0.4, 0)).toBe(250);
    expect(Number.isFinite(nextFaultGap(0.4, 1))).toBe(true);
  });
  it('cheap parts cost less than original', () => {
    const opt = FAULTS.battery.fixes.find((o) => o.parts)!;
    expect(fixCost(opt, fiat, 'cheap')).toBeLessThan(fixCost(opt, fiat, 'original'));
    expect(fixCost(FAULTS.tire.fixes[1]!, fiat)).toBe(75);
  });
  it('pickFault never returns an active or zero-weight fault', () => {
    const rng = new Rng(7);
    for (let i = 0; i < 500; i++) {
      const id = pickFault(fiat, rng.next(), {}, new Set(['battery']));
      expect(id).not.toBe('battery');
      expect(id).not.toBe('fuel');
      expect(id).not.toBe('overheat');
    }
  });
  it('tow cost grows with distance', () => {
    expect(towCost(1000)).toBeGreaterThan(towCost(100));
  });
  it('rpm stays between idle and redline', () => {
    for (let v = 0; v < fiat.top; v += 0.5) {
      const { rpm } = engineRpm(fiat, v, 1, true);
      expect(rpm).toBeGreaterThanOrEqual(fiat.idleRpm);
      expect(rpm).toBeLessThanOrEqual(fiat.redline);
    }
  });
});

describe('session', () => {
  it('drives forward, burns fuel and counts distance', () => {
    const s = new Session(lanos, lanos.paint);
    const fuel0 = s.fuel;
    for (let i = 0; i < 600; i++) s.update(1 / 60, { throttle: 1, brake: 0, steer: 0 });
    expect(s.v).toBeGreaterThan(10);
    expect(s.maxS).toBeGreaterThan(50);
    expect(s.fuel).toBeLessThan(fuel0);
  });
  it('a stop fault halts the engine and a fix clears it', () => {
    const s = new Session(fiat, fiat.paint);
    s.addFault('clutch');
    expect(s.hasStopFault).toBe(true);
    const opt = s.options('clutch', true)[0]!;
    expect(s.repair('clutch', opt, 'original')).toBe(true);
    expect(s.hasStopFault).toBe(false);
    expect(s.spent.repairs).toBeGreaterThan(0);
  });
  it('cannot pay more than it has', () => {
    const s = new Session(fiat, fiat.paint);
    s.money = 50;
    expect(s.pay(100, 'fuel')).toBe(false);
    expect(s.money).toBe(50);
  });
  it('ends the game when stranded with no money', () => {
    const s = new Session(fiat, fiat.paint);
    s.money = 0;
    s.addFault('clutch');
    s.checkStranded(300);
    expect(s.ended).toBe('broke');
  });
  it('hitting a pedestrian fast means arrest', () => {
    const s = new Session(fiat, fiat.paint);
    s.v = 12;
    s.hitPedestrian();
    expect(s.ended).toBe('arrest');
  });
  it('refuel is capped by the tank', () => {
    const s = new Session(fiat, fiat.paint);
    s.refuel(999);
    expect(s.fuel).toBeCloseTo(fiat.tank, 5);
  });
});
