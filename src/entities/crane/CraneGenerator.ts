// Ship-to-shore (STS) gantry crane: lattice legs, girders, boom rails, trolley
// with hoist cables, spreader, machinery house, counterweight and hazard
// striping (memorial 6.1 / 6.2).

import * as THREE from "three";

import { GeometryFactory } from "../../procedural/GeometryFactory.js";
import { MaterialFactory } from "../../procedural/MaterialFactory.js";
import { TextureFactory } from "../../procedural/TextureFactory.js";
import { GearGenerator } from "./GearGenerator.js";
import type { GearView } from "./GearGenerator.js";

export interface CraneView {
  group: THREE.Group;
  trolley: THREE.Group;
  spreader: THREE.Group;
  cables: THREE.LineSegments;
  warningLamps: THREE.Mesh[];
  containerAnchor: THREE.Object3D;
  gears: GearView;
  info: Record<string, string | number>;
}

export class CraneGenerator {
  private yellow = 0xd78a24;

  constructor(
    private geo: GeometryFactory,
    private mat: MaterialFactory,
    private tex: TextureFactory,
  ) {}

  build(height: number): CraneView {
    const g = new THREE.Group();
    const yellow = this.mat.paint(this.yellow, 0.65, 0.38);
    const steel = this.mat.paint(0x8a8f96, 0.8, 0.35);
    const dark = this.mat.paint(0x2a2f36, 0.7, 0.45);

    const legZ: number[] = [6, 26];
    const legX: number[] = [-15, 15];
    const portalY = height - 10; // machinery deck height
    const boomY = height - 8;

    // --- Lattice legs -------------------------------------------------
    for (const lz of legZ) {
      for (const lx of legX) {
        g.add(this.latticeLeg(lx, lz, portalY, yellow));
      }
    }
    // Cross ties between leg pairs (two levels).
    for (const y of [12, portalY - 4]) {
      for (const lz of legZ) {
        const tie = new THREE.Mesh(this.geo.box(30, 1.2, 1.2), yellow);
        tie.position.set(0, y, lz);
        g.add(tie);
      }
      // Diagonal braces across the portal.
      for (const lz of legZ) {
        const diag = new THREE.Mesh(this.geo.box(31, 0.7, 0.7), yellow);
        diag.position.set(0, y / 2 + 3, lz);
        diag.rotation.z = 0.62;
        g.add(diag);
        const diag2 = diag.clone();
        diag2.rotation.z = -0.62;
        diag2.position.y = y - 3;
        g.add(diag2);
      }
    }

    // --- Gantry top girders along X ------------------------------------
    for (const z of [10, 14, 18, 22]) {
      const girder = new THREE.Mesh(this.geo.box(44, 1.4, 0.9), yellow);
      girder.position.set(0, portalY + 1, z);
      g.add(girder);
    }
    // Transverse top beam.
    const topBeam = new THREE.Mesh(this.geo.box(44, 1.6, 3.2), yellow);
    topBeam.position.set(0, boomY - 1.2, 16);
    g.add(topBeam);

    // --- Boom rails toward ship and landside ---------------------------
    for (const bx of [-2, 2]) {
      const boom = new THREE.Mesh(this.geo.box(1.3, 1.5, 72), yellow);
      boom.position.set(bx, boomY, -4); // spans z -40..32
      boom.castShadow = true;
      g.add(boom);
      // Lattice trusses above the boom.
      for (let z = -36; z <= 28; z += 5.2) {
        const post = new THREE.Mesh(this.geo.box(0.35, 3.2, 0.35), yellow);
        post.position.set(bx, boomY + 2.4, z);
        g.add(post);
        const brace = new THREE.Mesh(this.geo.box(0.25, 5.4, 0.25), yellow);
        brace.position.set(bx, boomY + 2.2, z + 2.6);
        brace.rotation.x = 0.52;
        g.add(brace);
      }
    }
    // Machinery deck house (landside, above portal).
    const house = new THREE.Mesh(this.geo.box(13, 6, 9), steel);
    house.position.set(0, boomY + 3, 24);
    house.castShadow = true;
    g.add(house);
    for (const sz of [-4.55, 4.55]) {
      const win = new THREE.Mesh(this.geo.box(11, 1.4, 0.15), this.mat.glassNight());
      win.position.set(0, boomY + 4, 24 + sz);
      g.add(win);
    }
    // Epicyclic gear set on the machinery house roof: the sun gear drives the
    // planets, whose carrier orbits — the visible "orbital" motion.
    const gears = new GearGenerator(this.geo, this.mat).build({
      sunTeeth: 18,
      planetTeeth: 12,
      planetCount: 3,
    });
    gears.group.position.set(0, boomY + 6.6, 24);
    gears.group.rotation.x = -Math.PI / 2;
    g.add(gears.group);

    // Counterweight on the land backreach.
    const cw = new THREE.Mesh(this.geo.box(10, 5, 4), dark);
    cw.position.set(0, boomY - 1, 34);
    g.add(cw);
    // Operator cab hanging under the landside boom end.
    const cab = new THREE.Group();
    const cabBody = new THREE.Mesh(this.geo.box(4, 3, 4), yellow);
    cabBody.position.set(0, boomY - 4, 4);
    cab.add(cabBody);
    for (const sz of [-2.05, 2.05]) {
      const w = new THREE.Mesh(this.geo.box(3.4, 1.6, 0.12), this.mat.glassNight());
      w.position.set(0, boomY - 3.6, 4 + sz);
      cab.add(w);
    }
    g.add(cab);

    // --- Wheels / bogies on rails --------------------------------------
    const wheelGeo = this.geo.wheel(1.1, 0.6);
    const wheels: THREE.Mesh[] = [];
    for (const lz of legZ) {
      for (const lx of legX) {
        for (const off of [-1.4, 1.4]) {
          const wheel = new THREE.Mesh(wheelGeo, dark);
          wheel.position.set(lx, 1.4, lz + off);
          g.add(wheel);
          wheels.push(wheel);
        }
      }
    }

    // --- Stair tower and walkway ---------------------------------------
    const stairs = this.geo.box(0.1, 1, 0.9);
    for (let y = 2; y < portalY; y += 2) {
      const step = new THREE.Mesh(stairs, steel);
      step.position.set(16.8, y, 26.8);
      g.add(step);
    }
    const rail = new THREE.Mesh(this.geo.box(0.6, 0.1, 40), steel);
    rail.position.set(17.6, portalY + 2.2, 16);
    g.add(rail);

    // --- Hazard stripes at leg bases -----------------------------------
    const hazard = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
    for (const lz of legZ)
      for (const lx of legX) {
        const band = new THREE.Mesh(this.geo.box(3.6, 3.2, 3.6), hazard);
        band.position.set(lx, 2.2, lz);
        g.add(band);
      }

    // --- Warning lamps (blink handled by the day/night rig) -----------
    const warningLamps: THREE.Mesh[] = [];
    for (const [x, y, z] of [[0, boomY + 6.4, 24], [0, boomY + 0.4, -40], [0, boomY - 2.6, 4]] as const) {
      const lamp = new THREE.Mesh(this.geo.sphere(0.32), this.mat.lamp(0xff3524));
      lamp.position.set(x, y, z);
      g.add(lamp);
      warningLamps.push(lamp);
    }

    // --- Trolley + cables + spreader -----------------------------------
    const trolley = new THREE.Group();
    const tBody = new THREE.Mesh(this.geo.box(4.4, 1.8, 5.2), this.mat.paint(0xb35a1f, 0.7, 0.4));
    tBody.position.y = boomY - 0.8;
    trolley.add(tBody);
    const containerAnchor = new THREE.Object3D();
    containerAnchor.position.set(0, boomY - 10, 0);
    trolley.add(containerAnchor);

    const spreader = new THREE.Group();
    const bar = new THREE.Mesh(this.geo.box(2.6, 0.5, 12.4), this.mat.paint(0xe8c81a, 0.6, 0.4));
    spreader.add(bar);
    for (const sz of [-6.1, 6.1]) {
      const pad = new THREE.Mesh(this.geo.box(1.6, 0.7, 0.9), dark);
      pad.position.set(0, -0.2, sz);
      spreader.add(pad);
    }

    const cableMat = new THREE.LineBasicMaterial({ color: 0x14181d });
    const cableGeo = new THREE.BufferGeometry();
    cableGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([
        -1.6, boomY, 0, -1.6, 0, 0, // left cable (top -> spreader)
        1.6, boomY, 0, 1.6, 0, 0, // right cable
      ], 3),
    );
    const cables = new THREE.LineSegments(cableGeo, cableMat);
    cables.frustumCulled = false;

    g.add(trolley);
    g.add(cables);
    g.add(spreader);

    hazard.map = this.tex.hazardStripes();
    hazard.needsUpdate = true;

    return {
      group: g,
      trolley,
      spreader,
      cables,
      warningLamps,
      containerAnchor,
      gears,
      info: { name: "GUINDASTE PORTUÁRIO STS-01", type: "Ship-to-Shore", height: `${height} m` },
    };
  }

  private latticeLeg(x: number, z: number, height: number, yellow: THREE.MeshStandardMaterial): THREE.Group {
    const g = new THREE.Group();
    const postGeo = this.geo.box(1.1, height, 1.1);
    for (const dx of [-1.5, 1.5])
      for (const dz of [-1.5, 1.5]) {
        const post = new THREE.Mesh(postGeo, yellow);
        post.position.set(x + dx, height / 2, z + dz);
        post.castShadow = true;
        g.add(post);
      }
    // Horizontal ties + X braces every 6 m.
    for (let y = 4; y < height - 2; y += 6) {
      for (const [dx, dz, rot] of [[0, -1.5, 0], [0, 1.5, 0], [-1.5, 0, Math.PI / 2], [1.5, 0, Math.PI / 2]] as const) {
        const tie = new THREE.Mesh(this.geo.box(3, 0.35, 0.35), yellow);
        tie.position.set(x + dx, y, z + dz);
        tie.rotation.y = rot;
        g.add(tie);
      }
      const b1 = new THREE.Mesh(this.geo.box(3.9, 0.28, 0.28), yellow);
      b1.position.set(x, y + 2.8, z + 1.5);
      b1.rotation.z = 1.05;
      g.add(b1);
      const b2 = b1.clone();
      b2.rotation.z = -1.05;
      b2.position.set(x, y - 0.2, z - 1.5);
      g.add(b2);
    }
    return g;
  }

}
