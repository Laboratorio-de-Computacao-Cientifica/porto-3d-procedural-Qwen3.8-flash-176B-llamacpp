// Pure occupancy model for containers on ship deck and yard stacks.
// Guarantees no floating stacks and no overlapping slots (memorial 7.4).

import { SeededRandom } from "../core/SeededRandom.js";
import type { ContainerData, ContainerType } from "../types/sceneTypes.js";

export interface ShipSlot {
  row: number; // along the ship length
  col: number; // across the beam
  level: number; // 0 = on deck
}

export interface YardSlot {
  block: number;
  col: number; // along X
  row: number; // along Z
  level: number; // stack height
}

export const CONTAINER_COLORS = [
  0x2f5f8f, 0x8f3b2e, 0x3f7d4f, 0xc97b2f, 0xc4a72c, 0x7d8288, 0xd8d4c8, 0x2f7d7a, 0x6b4f3a,
] as const;

const TYPES: ContainerType[] = ["40ft", "40ft", "20ft", "high-cube", "reefer"];

export class ContainerManager {
  readonly ship = new Map<string, ContainerData>();
  readonly yard = new Map<string, ContainerData>();
  private counter = 0;
  private rng: SeededRandom;

  constructor(
    private shipRows: number,
    private shipCols: number,
    private shipLevels: number,
    private yardBlocks: number,
    private yardCols: number,
    private yardRows: number,
    private yardMaxStack: number,
    seed: number,
  ) {
    this.rng = new SeededRandom(seed ^ 0x51ab7d);
  }

  static shipKey(s: ShipSlot): string {
    return `${s.row},${s.col},${s.level}`;
  }

  static yardKey(s: YardSlot): string {
    return `${s.block},${s.col},${s.row},${s.level}`;
  }

  newId(): string {
    this.counter += 1;
    // ISO-style fictitious ID: PRTU + 4 digits, reproducible per run.
    return `PRTU-${String(this.counter).padStart(4, "0")}`;
  }

  private makeContainer(location: "ship" | "yard", _slot: ShipSlot | YardSlot): ContainerData {
    const type = this.rng.pick(TYPES);
    const color = this.rng.pick(CONTAINER_COLORS);
    return {
      id: this.newId(),
      type,
      color,
      location,
      position: { x: 0, y: 0, z: 0 }, // filled by the view layer
      status: "stored",
    };
  }

  populate(): void {
    // Ship deck: fill rows/cols up to a seeded per-column height (1..levels).
    for (let col = 0; col < this.shipCols; col++) {
      for (let row = 0; row < this.shipRows; row++) {
        if (this.rng.next() < 0.15) continue; // some deck positions stay empty
        const height = this.rng.int(1, this.shipLevels);
        for (let level = 0; level < height; level++) {
          const key = ContainerManager.shipKey({ row, col, level });
          this.ship.set(key, this.makeContainer("ship", { row, col, level }));
        }
      }
    }
    // Yard: each column gets a seeded stack between 1 and maxStack containers.
    for (let b = 0; b < this.yardBlocks; b++) {
      for (let col = 0; col < this.yardCols; col++) {
        for (let row = 0; row < this.yardRows; row++) {
          const height = this.rng.int(1, this.yardMaxStack);
          for (let level = 0; level < height; level++) {
            const slot: YardSlot = { block: b, col, row, level };
            this.yard.set(ContainerManager.yardKey(slot), this.makeContainer("yard", slot));
          }
        }
      }
    }
  }

  // Topmost container of the ship column nearest a row index (crane picks column-wise).
  pickTopShip(col: number): { slot: ShipSlot; data: ContainerData } | null {
    for (let row = 0; row < this.shipRows; row++) {
      for (let level = this.shipLevels - 1; level >= 0; level--) {
        const data = this.ship.get(ContainerManager.shipKey({ row, col, level }));
        if (data) return { slot: { row, col, level }, data };
      }
    }
    return null;
  }

  // First free yard slot with support underneath; null when the yard is full.
  freeYardSlot(): YardSlot | null {
    for (let b = 0; b < this.yardBlocks; b++) {
      for (let col = 0; col < this.yardCols; col++) {
        for (let row = 0; row < this.yardRows; row++) {
          let top = -1;
          while (this.yard.has(ContainerManager.yardKey({ block: b, col, row, level: top + 1 }))) top++;
          if (top >= this.yardMaxStack) continue;
          return { block: b, col, row, level: top + 1 };
        }
      }
    }
    return null;
  }

  stackHeightAtYard(block: number, col: number, row: number): number {
    let h = 0;
    while (this.yard.has(ContainerManager.yardKey({ block, col, row, level: h }))) h++;
    return h;
  }

  removeTopShip(col: number): { slot: ShipSlot; data: ContainerData } | null {
    for (let row = 0; row < this.shipRows; row++) {
      for (let level = this.shipLevels - 1; level >= 0; level--) {
        const key = ContainerManager.shipKey({ row, col, level });
        const data = this.ship.get(key);
        if (data) {
          this.ship.delete(key);
          return { slot: { row, col, level }, data };
        }
      }
    }
    return null;
  }

  // Transfer strip on the quay where the crane lands containers
  // (6 columns, max 3 high). Reached by the crane boom; the yard beyond
  // is handled by reach stackers in this simulation.
  readonly transfer = new Map<string, ContainerData>();

  static transferKey(col: number, level: number): string {
    return `${col},${level}`;
  }

  freeTransferSlot(): { col: number; level: number } | null {
    for (let col = 0; col < 6; col++) {
      let top = -1;
      while (this.transfer.has(ContainerManager.transferKey(col, top + 1))) top++;
      if (top >= 2) continue;
      return { col, level: top + 1 };
    }
    return null;
  }

  removeTopTransfer(): { col: number; level: number; data: ContainerData } | null {
    for (let col = 0; col < 6; col++) {
      for (let level = 2; level >= 0; level--) {
        const key = ContainerManager.transferKey(col, level);
        const data = this.transfer.get(key);
        if (data) {
          this.transfer.delete(key);
          return { col, level, data };
        }
      }
    }
    return null;
  }

  placeAtTransfer(col: number, level: number, data: ContainerData): void {
    const key = ContainerManager.transferKey(col, level);
    if (this.transfer.has(key)) throw new Error("slot occupied");
    if (level > 0 && !this.transfer.has(ContainerManager.transferKey(col, level - 1))) {
      throw new Error("slot without support");
    }
    data.location = "yard";
    data.status = "stored";
    this.transfer.set(key, data);
  }

  placeAtShipSlot(row: number, col: number, level: number, data: ContainerData): void {
    const key = ContainerManager.shipKey({ row, col, level });
    if (this.ship.has(key)) throw new Error("slot occupied");
    if (level > 0 && !this.ship.has(ContainerManager.shipKey({ row, col, level: level - 1 }))) {
      throw new Error("slot without support");
    }
    data.location = "ship";
    data.status = "stored";
    this.ship.set(key, data);
  }

  placeAtYard(slot: YardSlot, data: ContainerData): void {
    // Reject unsupported or overlapping placements instead of corrupting the grid.
    if (slot.level > 0 && !this.yard.has(ContainerManager.yardKey({ ...slot, level: slot.level - 1 }))) {
      throw new Error("slot without support");
    }
    const key = ContainerManager.yardKey(slot);
    if (this.yard.has(key)) throw new Error("slot occupied");
    data.location = "yard";
    data.status = "stored";
    this.yard.set(key, data);
  }
}
