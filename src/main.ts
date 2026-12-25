// Entry point (memorial 31): build the app, drive the frame loop, wire
// keyboard shortcuts (22) and expose a debug surface when ?debug=1 so the
// screenshot/e2e harness can control the scene deterministically.

import { Application } from "./app/Application.js";
import { ControlPanel } from "./ui/ControlPanel.js";
import { HelpPanel } from "./ui/HelpPanel.js";
import { ObjectInspector } from "./ui/ObjectInspector.js";
import { PerformanceMonitor } from "./ui/PerformanceMonitor.js";

const canvas = document.getElementById("scene") as HTMLCanvasElement;
const debug = new URLSearchParams(location.search).has("debug");

let app: Application;
try {
  app = new Application(canvas, window.innerWidth, window.innerHeight);
} catch (err) {
  // Memorial 30.2: WebGL unavailable → readable fallback, not a blank page.
  const box = document.createElement("div");
  box.id = "webgl-fallback";
  box.textContent = "WebGL is not available in this browser. The port simulation needs a working WebGL 2 context.";
  document.body.appendChild(box);
  console.error("Failed to start:", err);
  throw err;
}

const panel = new ControlPanel(app);
const inspector = new ObjectInspector(app);
const perf = new PerformanceMonitor();
const help = new HelpPanel();

// Memorial 24: context loss → message + rebuild on restore.
app.renderM.onContextLost(
  () => {
    const box = document.createElement("div");
    box.id = "webgl-fallback";
    box.textContent = "WebGL context lost. The scene will reload when the browser restores it.";
    document.body.appendChild(box);
  },
  () => {
    document.getElementById("webgl-fallback")?.remove();
  },
);

window.addEventListener("resize", () => {
  app.cameraM.resize(window.innerWidth, window.innerHeight);
  app.renderM.resize();
});

// Keyboard shortcuts (memorial 22).
const WEATHER_ORDER = ["clear", "rain", "fog"] as const;
window.addEventListener("keydown", (e) => {
  if (e.repeat || (e.target as HTMLElement)?.tagName === "INPUT") return;
  switch (e.key) {
    case " ":
      app.sim.state === "RUNNING" ? app.pause() : app.resume();
      e.preventDefault();
      break;
    case "1": app.setCameraMode("orbit"); break;
    case "2": app.setCameraMode("aerial"); break;
    case "3": app.setCameraMode("isometric"); break;
    case "4": app.setCameraMode("cinematic"); break;
    case "5": app.setCameraMode("follow"); break;
    case "r": case "R": app.resetView(); break;
    case "f": case "F": app.focusSelection(); break;
    case "+": case "=": app.setSpeed(Math.min(4, app.sim.speed * 2)); break;
    case "-": app.setSpeed(Math.max(0.25, app.sim.speed / 2)); break;
    case "t": case "T": app.setHour(app.lighting.hour + 1); break;
    case "w": case "W": {
      const i = WEATHER_ORDER.indexOf(app.weather.kind as (typeof WEATHER_ORDER)[number]);
      app.setWeather(WEATHER_ORDER[(i + 1) % WEATHER_ORDER.length]!);
      break;
    }
    case "h": case "H": help.toggle(); break;
    default: return;
  }
});

let last = performance.now();
let elapsed = 0;
function frame(now: number): void {
  const dtMs = now - last;
  last = now;
  const dt = Math.min(0.1, dtMs / 1000); // clamp after tab-switch
  elapsed += dt;
  app.cameraM.update(dt);
  app.tick(dt, elapsed);
  app.renderM.render();
  perf.sample(dtMs);
  panel.refresh();
  inspector.refresh();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if (debug) {
  // Deterministic control surface for Playwright/screenshot harnesses.
  (window as unknown as Record<string, unknown>).__porto = {
    ready: true,
    app,
    setHour: (h: number) => app.setHour(h),
    setWeather: (k: "clear" | "rain" | "fog") => app.setWeather(k),
    setCamera: (m: "orbit" | "aerial" | "isometric" | "cinematic" | "follow") => app.setCameraMode(m),
    setSpeed: (s: number) => app.setSpeed(s),
    pause: () => app.pause(),
    resume: () => app.resume(),
    setQuality: (q: "low" | "medium" | "high" | "ultra") => app.setQuality(q),
    setDidactic: (on: boolean) => app.setDidacticMode(on),
    setView: (px: number, py: number, pz: number, tx: number, ty: number, tz: number) => {
      app.cameraM.perspective.position.set(px, py, pz);
      app.cameraM.ortho.position.set(px, py, pz);
      app.cameraM.orbit.target.set(tx, ty, tz);
      app.cameraM.orbit.update();
    },
    selectShip: () => app.interaction.select(app.shipView.group, app.shipSlotWorld(4, 2, 2), false),
    // Run N simulated seconds synchronously (fixed step) and paint one frame.
    advance: (seconds: number) => {
      const step = 1 / 60;
      for (let t = 0; t < seconds; t += step) {
        app.cameraM.update(step);
        app.tick(step, elapsed + t);
      }
      elapsed += seconds;
      app.renderM.render();
    },
    stats: () => ({
      state: app.sim.state,
      speed: app.sim.speed,
      cycles: app.craneCtl.cyclesCompleted,
      containersMoved: app.containersMoved,
      containers: app.containers.ship.size + app.containers.yard.size + app.containers.transfer.size,
      stage: app.craneCtl.stageName,
    }),
  };
}

export { app };
