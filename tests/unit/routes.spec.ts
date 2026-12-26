import { describe, it, expect } from "vitest";

import { Route } from "../../src/simulation/RouteManager.js";
import { VehicleController } from "../../src/simulation/VehicleController.js";

const LOOP = [
  { x: -80, y: 2, z: 40 },
  { x: 80, y: 2, z: 40 },
  { x: 95, y: 2, z: 44 },
  { x: 95, y: 2, z: 66 },
  { x: 80, y: 2, z: 70 },
  { x: -80, y: 2, z: 70 },
  { x: -95, y: 2, z: 66 },
  { x: -95, y: 2, z: 44 },
];

describe("Route", () => {
  const route = new Route(LOOP);

  it("has positive length near the polygon perimeter", () => {
    expect(route.length).toBeGreaterThan(400);
    expect(route.length).toBeLessThan(650);
  });

  it("samples continuously along the loop", () => {
    let acc = 0;
    let prev = route.sample(0).pos;
    for (let d = 0; d <= route.length; d += 1) {
      const s = route.sample(d).pos;
      acc += Math.hypot(s.x - prev.x, s.y - prev.y, s.z - prev.z);
      prev = s;
    }
    // Chord-sum must track arc length closely.
    expect(Math.abs(acc - route.length)).toBeLessThan(5);
  });

  it("wraps distances beyond the length", () => {
    const a = route.sample(12.5).pos;
    const b = route.sample(route.length + 12.5).pos;
    expect(a.x).toBeCloseTo(b.x);
    expect(a.z).toBeCloseTo(b.z);
  });
});

describe("VehicleController", () => {
  it("moves at base speed scaled by sim speed", () => {
    const v = new VehicleController(new Route(LOOP), 10);
    v.update(1, 1);
    expect(v.distance).toBeCloseTo(10);
    v.update(1, 2);
    expect(v.distance).toBeCloseTo(30);
  });

  it("does not move while paused", () => {
    const v = new VehicleController(new Route(LOOP), 10);
    v.paused = true;
    v.update(10, 1);
    expect(v.distance).toBe(0);
  });

  it("a faster follower is clamped to 12 m behind the leader", () => {
    const route = new Route(LOOP);
    const leader = new VehicleController(route, 20, 100);
    const follower = new VehicleController(route, 40, 80);
    for (let i = 0; i < 5; i++) {
      leader.update(1, 1);
      follower.update(1, 1, [leader]);
    }
    // Follower would catch up; spacing rule pins it exactly 12 m behind.
    expect(follower.distance).toBeCloseTo(leader.distance - 12);
  });
});

describe("VehicleController heading", () => {
  it("points a +X-forward model along the route tangent", () => {
    const route = new Route(LOOP);
    const v = new VehicleController(route, 10);
    for (let d = 0; d < route.length; d += 7.5) {
      v.distance = d;
      const { heading } = v.pose();
      const t = route.sample(d).tangent;
      // rotation.y = θ maps local +X to (cos θ, 0, -sin θ).
      const fx = Math.cos(heading);
      const fz = -Math.sin(heading);
      expect(fx * t.x + fz * t.z).toBeCloseTo(1, 5);
    }
  });
});
