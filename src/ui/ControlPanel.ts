// Industrial dark control panel (memorial 16.5): simulation state, clock,
// weather, quality, speed and layer visibility controls.

import { Application } from "../app/Application.js";
import type { QualityProfile, WeatherKind } from "../types/sceneTypes.js";

const LAYERS = ["ship", "crane", "containers", "vehicles", "buildings", "lighting", "signage", "maritime", "decor"] as const;

export class ControlPanel {
  el: HTMLElement;

  constructor(private app: Application) {
    this.el = document.createElement("section");
    this.el.id = "control-panel";
    this.el.innerHTML = `
      <h2>Control</h2>
      <dl>
        <dt>State</dt><dd id="st">—</dd>
        <dt>Sim speed</dt><dd id="sp">1.0x</dd>
        <dt>Cycles</dt><dd id="cy">0</dd>
        <dt>Containers moved</dt><dd id="cm">0</dd>
      </dl>
      <div class="row" role="group" aria-label="Simulation">
        <button data-act="pause">Pause</button>
        <button data-act="resume">Resume</button>
        <button data-act="reset">Reset</button>
      </div>
      <div class="row" role="group" aria-label="Speed">
        <button data-act="slow">Slow</button>
        <button data-act="fast">Fast</button>
      </div>
      <label class="sel">Weather
        <select id="weather">
          <option value="clear">Clear</option>
          <option value="rain">Rain</option>
          <option value="fog">Fog</option>
        </select>
      </label>
      <label class="sel">Quality
        <select id="quality">
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high" selected>High</option>
          <option value="ultra">Ultra</option>
        </select>
      </label>
      <label class="sel">Hour <input id="hour" type="number" min="0" max="23.99" value="10" step="0.5"></label>
      <details id="layers"><summary>Layers</summary><div id="layerlist"></div></details>
    `;
    document.body.appendChild(this.el);

    this.el.querySelectorAll<HTMLButtonElement>("button").forEach((b) => {
      b.addEventListener("click", () => this.act(b.dataset.act ?? ""));
    });
    const weather = this.el.querySelector<HTMLSelectElement>("select#weather")!;
    weather.addEventListener("change", () => this.app.setWeather(weather.value as WeatherKind));
    const quality = this.el.querySelector<HTMLSelectElement>("select#quality")!;
    quality.addEventListener("change", () => this.app.setQuality(quality.value as QualityProfile));
    const hour = this.el.querySelector<HTMLInputElement>("input#hour")!;
    hour.addEventListener("input", () => this.app.setHour(Number(hour.value)));

    const list = this.el.querySelector("#layerlist")!;
    for (const name of LAYERS) {
      const id = `layer-${name}`;
      list.insertAdjacentHTML("beforeend", `<label><input id="${id}" type="checkbox" checked data-layer="${name}"></label><span>${name}</span>`);
      list.querySelector<HTMLInputElement>(`input#${id}`)!.addEventListener("change", (e) => {
        this.app.setLayer(name, (e.target as HTMLInputElement).checked);
      });
    }
  }

  private act(a: string): void {
    if (a === "pause") this.app.pause();
    else if (a === "resume") this.app.resume();
    else if (a === "reset") this.app.resetSim();
    else if (a === "slow") this.app.setSpeed(Math.max(0.25, this.app.sim.speed / 2));
    else if (a === "fast") this.app.setSpeed(Math.min(4, this.app.sim.speed * 2));
  }

  refresh(): void {
    const q = (id: string) => this.el.querySelector<HTMLElement>(`#${id}`)!;
    q("st").textContent = this.app.sim.state;
    q("sp").textContent = `${this.app.sim.speed.toFixed(2)}x`;
    q("cy").textContent = String(this.app.craneCtl.cyclesCompleted);
    q("cm").textContent = String(this.app.containersMoved);
  }
}
