// Raycaster picking with drag-vs-click discrimination, selection outline
// added to the scene, and info callback to the inspector panel (memorial 15).

import * as THREE from "three";

export class InteractionManager {
  raycaster = new THREE.Raycaster();
  selected: THREE.Object3D | null = null;

  private outline: THREE.LineSegments | null = null;
  private down = { x: 0, y: 0 };
  private lastClick = 0;
  private pointer = new THREE.Vector2();

  constructor(
    private canvas: HTMLElement,
    private scene: THREE.Scene,
    private camera: () => THREE.Camera,
    private pickables: () => THREE.Object3D[],
    private onSelect: (root: THREE.Object3D | null, worldPos: THREE.Vector3 | null) => void,
    private onFocus: (root: THREE.Object3D) => void,
  ) {
    this.canvas.addEventListener("pointerdown", (e) => {
      this.down = { x: e.clientX, y: e.clientY };
    });
    this.canvas.addEventListener("pointerup", (e) => {
      const moved = Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y);
      if (moved < 5) this.pick(e, performance.now() - this.lastClick < 350);
      this.lastClick = performance.now();
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") this.clear();
    });
  }

  private pick(e: PointerEvent, isDouble: boolean): void {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera());
    const hits = this.raycaster.intersectObjects(this.pickables(), true);
    const hit = hits[0];
    if (!hit) {
      this.clear();
      return;
    }
    // Walk up to the pickable root carrying userData.info.
    let root: THREE.Object3D | null = hit.object;
    while (root && !root.userData.pickable) root = root.parent;
    if (!root) {
      this.clear();
      return;
    }
    this.select(root, hit.point, isDouble);
  }

  select(root: THREE.Object3D, worldPos: THREE.Vector3, isDouble: boolean): void {
    this.removeOutline();
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const geo = new THREE.EdgesGeometry(new THREE.BoxGeometry(size.x + 0.6, size.y + 0.6, size.z + 0.6));
    this.outline = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x39c8ff, depthTest: false }));
    this.outline.position.copy(center);
    this.outline.renderOrder = 999;
    this.scene.add(this.outline);
    this.selected = root;
    this.onSelect(root, worldPos);
    if (isDouble) this.onFocus(root);
  }

  clear(): void {
    this.removeOutline();
    this.selected = null;
    this.onSelect(null, null);
  }

  private removeOutline(): void {
    if (!this.outline) return;
    this.scene.remove(this.outline);
    this.outline.geometry.dispose();
    (this.outline.material as THREE.Material).dispose();
    this.outline = null;
  }
}
