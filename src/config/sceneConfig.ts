// Centralized scenario configuration (memorial section 29).
import type { QualityProfile } from "../types/sceneTypes.js";

export const sceneConfig = {
  seed: 2026,

  quality: "medium" as QualityProfile,

  simulation: {
    autoStart: true,
    speed: 1,
    craneEnabled: true,
    vehiclesEnabled: true,
    tugboatEnabled: true,
  },

  environment: {
    hour: 16.5,
    weather: "clear" as const,
    windSpeed: 0.3,
    waterAnimation: true,
    fogEnabled: true,
  },

  ship: {
    length: 160,
    beam: 25,
    hullHeight: 8,
    containerRows: 9,
    containerColumns: 5,
    containerLevels: 3,
    hullColor: 0x2b3a4a,
    deckColor: 0x8a4b3a,
  },

  yard: {
    blocks: 4,
    colsPerBlock: 6,
    rowsPerBlock: 5,
    maxStackHeight: 4,
  },

  vehicles: {
    trucks: 3,
    reachStackers: 1,
    forklifts: 1,
  },

  rendering: {
    shadows: true,
    bloom: true,
    maxPixelRatio: 1.5,
  },

  crane: {
    height: 58,
    railLength: 240,
    boomReach: 42,
    cycleSpeed: 1,
  },

  world: {
    quayLength: 230,
    quayDepth: 34,
    seaDepth: 600,
  },
} as const;
