// Scene graph organization and layer visibility (memorial 16.4 / 18.1).

import * as THREE from "three";

export class SceneManager {
  scene = new THREE.Scene();

  layers: Record<
    "ship" | "crane" | "containers" | "vehicles" | "buildings" | "lighting" | "signage" | "maritime" | "decor",
    THREE.Group
  >;

  constructor() {
    this.layers = {
      ship: new THREE.Group(),
      crane: new THREE.Group(),
      containers: new THREE.Group(),
      vehicles: new THREE.Group(),
      buildings: new THREE.Group(),
      lighting: new THREE.Group(),
      signage: new THREE.Group(),
      maritime: new THREE.Group(),
      decor: new THREE.Group(),
    };
    for (const g of Object.values(this.layers)) this.scene.add(g);
  }

  setLayerVisible(name: keyof SceneManager["layers"], visible: boolean): void {
    this.layers[name].visible = visible;
  }

  // Collect every pickable root for the raycaster.
  pickables(): THREE.Object3D[] {
    const list: THREE.Object3D[] = [];
    for (const g of Object.values(this.layers)) {
      g.traverse((o) => {
        if (o.userData.pickable) list.push(o);
      });
    }
    return list;
  }
}
