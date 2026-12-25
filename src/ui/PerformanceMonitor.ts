// FPS readout (memorial 21.3): rolling frame time average, cheap DOM update.

export class PerformanceMonitor {
  el: HTMLElement;
  private frames = 0;
  private acc = 0;

  constructor() {
    this.el = document.createElement("div");
    this.el.id = "perf";
    this.el.textContent = "— fps";
    document.body.appendChild(this.el);
  }

  sample(dtMs: number): void {
    this.frames++;
    this.acc += dtMs;
    if (this.acc >= 500) {
      const fps = (this.frames * 1000) / this.acc;
      this.el.textContent = `${fps.toFixed(0)} fps`;
      this.el.dataset.warn = fps < 30 ? "1" : "0";
      this.frames = 0;
      this.acc = 0;
    }
  }
}
