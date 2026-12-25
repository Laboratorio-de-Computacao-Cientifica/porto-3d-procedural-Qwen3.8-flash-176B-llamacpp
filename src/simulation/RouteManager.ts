// Closed-loop route along Catmull-Rom style waypoints, sampled by arc length
// so vehicle speed is in meters/second and independent of frame rate.
// Centripetal parameterization avoids curve overshoot at sharp corners.

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

function dist3(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function catmull(p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, t: number): Vec3 {
  // Centripetal Catmull-Rom (De Boor construction), alpha = 0.5.
  const dt01 = Math.max(1e-6, Math.sqrt(dist3(p0, p1)));
  const dt12 = Math.max(1e-6, Math.sqrt(dist3(p1, p2)));
  const dt23 = Math.max(1e-6, Math.sqrt(dist3(p2, p3)));
  const t0 = 0;
  const t1 = t0 + dt01;
  const t2 = t1 + dt12;
  const t3 = t2 + dt23;
  const s = t1 + (t2 - t1) * t;
  const out: Vec3 = { x: 0, y: 0, z: 0 };
  for (const axis of ["x", "y", "z"] as const) {
    const x01 = ((t1 - s) / (t1 - t0)) * p0[axis] + ((s - t0) / (t1 - t0)) * p1[axis];
    const x12 = ((t2 - s) / (t2 - t1)) * p1[axis] + ((s - t1) / (t2 - t1)) * p2[axis];
    const x23 = ((t3 - s) / (t3 - t2)) * p2[axis] + ((s - t2) / (t3 - t2)) * p3[axis];
    const x012 = ((t2 - s) / (t2 - t0)) * x01 + ((s - t0) / (t2 - t0)) * x12;
    const x123 = ((t3 - s) / (t3 - t1)) * x12 + ((s - t1) / (t3 - t1)) * x23;
    out[axis] = ((t2 - s) / (t2 - t1)) * x012 + ((s - t1) / (t2 - t1)) * x123;
  }
  return out;
}

export class Route {
  private samples: Vec3[] = [];
  private tangents: Vec3[] = [];
  private cum: number[] = [];
  length = 0;

  constructor(
    public waypoints: Vec3[],
    public closed = true,
    subdivisions = 16,
  ) {
    const n = this.waypoints.length;
    const get = (i: number): Vec3 => this.waypoints[((i % n) + n) % n]!;
    const segs = closed ? n : n - 1;
    for (let s = 0; s < segs; s++) {
      for (let j = 0; j < subdivisions; j++) {
        const p = catmull(get(s - 1), get(s), get(s + 1), get(s + 2), j / subdivisions);
        if (this.samples.length === 0) {
          this.cum.push(0);
        } else {
          const prev = this.samples[this.samples.length - 1]!;
          const d = Math.hypot(p.x - prev.x, p.y - prev.y, p.z - prev.z);
          this.cum.push(this.cum[this.cum.length - 1]! + d);
        }
        this.samples.push(p);
      }
    }
    if (!closed) {
      const last = get(n - 1);
      const prev = this.samples[this.samples.length - 1]!;
      this.cum.push(this.cum[this.cum.length - 1]! + Math.hypot(last.x - prev.x, last.y - prev.y, last.z - prev.z));
      this.samples.push(last);
    } else {
      // close the loop back to the first sample
      const first = this.samples[0]!;
      const prev = this.samples[this.samples.length - 1]!;
      this.length = this.cum[this.cum.length - 1]! + Math.hypot(first.x - prev.x, first.y - prev.y, first.z - prev.z);
    }
    if (closed) this.length = this.length || 0;
    else this.length = this.cum[this.cum.length - 1]!;

    for (let i = 0; i < this.samples.length; i++) {
      const a = this.samples[i]!;
      const b = this.samples[(i + 1) % this.samples.length]!;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz) || 1;
      this.tangents.push({ x: dx / len, y: 0, z: dz / len });
    }
  }

  // Binary search on cumulative arc length.
  sample(distance: number): { pos: Vec3; tangent: Vec3; index: number } {
    const d = ((distance % this.length) + this.length) % this.length;
    let lo = 0;
    let hi = this.cum.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.cum[mid]! < d) lo = mid + 1;
      else hi = mid;
    }
    const i = Math.max(0, lo - 1);
    return { pos: this.samples[i]!, tangent: this.tangents[i]!, index: i };
  }
}
