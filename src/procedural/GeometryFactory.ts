// Shared, cached geometry primitives — the "library" from memorial 20.3.
// Bar, tube, wheel, cone, ramp shapes reused by every generator.

import * as THREE from "three";

export class GeometryFactory {
  private cache = new Map<string, THREE.BufferGeometry>();

  box(w: number, h: number, d: number): THREE.BoxGeometry {
    return this.cached(`box:${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
  }

  cyl(rTop: number, rBottom: number, h: number, seg = 12): THREE.CylinderGeometry {
    return this.cached(`cyl:${rTop},${rBottom},${h}:${seg}`, () =>
      new THREE.CylinderGeometry(rTop, rBottom, h, seg),
    );
  }

  wheel(radius: number, width: number, axis: "x" | "z" = "x"): THREE.CylinderGeometry {
    // axis "x": axle along X (crane bogies, travel along Z).
    // axis "z": axle along Z (road vehicles, forward along local +X).
    return this.cached(`wheel:${radius},${width}:${axis}`, () => {
      const g = new THREE.CylinderGeometry(radius, radius, width, 14);
      if (axis === "x") g.rotateZ(Math.PI / 2);
      else g.rotateX(Math.PI / 2);
      return g;
    });
  }

  sphere(r: number, seg = 12): THREE.SphereGeometry {
    return this.cached(`sphere:${r}:${seg}`, () => new THREE.SphereGeometry(r, seg, seg));
  }

  cone(r: number, h: number, seg = 10): THREE.ConeGeometry {
    return this.cached(`cone:${r},${h}:${seg}`, () => new THREE.ConeGeometry(r, h, seg));
  }

  cached<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
    let g = this.cache.get(key) as T | undefined;
    if (!g) {
      g = make();
      this.cache.set(key, g);
    }
    return g;
  }
}
