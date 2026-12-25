// Global simulation clock and state machine (memorial 17.1-17.3).
// Entity updates are registered callbacks executed with the scaled dt.

import { EventBus } from "./EventBus.js";
import type { SimulationState, PortEvent } from "../types/sceneTypes.js";

export class SimulationManager {
  state: SimulationState = "INITIALIZING";
  speed = 1;
  elapsed = 0; // simulated seconds since (re)start
  events = new EventBus<PortEvent>();

  private updaters: ((dt: number, simSpeed: number) => void)[] = [];

  constructor() {
    this.speed = 1;
  }

  onUpdate(fn: (dt: number, simSpeed: number) => void): void {
    this.updaters.push(fn);
  }

  ready(): void {
    this.state = "READY";
  }

  start(): void {
    if (this.state === "RUNNING") return;
    this.state = "RUNNING";
    this.events.emit("CRANE_STARTED");
  }

  pause(): void {
    if (this.state !== "RUNNING") return;
    this.state = "PAUSED";
    this.events.emit("CRANE_PAUSED");
  }

  resume(): void {
    if (this.state !== "PAUSED") return;
    this.state = "RUNNING";
    this.events.emit("CRANE_STARTED");
  }

  reset(): void {
    this.state = "READY";
    this.elapsed = 0;
    for (const u of this.updaters) u(0, 0);
  }

  setSpeed(speed: number): void {
    this.speed = speed;
  }

  tick(dt: number): void {
    // Guard against huge deltas after tab switches (memorial 17.2).
    const clamped = Math.min(dt, 0.1);
    if (this.state !== "RUNNING") return;
    const simDt = clamped * this.speed;
    this.elapsed += simDt;
    for (const u of this.updaters) u(simDt, this.speed);
  }

  emit(e: PortEvent, payload: unknown = null): void {
    this.events.emit(e, payload);
  }
}
