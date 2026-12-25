// Industrial lighting towers with reflector arrays and warning beacons
// (memorial 12.4). Emissive reflectors + a small number of real lights.

import * as THREE from "three";

import { GeometryFactory } from "../../procedural/GeometryFactory.js";
import { MaterialFactory } from "../../procedural/MaterialFactory.js";

export interface TowerView {
  group: THREE.Group;
  head: THREE.Object3D;
  reflectorMat: THREE.MeshStandardMaterial;
  beaconMat: THREE.MeshStandardMaterial;
  realLight?: THREE.SpotLight;
}

export class LightingTowerGenerator {
  constructor(private geo: GeometryFactory, private mat: MaterialFactory) {}

  build(height: number, withRealLight = false): TowerView {
    const g = new THREE.Group();
    const concrete = this.mat.paint(0x8d8b86, 0.05, 0.9);
    const steel = this.mat.paint(0x6a6f78, 0.75, 0.4);

    const base = new THREE.Mesh(this.geo.box(3, 1, 3), concrete);
    base.position.y = 0.5;
    base.receiveShadow = true;
    g.add(base);

    // Tubular mast with ladder rungs.
    const mast = new THREE.Mesh(this.geo.cyl(0.22, 0.3, height, 8), steel);
    mast.position.y = height / 2;
    mast.castShadow = true;
    g.add(mast);
    for (let y = 2; y < height - 2; y += 1.6) {
      const rung = new THREE.Mesh(this.geo.cyl(0.04, 0.04, 0.9, 4), steel);
      rung.rotation.z = Math.PI / 2;
      rung.position.set(0.5, y, 0);
      g.add(rung);
    }

    // Head platform + reflector array.
    const head = new THREE.Object3D();
    head.position.y = height;
    const platform = new THREE.Mesh(this.geo.box(2.6, 0.2, 1.6), steel);
    head.add(platform);
    const reflectorMat = this.mat.lamp(0xfff2c0);
    for (let i = 0; i < 4; i++) {
      const ref = new THREE.Mesh(this.geo.box(0.5, 0.5, 0.35), reflectorMat);
      ref.position.set(-0.9 + i * 0.6, 0.45, 0.5);
      ref.rotation.x = -0.5;
      head.add(ref);
    }
    g.add(head);

    // Top warning beacon.
    const beaconMat = this.mat.lamp(0xff3524);
    const beacon = new THREE.Mesh(this.geo.sphere(0.2), beaconMat);
    beacon.position.set(0, height + 0.7, 0);
    g.add(beacon);

    let realLight: THREE.SpotLight | undefined;
    if (withRealLight) {
      realLight = new THREE.SpotLight(0xffe9c0, 0, Math.PI / 3, 0.6, 0.4);
      realLight.position.set(0, height, 0.5);
      realLight.target.position.set(0, 0, 6);
      g.add(realLight, realLight.target);
    }

    g.userData.info = { name: "Lighting tower LT", type: "Industrial lighting", height: `${height} m` };
    g.userData.pickable = true;
    return { group: g, head, reflectorMat, beaconMat, realLight };
  }
}
