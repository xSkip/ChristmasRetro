import { describe, expect, it } from 'vitest';
import { drawSecretSanta, handoverOrder, isValidAssignment } from '../src/game/santa';

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

describe('Secret Santa draw (FA-80)', () => {
  it('never violates the rules in 10,000 draws for 3–12 elves', () => {
    for (let n = 3; n <= 12; n++) {
      for (let i = 0; i < 1000; i++) {
        const a = drawSecretSanta(n);
        expect(isValidAssignment(a)).toBe(true);
      }
    }
  });

  it('produces one single chain so the handover can follow it', () => {
    const rng = seeded(42);
    for (let n = 2; n <= 12; n++) {
      const a = drawSecretSanta(n, rng);
      const order = handoverOrder(a);
      expect(order).toHaveLength(n);
      for (let i = 0; i < n - 1; i++) expect(a[order[i]]).toBe(order[i + 1]);
      expect(a[order[n - 1]]).toBe(order[0]);
    }
  });

  it('is not always the same assignment', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) seen.add(drawSecretSanta(5).join());
    expect(seen.size).toBeGreaterThan(10);
  });

  it('rejects fewer than 2 elves', () => {
    expect(() => drawSecretSanta(1)).toThrow();
  });

  it('detects invalid assignments', () => {
    expect(isValidAssignment([0, 1, 2])).toBe(false); // self
    expect(isValidAssignment([1, 0, 0])).toBe(false); // duplicate receiver
    expect(isValidAssignment([1, 2, 5])).toBe(false); // out of range
    expect(isValidAssignment([1])).toBe(false);
    expect(isValidAssignment([1, 2, 0])).toBe(true);
  });

  it('handoverOrder covers every elf even for multi-cycle input', () => {
    expect(handoverOrder([1, 0, 3, 2]).sort()).toEqual([0, 1, 2, 3]);
  });
});
