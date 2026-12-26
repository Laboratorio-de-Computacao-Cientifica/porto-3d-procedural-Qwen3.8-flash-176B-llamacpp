// Kinematic vehicle motion along a Route: distance-based, pausable, with
// simple segment-occupancy spacing so vehicles never overlap (memorial 10.4).

import { Route } from "./RouteManager.js";
import type { Vec3 } from "./RouteManager.js";

export class VehicleController {
  distance = 0;
  speedFactor = 1;
  paused = false;

  // baseSpeed m/s; setRoute may adjust per-vehicle spacing.
  baseSpeed: number;

  constructor(
    public route: Route,
    baseSpeed = 6,
    initialDistance = 0,
  ) {
    this.baseSpeed = baseSpeed;
    this.distance = initialDistance;
  }

  update(dt: number, simSpeed: number, followers: VehicleController[] = []): void {
    if (this.paused) return;
    let target = this.distance + this.baseSpeed * this.speedFactor * simSpeed * dt;
    // Keep at least 12 m behind the vehicle ahead on the same loop.
    for (const other of followers) {
      if (other === this || other.paused) continue;
      // Signed gap on the loop: normalize into (-len/2, len/2).
      let ahead = other.distance - target;
      if (ahead < -this.route.length / 2) ahead += this.route.length;
      if (ahead < 12) target = mod(other.distance - 12, this.route.length);
    }
    this.distance = target;
  }

  pose(): { pos: Vec3; heading: number } {
    const s = this.route.sample(this.distance);
    // Models are built with forward along local +X; rotation.y = θ maps +X to
    // (cos θ, 0, -sin θ), so aligning with the tangent needs atan2(-tz, tx).
    return { pos: s.pos, heading: Math.atan2(-s.tangent.z, s.tangent.x) };
  }
}

export function mod(a: number, m: number): number {
  return ((a % m) + m) % m;
}
