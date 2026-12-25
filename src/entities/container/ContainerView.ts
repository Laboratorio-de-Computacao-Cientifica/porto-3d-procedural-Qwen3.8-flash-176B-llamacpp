// Instanced rendering for all stored containers plus one dedicated mesh for
// the container currently held by the crane spreader (memorial 21.1).

import * as THREE from "three";

import { ContainerFactory, CONTAINER_DIMS } from "./ContainerFactory.js";
import type { ContainerData, ContainerType } from "../../types/sceneTypes.js";

export class ContainerView {
  private meshes = new Map<ContainerType, THREE.InstancedMesh>();
  private used = new Map<ContainerType, number>();
  private slots = new Map<string, { type: ContainerType; index: number }>();

  hiddenMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
  private m4 = new THREE.Matrix4();
  private color = new THREE.Color();

  constructor(
    private factory: ContainerFactory,
    budgets: Record<ContainerType, number>,
  ) {
    (["20ft", "40ft", "high-cube", "reefer"] as ContainerType[]).forEach((type) => {
      const built = this.factory.build(type);
      const im = new THREE.InstancedMesh(built.geo, built.materials, budgets[type]);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.castShadow = true;
      im.receiveShadow = false;
      for (let i = 0; i < budgets[type]; i++) im.setMatrixAt(i, this.hiddenMatrix);
      im.instanceColor = new THREE.InstancedBufferAttribute(
        new Float32Array(budgets[type] * 3).fill(1),
        3,
      );
      this.meshes.set(type, im);
      this.used.set(type, 0);
    });
  }

  group(): THREE.Group {
    const g = new THREE.Group();
    for (const im of this.meshes.values()) g.add(im);
    return g;
  }

  set(container: ContainerData, position: THREE.Vector3, yaw = 0, colorOverride?: number): void {
    const type = container.type;
    const im = this.meshes.get(type)!;
    let index: number;
    const existing = this.slots.get(container.id);
    if (existing) {
      index = existing.index;
    } else {
      index = this.used.get(type)!;
      this.used.set(type, index + 1);
      this.slots.set(container.id, { type, index });
    }
    this.m4.makeRotationY(yaw);
    this.m4.setPosition(position);
    im.setMatrixAt(index, this.m4);
    im.setColorAt(index, this.color.set(colorOverride ?? container.color));
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }

  hide(containerId: string): void {
    const s = this.slots.get(containerId);
    if (!s) return;
    this.meshes.get(s.type)!.setMatrixAt(s.index, this.hiddenMatrix);
    this.meshes.get(s.type)!.instanceMatrix.needsUpdate = true;
  }
}

export function dimsFor(type: ContainerType): { L: number; W: number; H: number } {
  return CONTAINER_DIMS[type]!;
}
