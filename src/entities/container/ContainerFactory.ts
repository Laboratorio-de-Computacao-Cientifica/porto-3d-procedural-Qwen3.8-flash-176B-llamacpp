// One detailed container mesh per type, merged into a single geometry and
// then instanced (memorial 7.1 + 21.1). Length along X, height Y, width Z.

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import type { TextureFactory } from "../../procedural/TextureFactory.js";
import { GeometryFactory } from "../../procedural/GeometryFactory.js";

export const CONTAINER_DIMS: Record<string, { L: number; W: number; H: number }> = {
  "20ft": { L: 6.06, W: 2.44, H: 2.59 },
  "40ft": { L: 12.19, W: 2.44, H: 2.59 },
  "high-cube": { L: 12.19, W: 2.44, H: 2.89 },
  reefer: { L: 12.19, W: 2.44, H: 2.59 },
};

export class ContainerFactory {
  private cache = new Map<string, { geo: THREE.BufferGeometry; materials: THREE.Material[] }>();

  constructor(private geo: GeometryFactory, private tex: TextureFactory) {}

  build(type: "20ft" | "40ft" | "high-cube" | "reefer"): {
    geo: THREE.BufferGeometry;
    materials: THREE.Material[];
  } {
    const hit = this.cache.get(type);
    if (hit) return hit;

    const d = CONTAINER_DIMS[type] as { L: number; W: number; H: number };
    const parts: THREE.BufferGeometry[] = [];

    // Shell + structural frames.
    parts.push(this.geo.box(d.L - 0.12, d.H - 0.14, d.W - 0.08).translate(0, 0, 0));
    parts.push(this.geo.box(d.L, 0.07, d.W).translate(0, d.H / 2 - 0.035, 0));
    parts.push(this.geo.box(d.L, 0.07, d.W).translate(0, -d.H / 2 + 0.035, 0));
    // Corner castings.
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        parts.push(this.geo.box(0.32, 0.2, 0.2).translate((sx * (d.L / 2 - 0.16)), 0, sz * (d.W / 2 - 0.1)));

    // Side ribs (corrugation).
    const ribStep = 0.42;
    for (let x = -d.L / 2 + 0.5; x < d.L / 2 - 0.4; x += ribStep) {
      for (const sz of [-1, 1])
        parts.push(this.geo.box(0.09, d.H - 0.2, 0.05).translate(x, 0, sz * (d.W / 2 - 0.01)));
    }

    // Rear doors on +X face with locking rods.
    for (const sz of [-0.6, 0.6]) {
      parts.push(this.geo.box(0.06, d.H - 0.16, 1.1).translate(d.L / 2 - 0.02, 0, sz));
      parts.push(this.cylRod(d.H - 0.2).translate(d.L / 2 + 0.03, 0, sz));
    }

    if (type === "reefer") {
      // Refrigeration unit box on the -X end.
      parts.push(this.geo.box(0.5, 1.2, 1.5).translate(-d.L / 2 - 0.2, -0.4, 0));
    }

    // Markings decal on one side (separate material group).
    // PlaneGeometry already faces +Z with length on X: keep orientation.
    const decal = new THREE.PlaneGeometry(d.L * 0.55, d.H * 0.6);
    decal.translate(-d.L * 0.15, 0, d.W / 2 + 0.012);

    const steel = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.45, roughness: 0.55 });
    const decalMat = new THREE.MeshStandardMaterial({
      map: this.tex.containerPlate(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });

    const merged = mergeGeometries([...parts, decal], true);
    if (!merged) throw new Error("container merge failed");
    const built = { geo: merged, materials: [steel, decalMat] };
    this.cache.set(type, built);
    return built;
  }

  private cylRod(h: number): THREE.CylinderGeometry {
    return this.geo.cyl(0.03, 0.03, h, 6);
  }
}
