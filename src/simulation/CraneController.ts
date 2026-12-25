// State machine for one full STS crane movement cycle (memorial 6.3 / 6.4).
// Pure logic: positions are meters, time is simulated seconds.

import { easeInOut } from "./Easing.js";

export interface CraneGeometry {
  topY: number; // trolley park height
  parkZ: number; // idle trolley position (over the quay)
  minY: number; // spreader low point above ground
}

const STAGES = [
  "position",
  "descend",
  "attach",
  "raise",
  "transport",
  "descend-load",
  "detach",
  "retract",
] as const;

const BASE_DURATION: Record<(typeof STAGES)[number], number> = {
  position: 2.2,
  descend: 1.8,
  attach: 0.6,
  raise: 2.0,
  transport: 3.2,
  "descend-load": 2.0,
  detach: 0.6,
  retract: 2.4,
};

export class CraneController {
  stageIndex = 0;
  progress = 0;
  cyclesCompleted = 0;
  running = false;

  trolleyZ = 0;
  spreaderY = 0;
  carried = false;

  paused = false;
  enabled = true;

  sourceZ = 0;
  targetZ = 0;
  sourceTopY = 0;
  targetTopY = 0;

  constructor(
    private geom: CraneGeometry,
    public onEvent: (e: "START" | "PICK" | "DROP" | "CYCLE") => void,
  ) {
    this.trolleyZ = geom.parkZ;
    this.spreaderY = geom.topY - 8;
  }

  get stageName(): (typeof STAGES)[number] {
    return STAGES[this.stageIndex]!;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.onEvent("START");
  }

  setMission(sourceZ: number, targetZ: number, sourceTopY: number, targetTopY: number): void {
    this.sourceZ = sourceZ;
    this.targetZ = targetZ;
    this.sourceTopY = sourceTopY;
    this.targetTopY = targetTopY;
  }

  update(dt: number, speed: number): void {
    if (!this.running || !this.enabled || this.paused) return;
    this.progress += (dt * speed) / BASE_DURATION[this.stageName];
    if (this.progress < 1) return;

    const leaving = this.stageName;
    this.progress = 0;
    if (leaving === "attach") {
      this.carried = true;
      this.onEvent("PICK");
    }
    if (leaving === "detach") {
      this.carried = false;
      this.onEvent("DROP");
    }

    this.stageIndex = (this.stageIndex + 1) % STAGES.length;
    if (this.stageIndex === 0) {
      this.cyclesCompleted += 1;
      this.running = false; // host assigns the next mission and restarts
      this.onEvent("CYCLE");
    }
  }

  computePose(): { trolleyZ: number; spreaderY: number } {
    const t = easeInOut(this.progress);
    const parkY = this.geom.topY - 8;
    let trolleyZ: number;
    let spreaderY: number;
    switch (this.stageIndex) {
      case 0:
        trolleyZ = this.geom.parkZ + (this.sourceZ - this.geom.parkZ) * t;
        spreaderY = parkY;
        break;
      case 1:
        trolleyZ = this.sourceZ;
        spreaderY = parkY + (this.sourceTopY - parkY) * t;
        break;
      case 2:
        trolleyZ = this.sourceZ;
        spreaderY = this.sourceTopY;
        break;
      case 3:
        trolleyZ = this.sourceZ;
        spreaderY = this.sourceTopY + (parkY - this.sourceTopY) * t;
        break;
      case 4:
        trolleyZ = this.sourceZ + (this.targetZ - this.sourceZ) * t;
        spreaderY = parkY;
        break;
      case 5:
        trolleyZ = this.targetZ;
        spreaderY = parkY + (this.targetTopY - parkY) * t;
        break;
      case 6:
        trolleyZ = this.targetZ;
        spreaderY = this.targetTopY;
        break;
      case 7:
        trolleyZ = this.targetZ + (this.geom.parkZ - this.targetZ) * t;
        spreaderY = this.targetTopY + (parkY - this.targetTopY) * t;
        break;
      default:
        trolleyZ = this.trolleyZ;
        spreaderY = this.spreaderY;
    }
    this.trolleyZ = trolleyZ;
    this.spreaderY = spreaderY;
    return { trolleyZ, spreaderY };
  }
}
