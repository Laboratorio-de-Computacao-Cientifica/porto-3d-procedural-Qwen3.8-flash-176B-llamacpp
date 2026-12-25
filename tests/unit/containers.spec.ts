import { describe, it, expect, beforeEach } from "vitest";

import { ContainerManager } from "../../src/simulation/ContainerManager.js";
import type { ContainerData } from "../../src/types/sceneTypes.js";

function make(): ContainerManager {
  // Same constructor shape as Application: ship 9x5x3, yard 4x6x5 max 4, seed.
  return new ContainerManager(9, 5, 3, 4, 6, 5, 4, 42);
}

function supportInvariants(m: ContainerManager): void {
  for (const key of m.ship.keys()) {
    const [row, col, level] = key.split(",").map(Number);
    if (level! > 0) {
      expect(m.ship.has(`${row},${col},${level! - 1}`), `floating ship ${key}`).toBe(true);
    }
  }
  for (const key of m.yard.keys()) {
    const [b, col, row, level] = key.split(",").map(Number);
    if (level! > 0) {
      expect(m.yard.has(`${b},${col},${row},${level! - 1}`), `floating yard ${key}`).toBe(true);
    }
  }
}

describe("ContainerManager", () => {
  let m: ContainerManager;
  beforeEach(() => {
    m = make();
    m.populate();
  });

  it("populate leaves no floating containers", () => {
    supportInvariants(m);
    expect(m.ship.size).toBeGreaterThan(50);
    expect(m.yard.size).toBeGreaterThan(100);
  });

  it("reproduces the same layout for the same seed", () => {
    const idsA = [...m.ship.values()].map((c) => c.id);
    const m2 = make();
    m2.populate();
    const idsB = [...m2.ship.values()].map((c) => c.id);
    expect(idsA).toEqual(idsB);
  });

  it("removeTopShip keeps the stack supported", () => {
    const top = m.removeTopShip(2);
    expect(top).not.toBeNull();
    supportInvariants(m);
  });

  it("placeAtShipSlot rejects overlap and floating placement", () => {
    m = make(); // fresh, unpopulated
    const data: ContainerData = {
      id: "X-1",
      type: "20ft",
      color: 0xff0000,
      location: "ship",
      position: { x: 0, y: 0, z: 0 },
      status: "stored",
    };
    m.placeAtShipSlot(0, 0, 0, data);
    expect(() => m.placeAtShipSlot(0, 0, 0, data)).toThrow();
    expect(() => m.placeAtShipSlot(0, 0, 2, data)).toThrow(); // level 1 empty
    m.placeAtShipSlot(0, 0, 1, data);
    supportInvariants(m);
  });

  it("transfer pad picks supported free slots", () => {
    const slot = m.freeTransferSlot();
    expect(slot).not.toBeNull();
    const data: ContainerData = {
      id: "X-2",
      type: "40ft",
      color: 0x00ff00,
      location: "ship",
      position: { x: 0, y: 0, z: 0 },
      status: "stored",
    };
    m.placeAtTransfer(slot!.col, slot!.level, data);
    expect(() => m.placeAtTransfer(slot!.col, slot!.level, data)).toThrow();
    const top = m.removeTopTransfer();
    expect(top).not.toBeNull();
  });
});
