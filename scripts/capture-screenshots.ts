// Deterministic capture of the 10 mandatory screenshots (memorial 25.2 / 26).
// Reuses the dev server when it is running; otherwise starts one just for
// the capture. Every shot is composed with an explicit camera, time of day
// and a fixed-step simulation advance, so the images are reproducible.

import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { spawn } from "node:child_process";

const BASE = "http://127.0.0.1:4321";
const OUT = new URL("../public/screenshots/", import.meta.url).pathname;

async function serverReachable(): Promise<boolean> {
  try {
    const res = await fetch(`${BASE}/`, { signal: AbortSignal.timeout(1500) });
    return res.ok;
  } catch {
    return false;
  }
}

async function waitForServer(ms = 20_000): Promise<boolean> {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await serverReachable()) return true;
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

async function main(): Promise<void> {
  mkdirSync(OUT, { recursive: true });

  let owned: ReturnType<typeof spawn> | null = null;
  if (!(await serverReachable())) {
    owned = spawn("npm", ["run", "dev"], { cwd: new URL("..", import.meta.url).pathname, stdio: "ignore" });
    if (!(await waitForServer())) throw new Error("dev server did not start");
  }

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));

  await page.goto(`${BASE}/?debug=1`);
  await page.waitForFunction(() => (window as any).__porto?.ready === true, null, { timeout: 30_000 });
  // Full-resolution render: uncapped DPR so the canvas backing buffer matches
  // the 2x device scale factor (2560x1440), instead of the 1x default.
  await page.evaluate(() => {
    const p = (window as any).__porto;
    p.app.renderM.maxPixelRatio = 4;
    p.setQuality("high");
    p.app.renderM.resize();
  });


  const ev = (js: string) => page.evaluate(js);

  const shot = async (name: string): Promise<void> => {
      await page.screenshot({ path: `${OUT}${name}`, timeout: 120_000 });
    console.log(`  ✓ ${name}`);
  };

  // 01 — panoramic composition, working daylight.
  await ev("window.__porto.pause(); window.__porto.setView(190,130,210, 0,12,0); window.__porto.setHour(10); window.__porto.advance(120)");
  await shot("01-visao-geral.png");

  // 02 — cargo ship detail, beam-on.
  await ev("window.__porto.setView(140,24,-17, 0,12,-17); window.__porto.advance(3)");
  await shot("02-navio.png");

  // 03 — crane carrying a container mid-transport.
  await ev(`(() => {
    const p = window.__porto;
    p.resume();
    for (let i = 0; i < 400; i++) {
      p.advance(0.5);
      if (p.app.craneCtl.stageName === 'transport') break;
    }
    p.pause();
    p.setView(-55,30,35, 0,22,5);
    p.advance(0.5);
  })()`);
  await shot("03-guindaste.png");

  // 04 — container yard organization.
  await ev("window.__porto.setView(-30,55,130, -4,8,62); window.__porto.advance(2)");
  await shot("04-patio.png");

  // 05 — trucks and equipment on the access road.
  await ev("window.__porto.setView(35,10,24, 60,3,40); window.__porto.advance(6)");
  await shot("05-veiculos.png");

  // 06 — night mode with artificial lighting.
  await ev("window.__porto.setView(190,120,210, 0,12,0); window.__porto.setHour(22.5); window.__porto.advance(6)");
  await shot("06-modo-noturno.png");

  // 07 — selection + inspector panel.
  await ev("window.__porto.setHour(10.5); window.__porto.selectShip(); window.__porto.setView(120,55,95, 0,14,-17); window.__porto.advance(2)");
  await shot("07-interacao.png");

  // 08 — aerial distribution view.
  await ev("window.__porto.setCamera('aerial'); window.__porto.pause(); window.__porto.advance(1)");
  await shot("08-vista-aerea.png");

  // 09 — golden hour lighting.
  await ev("window.__porto.setCamera('orbit'); window.__porto.setHour(18.3); window.__porto.setView(230,70,150, 0,12,0); window.__porto.advance(4)");
  await shot("09-por-do-sol.png");

  // 10 — didactic mode with labels.
  await ev("window.__porto.setDidactic(true); window.__porto.setHour(12); window.__porto.setView(190,130,210, 0,12,0); window.__porto.advance(3)");
  await shot("10-modo-didatico.png");

  const stats = await ev("window.__porto.stats()");
  console.log("Capture stats:", stats);
  if (errors.length) console.error("Page errors during capture:", errors);

  await browser.close();
  if (owned) {
    owned.kill();
  }
}

main().then(() => process.exit(0));
