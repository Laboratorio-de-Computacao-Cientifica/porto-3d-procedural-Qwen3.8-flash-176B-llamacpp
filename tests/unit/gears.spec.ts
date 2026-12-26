import { describe, it, expect } from "vitest";

import { PlanetaryGear, pitchRadius } from "../../src/simulation/GearTrain.js";

describe("PlanetaryGear", () => {
  const gear = new PlanetaryGear({ sunTeeth: 18, planetTeeth: 12, planetCount: 3 });

  it("derives the ring tooth count from the geometry", () => {
    expect(gear.ringTeeth).toBe(42);
    expect(gear.isAssemblable).toBe(true);
  });

  it("orbits the carrier at the Willis ratio", () => {
    // Ring fixed: ω_c / ω_s = N_s / (N_s + N_r).
    expect(gear.carrierAngle(Math.PI * 2)).toBeCloseTo((Math.PI * 2 * 18) / 60);
  });

  it("keeps the planets meshed with the fixed ring and the sun", () => {
    const rSun = pitchRadius(gear.sunTeeth, 0.16);
    const rPlanet = pitchRadius(gear.planetTeeth, 0.16);
    for (const sun of [0.3, 1.7, 4.2]) {
      const c = gear.carrierAngle(sun);
      const abs = c + gear.planetSpin(sun);
      const vCenter = c * (rSun + rPlanet);
      // No slip at the fixed ring (outer contact) and at the sun (inner contact).
      expect(vCenter + abs * rPlanet).toBeCloseTo(0, 6);
      expect(vCenter - abs * rPlanet).toBeCloseTo(sun * rSun, 6);
    }
  });

  it("spaces planets evenly around the sun", () => {
    const a = gear.orbitAngle(1.1, 0);
    const b = gear.orbitAngle(1.1, 1);
    expect(b - a).toBeCloseTo((Math.PI * 2) / 3);
  });

  it("computes pitch radii from the module", () => {
    expect(pitchRadius(18, 0.16)).toBeCloseTo(1.44);
  });
});
