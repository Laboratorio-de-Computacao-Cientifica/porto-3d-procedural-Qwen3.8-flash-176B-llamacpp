import { describe, it, expect } from "vitest";

import { SeededRandom } from "../../src/core/SeededRandom.js";
import { EventBus } from "../../src/core/EventBus.js";
import { clamp01, easeInOut, lerp } from "../../src/simulation/Easing.js";

describe("SeededRandom", () => {
  it("is reproducible for the same seed", () => {
    const a = new SeededRandom(42);
    const b = new SeededRandom(42);
    const seqA = Array.from({ length: 50 }, () => a.next());
    const seqB = Array.from({ length: 50 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it("differs for different seeds", () => {
    const a = new SeededRandom(1).next();
    const b = new SeededRandom(2).next();
    expect(a).not.toBe(b);
  });

  it("keeps values in range", () => {
    const r = new SeededRandom(7);
    for (let i = 0; i < 500; i++) {
      const v = r.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
      expect(r.range(-5, 5)).toBeGreaterThanOrEqual(-5);
      expect(r.range(-5, 5)).toBeLessThan(5);
      const n = r.int(3, 6);
      expect(Number.isInteger(n)).toBe(true);
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(6);
    }
  });

  it("shuffle is a permutation and deterministic", () => {
    const items = Array.from({ length: 20 }, (_, i) => i);
    const s1 = new SeededRandom(9);
    const s2 = new SeededRandom(9);
    const a = [...items];
    const b = [...items];
    s1.shuffle(a);
    s2.shuffle(b);
    expect(a).toEqual(b);
    expect([...a].sort((x, y) => x - y)).toEqual(items);
  });
});

describe("EventBus", () => {
  it("delivers events and unsubscribes", () => {
    const bus = new EventBus<string>();
    let hits = 0;
    const off = bus.on("X", () => hits++);
    bus.emit("X");
    off();
    bus.emit("X");
    expect(hits).toBe(1);
  });
});

describe("Easing", () => {
  it("clamps and eases monotonically", () => {
    expect(clamp01(-1)).toBe(0);
    expect(clamp01(2)).toBe(1);
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(1)).toBe(1);
    const mid = easeInOut(0.5);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
    expect(easeInOut(0.25)).toBeLessThan(easeInOut(0.75));
    expect(lerp(10, 20, 0.5)).toBe(15);
  });
});
