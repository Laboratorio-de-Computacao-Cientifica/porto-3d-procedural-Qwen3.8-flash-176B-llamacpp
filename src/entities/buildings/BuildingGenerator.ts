// Warehouses, administrative building and gatehouse with animated barrier
// (memorial 11.1-11.4).

import * as THREE from "three";

import { GeometryFactory } from "../../procedural/GeometryFactory.js";
import { MaterialFactory } from "../../procedural/MaterialFactory.js";

export interface GatehouseView {
  group: THREE.Group;
  barrier: THREE.Object3D; // rotates around a pivot
  info: Record<string, string>;
}

export class BuildingGenerator {
  constructor(private geo: GeometryFactory, private mat: MaterialFactory) {}

  buildWarehouse(): THREE.Group {
    const g = new THREE.Group();
    const wall = this.mat.paint(0xb9b4a4, 0.1, 0.85);
    const roofM = this.mat.paint(0x6b7280, 0.6, 0.5);

    // Main volume 45 x 25 x 12 with a shallow gable roof.
    const body = new THREE.Mesh(this.geo.box(45, 11, 25), wall);
    body.position.set(0, 5.5, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);
    const gable = new THREE.Mesh(this.geo.box(46, 2.4, 26), roofM);
    gable.position.set(0, 12, 0);
    g.add(gable);
    // Corrugated roof strips.
    for (let x = -21; x <= 21; x += 2.5) {
      const strip = new THREE.Mesh(this.geo.box(0.5, 0.4, 26.4), roofM);
      strip.position.set(x, 13.2, 0);
      g.add(strip);
    }
    // Dock doors on the quay side (+Z).
    for (let d = 0; d < 5; d++) {
      const door = new THREE.Mesh(this.geo.box(6, 5.5, 0.3), this.mat.paint(0x3a4148, 0.4, 0.6));
      door.position.set(-18 + d * 9, 2.75, 12.7);
      g.add(door);
      const lamp = new THREE.Mesh(this.geo.box(0.6, 0.3, 0.4), this.mat.lamp(0xfff2c0));
      lamp.position.set(-18 + d * 9, 6.4, 12.8);
      g.add(lamp);
    }
    // Windows on the back wall.
    for (let d = 0; d < 6; d++) {
      const win = new THREE.Mesh(this.geo.box(3.2, 1.6, 0.15), this.mat.glassNight());
      win.position.set(-16 + d * 6.5, 7.5, -12.6);
      g.add(win);
    }
    // Rooftop vents and side pipe run.
    for (const x of [-12, 0, 12]) {
      const vent = new THREE.Mesh(this.geo.cyl(0.9, 1.1, 1.6, 8), this.mat.paint(0x8a8f96, 0.7, 0.4));
      vent.position.set(x, 14, 6);
      g.add(vent);
    }
    const pipe = new THREE.Mesh(this.geo.cyl(0.22, 0.22, 44, 8), this.mat.paint(0x9aa0a8, 0.8, 0.35));
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0, 10.5, 12.9);
    g.add(pipe);

    g.userData.info = { name: "Warehouse WA-02", type: "Warehouse", size: "45 × 25 × 13 m" };
    g.userData.pickable = true;
    return g;
  }

  buildAdmin(): THREE.Group {
    const g = new THREE.Group();
    const wall = this.mat.paint(0xcfc8b8, 0.1, 0.8);
    const body = new THREE.Mesh(this.geo.box(18, 9, 12), wall);
    body.position.set(0, 4.5, 0);
    body.castShadow = true;
    g.add(body);
    const slab = new THREE.Mesh(this.geo.box(19, 0.5, 13), this.mat.paint(0x6b7280, 0.5, 0.5));
    slab.position.set(0, 9.3, 0);
    g.add(slab);
    // Window grid with night lighting.
    for (let f = 0; f < 2; f++)
      for (let w = 0; w < 4; w++) {
        const win = new THREE.Mesh(this.geo.box(2.6, 1.6, 0.12), this.mat.glassNight());
        win.position.set(-6.6 + w * 4.4, 3.2 + f * 3.6, 6.1);
        g.add(win);
      }
    // Entrance with canopy and steps.
    const canopy = new THREE.Mesh(this.geo.box(6, 0.3, 3), this.mat.paint(0x4a5058, 0.5, 0.5));
    canopy.position.set(0, 3.4, 7.4);
    g.add(canopy);
    for (let s = 0; s < 3; s++) {
      const step = new THREE.Mesh(this.geo.box(5, 0.3, 1), this.mat.paint(0x8d8b86, 0.1, 0.9));
      step.position.set(0, 0.15 + s * 0.3, 7.2 - s * 0.6);
      g.add(step);
    }
    g.userData.info = { name: "Administration ADM-01", type: "Office building", floors: 2 };
    g.userData.pickable = true;
    return g;
  }

  buildGatehouse(): GatehouseView {
    const g = new THREE.Group();
    const hut = new THREE.Mesh(this.geo.box(3, 3.2, 3), this.mat.paint(0xd9d5c9, 0.2, 0.55));
    hut.position.set(0, 1.6, 0);
    hut.castShadow = true;
    g.add(hut);
    const roof = new THREE.Mesh(this.geo.box(3.6, 0.25, 3.6), this.mat.paint(0x2a2f36, 0.5, 0.5));
    roof.position.set(0, 3.35, 0);
    g.add(roof);
    const win = new THREE.Mesh(this.geo.box(2.4, 1.2, 0.1), this.mat.glassNight());
    win.position.set(0, 2.2, 1.55);
    g.add(win);

    // Barrier lane: pivot post + red/white arm + traffic light.
    const pivot = new THREE.Mesh(this.geo.cyl(0.25, 0.3, 1.2, 8), this.mat.paint(0xd9d5c9, 0.3, 0.5));
    pivot.position.set(2.2, 0.6, 0);
    g.add(pivot);
    const barrier = new THREE.Object3D();
    barrier.position.set(2.2, 1.2, 0);
    const arm = new THREE.Mesh(this.geo.box(6, 0.18, 0.18), this.mat.paint(0xd23b26, 0.4, 0.5));
    arm.position.set(3, 0, 0);
    barrier.add(arm);
    for (let s = 0; s < 3; s++) {
      const white = new THREE.Mesh(this.geo.box(0.8, 0.2, 0.2), this.mat.paint(0xece8dc, 0.3, 0.5));
      white.position.set(1.4 + s * 1.8, 0, 0);
      barrier.add(white);
    }
    g.add(barrier);

    // Traffic light on the lane.
    for (const [y, c] of [[3.4, 0x3f8f4f], [2.6, 0xffa020], [1.8, 0xc03a2f]] as const) {
      const l = new THREE.Mesh(this.geo.sphere(0.16), this.mat.lamp(c));
      l.position.set(-2.6, y, 0);
      g.add(l);
    }
    const tlPost = new THREE.Mesh(this.geo.cyl(0.09, 0.12, 3.6, 6), this.mat.paint(0x2a2f36));
    tlPost.position.set(-2.6, 1.8, 0);
    g.add(tlPost);

    return { group: g, barrier, info: { name: "Gatehouse GATE-N", type: "Access control" } };
  }
}
