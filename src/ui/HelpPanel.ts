// Keyboard-shortcut legend (memorial 22): toggled with H, hidden by default.

export class HelpPanel {
  el: HTMLDialogElement;

  constructor() {
    this.el = document.createElement("dialog");
    this.el.id = "help";
    this.el.innerHTML = `
      <h2>Shortcuts</h2>
      <table>
        <tr><td>Space</td><td>Pause / resume simulation</td></tr>
        <tr><td>1–5</td><td>Camera: orbit, aerial, isometric, cinematic, follow</td></tr>
        <tr><td>R</td><td>Reset camera view</td></tr>
        <tr><td>F</td><td>Focus camera on selected object</td></tr>
        <tr><td>+ / −</td><td>Simulation speed faster / slower</td></tr>
        <tr><td>T</td><td>Advance time of day one hour</td></tr>
        <tr><td>W</td><td>Cycle weather clear → rain → fog</td></tr>
        <tr><td>H</td><td>Toggle this help</td></tr>
        <tr><td>Click</td><td>Select and inspect object (double click: focus)</td></tr>
      </table>
      <button onclick="this.closest('dialog').close()">Close</button>`;
    document.body.appendChild(this.el);
  }

  toggle(): void {
    if (this.el.open) this.el.close();
    else this.el.showModal();
  }
}
