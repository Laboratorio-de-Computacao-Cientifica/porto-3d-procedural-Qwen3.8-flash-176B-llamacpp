// Shared data contracts for the port simulation (memorial sections 7.4, 17, 29).

export type SimulationState = "INITIALIZING" | "READY" | "RUNNING" | "PAUSED" | "STOPPED";

export type PortEvent =
  | "CRANE_STARTED"
  | "CRANE_PAUSED"
  | "CONTAINER_PICKED"
  | "CONTAINER_DROPPED"
  | "TRUCK_ARRIVED"
  | "TRUCK_DEPARTED"
  | "LIGHTS_ENABLED"
  | "WEATHER_CHANGED"
  | "CYCLE_COMPLETED";

export type QualityProfile = "low" | "medium" | "high" | "ultra";

export type WeatherKind = "clear" | "rain" | "fog";

export type CameraMode = "orbit" | "aerial" | "isometric" | "cinematic" | "follow";

export type ContainerType = "20ft" | "40ft" | "high-cube" | "reefer";

export interface ContainerData {
  id: string;
  type: ContainerType;
  color: number;
  location: "ship" | "yard" | "truck" | "crane";
  position: { x: number; y: number; z: number };
  status: "stored" | "moving" | "loading" | "unloading";
}

export interface CraneStage {
  // Phases of the load-movement state machine (memorial 6.3).
  name:
    | "waiting"
    | "position"
    | "descend"
    | "attach"
    | "raise"
    | "transport"
    | "descend-load"
    | "detach"
    | "retract";
  progress: number; // 0..1 within the current stage
}

export interface ShipConfig {
  length: number;
  beam: number;
  hullHeight: number;
  containerRows: number;
  containerColumns: number;
  containerLevels: number;
  hullColor: number;
  deckColor: number;
  seed: number;
}
