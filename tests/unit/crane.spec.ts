import { describe, it, expect } from "vitest";

import { CraneController } from "../../src/simulation/CraneController.js";

type Stage = string;
const ORDER = ["position", "descend", "attach", "raise", "transport", "descend-load", "detach", "retract"];

describe("CraneController FSM", () => {
  it("stays idle until started", () => {
    const c = new CraneController({ topY: 58, parkZ: 2, minY: 3 }, () => undefined);
    c.update(100, 1);
    expect(c.running).toBe(false);
    expect(c.stageIndex).toBe(0);
  });

  it("walks the full stage cycle and emits events", () => {
    const events: string[] = [];
    const c = new CraneController({ topY: 58, parkZ: 2, minY: 3 }, (e) => events.push(e));
    c.setMission(-17, 18, 14, 4);
    c.start();
    const seen: Stage[] = [];
    for (let i = 0; i < 4000; i++) {
      seen.push(c.stageName);
      c.update(0.1, 1);
      if (c.cyclesCompleted >= 1) break;
    }
    expect(c.cyclesCompleted).toBe(1);
    expect(events).toContain("START");
    expect(events).toContain("PICK");
    expect(events).toContain("DROP");
    expect(events).toContain("CYCLE");
    // Stage order: the cycle visits every stage in the canonical order.
    const first: Stage[] = [];
    for (const s of seen) if (s !== first[first.length - 1]) first.push(s);
    expect(first.slice(0, 8)).toEqual(ORDER);
  });

  it("attach picks and detach drops exactly once per cycle", () => {
    const events: string[] = [];
    const c = new CraneController({ topY: 58, parkZ: 2, minY: 3 }, (e) => events.push(e));
    c.setMission(-17, 18, 14, 4);
    c.start();
    while (c.cyclesCompleted < 1) c.update(0.05, 1);
    expect(events.filter((e) => e === "PICK").length).toBe(1);
    expect(events.filter((e) => e === "DROP").length).toBe(1);
    expect(c.carried).toBe(false);
  });

  it("pause freezes progress; resume continues", () => {
    const c = new CraneController({ topY: 58, parkZ: 2, minY: 3 }, () => undefined);
    c.setMission(-17, 18, 14, 4);
    c.start();
    c.update(1, 1);
    const before = c.progress + c.stageIndex * 100;
    c.paused = true;
    c.update(50, 1);
    expect(c.progress + c.stageIndex * 100).toBe(before);
    c.paused = false;
    c.update(1, 1);
    expect(c.progress + c.stageIndex * 100).toBeGreaterThan(before);
  });

  it("trolley and spreader stay inside mechanical bounds", () => {
    const c = new CraneController({ topY: 58, parkZ: 2, minY: 3 }, () => undefined);
    c.setMission(-40, 32, 14, 4);
    c.start();
    for (let i = 0; i < 6000; i++) {
      c.update(0.05, 1);
      expect(c.spreaderY).toBeGreaterThanOrEqual(3);
      expect(c.spreaderY).toBeLessThanOrEqual(50);
    }
  });
});
