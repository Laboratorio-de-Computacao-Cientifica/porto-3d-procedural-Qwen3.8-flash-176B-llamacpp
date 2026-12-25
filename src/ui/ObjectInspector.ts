// Inspector card for the clicked object (memorial 23.1-23.3): name plate
// plus metadata rows, refreshed while a selection exists.

import { Application } from "../app/Application.js";

export class ObjectInspector {
  el: HTMLElement;

  constructor(private app: Application) {
    this.el = document.createElement("aside");
    this.el.id = "inspector";
    this.el.innerHTML = `<h2>Inspector</h2><p id="body">Click an object to inspect it.</p>`;
    document.body.appendChild(this.el);
  }

  refresh(): void {
    const body = this.el.querySelector("p#body")!;
    const info = this.app.selectionInfo();
    if (!info) {
      body.textContent = "Click an object to inspect it.";
      return;
    }
    body.innerHTML = `<strong>${info.name}</strong><ul>` +
      info.rows.map(([k, v]) => `<li><span>${k}</span> <b>${v}</b></li>`).join("") +
      `</ul>`;
  }
}
