// Sea buoys with flashing lights and a small tugboat following a loop
// (memorial 9.2 / 9.3).

import * as THREE from "three";

import { GeometryFactory } from "../../procedural/GeometryFactory.js";
import { MaterialFactory } from "../../procedural/MaterialFactory.js";

export interface BuoysView {
  group: THREE.Group;
  buoys: THREE.Object3D[];
  lampMats: THREE.MeshStandardMaterial[];
}

export interface TugView {
  group: THREE.Group;
  lamp: THREE.Mesh;
  smokeAnchor: THREE.Object3D;
}

export class MaritimeGenerator {
  constructor(private geo: GeometryFactory, private mat: MaterialFactory) {}

  buildBuoys(
    rng: { range(a: number, b: number): number },
    count: number,
    area: { x: [number, number]; z: [number, number] },
  ): BuoysView {
    const g = new THREE.Group();
    const buoys: THREE.Object3D[] = [];
    const lampMats: THREE.MeshStandardMaterial[] = [];
    for (let i = 0; i < count; i++) {
      const b = new THREE.Object3D();
      const body = new THREE.Mesh(
        this.geo.cyl(0.7, 1.0, 1.6, 10),
        this.mat.paint(i % 2 ? 0xc03a2f : 0xece8dc, 0.3, 0.6),
      );
      body.position.y = 0.4;
      b.add(body);
      const mast = new THREE.Mesh(this.geo.cyl(0.08, 0.12, 1.8, 6), this.mat.paint(0x4a5058, 0.7, 0.4));
      mast.position.y = 2.0;
      b.add(mast);
      const lamp = new THREE.Mesh(this.geo.sphere(0.18), this.mat.lamp(i % 2 ? 0xffd23b : 0x3f8f4f));
      lamp.position.y = 3.0;
      b.add(lamp);
      lampMats.push(lamp.material as THREE.MeshStandardMaterial);
      b.position.set(rng.range(area.x[0], area.x[1]), 0, rng.range(area.z[0], area.z[1]));
      g.add(b);
      buoys.push(b);
    }
    return { group: g, buoys, lampMats };
  }

  buildTugboat(): TugView {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(this.geo.box(11, 2.4, 3.6), this.mat.paint(0x243447, 0.4, 0.5));
    hull.position.set(0, 0.6, 0);
    hull.castShadow = true;
    g.add(hull);
    const bow = new THREE.Mesh(this.geo.box(2.4, 1.6, 3.2), this.mat.paint(0x243447, 0.4, 0.5));
    bow.position.set(6.2, 1.2, 0);
    bow.rotation.z = 0.25;
    g.add(bow);
    const cabin = new THREE.Mesh(this.geo.box(3.4, 2.4, 2.8), this.mat.paint(0xd9d5c9, 0.2, 0.5));
    cabin.position.set(-1.5, 2.9, 0);
    g.add(cabin);
    const win = new THREE.Mesh(this.geo.box(2.8, 1.1, 0.1), this.mat.glassNight());
    win.position.set(-1.5, 3.3, 1.45);
    g.add(win);
    const funnel = new THREE.Mesh(this.geo.cyl(0.35, 0.4, 1.6, 8), this.mat.paint(0x2a2f36, 0.6, 0.5));
    funnel.position.set(-3.6, 3.4, 0);
    g.add(funnel);
    const mast = new THREE.Mesh(this.geo.cyl(0.06, 0.1, 3, 6), this.mat.paint(0x8a8f96, 0.7, 0.4));
    mast.position.set(2.8, 3.4, 0);
    g.add(mast);
    const lamp = new THREE.Mesh(this.geo.sphere(0.14), this.mat.lamp(0xfff2c0));
    lamp.position.set(2.8, 5.0, 0);
    g.add(lamp);
    for (const sz of [-1.9, 1.9]) {
      const fender = new THREE.Mesh(this.geo.cyl(0.3, 0.3, 4, 8), this.mat.rubber());
      fender.rotation.z = Math.PI / 2;
      fender.position.set(1, 1.6, sz);
      g.add(fender);
    }
    const pin = new THREE.Mesh(this.geo.cyl(0.25, 0.3, 1.2, 8), this.mat.paint(0x27313a, 0.6, 0.5));
    pin.position.set(-5.2, 2.4, 0);
    g.add(pin);

    const smokeAnchor = new THREE.Object3D();
    smokeAnchor.position.set(-3.6, 4.3, 0);
    g.add(smokeAnchor);

    g.userData.info = { name: "Tugboat TUG-03 'HALBERD'", type: "Tugboat", length: "13 m" };
    g.userData.pickable = true;
    return { group: g, lamp, smokeAnchor };
  }
}
