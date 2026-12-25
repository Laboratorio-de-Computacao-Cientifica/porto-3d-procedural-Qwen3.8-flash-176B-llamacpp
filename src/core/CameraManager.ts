// Orbit / aerial / isometric / cinematic / follow camera modes with damped
// transitions (memorial 14).

import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

import type { CameraMode } from "../types/sceneTypes.js";

export class CameraManager {
  perspective: THREE.PerspectiveCamera;
  ortho: THREE.OrthographicCamera;
  mode: CameraMode = "orbit";
  orbit: OrbitControls;

  private followTarget: THREE.Object3D | null = null;
  private cinematicT = 0;
  private cinematicCurve: THREE.CatmullRomCurve3;
  private lookAt = new THREE.Vector3(0, 10, 0);

  constructor(
    width: number,
    height: number,
    private canvas: HTMLElement,
  ) {
    this.perspective = new THREE.PerspectiveCamera(55, width / height, 0.5, 2200);
    this.perspective.position.set(150, 95, 150);
    const frac = 90;
    this.ortho = new THREE.OrthographicCamera(-frac, frac, frac * (height / width), -frac * (height / width), 1, 2200);

    this.orbit = new OrbitControls(this.perspective, this.canvas);
    this.orbit.target.set(0, 10, 10);
    this.orbit.enableDamping = true;
    this.orbit.dampingFactor = 0.06;
    this.orbit.minDistance = 25;
    this.orbit.maxDistance = 500;
    this.orbit.maxPolarAngle = Math.PI * 0.49;
    this.orbit.update();

    // Cinematic tour: aerial -> ship -> bow -> crane -> trolley -> truck -> panorama.
    this.cinematicCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(160, 180, 200),
        new THREE.Vector3(30, 30, -120),
        new THREE.Vector3(90, 18, -60),
        new THREE.Vector3(30, 40, 60),
        new THREE.Vector3(0, 30, -40),
        new THREE.Vector3(-40, 12, 70),
        new THREE.Vector3(-150, 70, 160),
        new THREE.Vector3(160, 90, 150),
      ],
      false,
      "catmullrom",
      0.35,
    );
  }

  setMode(mode: CameraMode): void {
    this.mode = mode;
  }

  activeCamera(): THREE.Camera {
    return this.mode === "isometric" ? this.ortho : this.perspective;
  }

  focusOn(target: THREE.Vector3, distance?: number): void {
    this.orbit.target.copy(target);
    if (distance) {
      const dir = this.perspective.position.clone().sub(target).normalize();
      this.perspective.position.copy(target).addScaledVector(dir, distance);
    }
  }

  follow(object: THREE.Object3D | null): void {
    this.followTarget = object;
    if (object) this.mode = "follow";
  }

  update(dt: number): void {
    if (this.mode === "orbit") {
      this.orbit.update();
    } else if (this.mode === "cinematic") {
      this.cinematicT = (this.cinematicT + dt * 0.03) % 1;
      const p = this.cinematicCurve.getPoint(this.cinematicT);
      this.perspective.position.copy(p);
      const ahead = this.cinematicCurve.getPoint((this.cinematicT + 0.02) % 1);
      this.lookAt.lerp(new THREE.Vector3(0, 12, 0).lerp(ahead, 0.5), 0.08);
      this.perspective.lookAt(this.lookAt);
    } else if (this.mode === "follow" && this.followTarget) {
      const wp = this.followTarget.getWorldPosition(new THREE.Vector3());
      const offset = new THREE.Vector3(18, 12, 22);
      this.perspective.position.lerp(wp.clone().add(offset), 0.08);
      this.perspective.lookAt(wp);
    } else if (this.mode === "aerial") {
      this.perspective.position.set(0, 320, 180);
      this.perspective.lookAt(0, 0, 30);
    } else if (this.mode === "isometric") {
      const d = 300;
      this.ortho.position.set(d, d, d);
      this.ortho.lookAt(0, 10, 20);
    }
  }

  resize(width: number, height: number): void {
    this.perspective.aspect = width / height;
    this.perspective.updateProjectionMatrix();
    const frac = 90;
    this.ortho.left = -frac;
    this.ortho.right = frac;
    this.ortho.top = frac * (height / width);
    this.ortho.bottom = -frac * (height / width);
    this.ortho.updateProjectionMatrix();
  }

  resetView(): void {
    this.setMode("orbit");
    this.perspective.position.set(150, 95, 150);
    this.orbit.target.set(0, 10, 10);
    this.orbit.update();
  }
}
