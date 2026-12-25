// End-to-end smoke checks (memorial 27): the app boots, renders a live
// canvas, reacts to controls and produces no console errors.

import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/?debug=1");
  await page.waitForFunction(() => (window as any).__porto?.ready === true, null, { timeout: 20_000 });
});

test("boots with a live scene and populated containers", async ({ page }) => {
  const stats = await page.evaluate(() => (window as any).__porto.stats());
  expect(stats.state).toBe("RUNNING");
  expect(stats.containers).toBeGreaterThan(100);
  const canvas = page.locator("#scene");
  await expect(canvas).toBeVisible();
});

test("simulation advances and crane cycles", async ({ page }) => {
  const before = await page.evaluate(() => (window as any).__porto.stats().cycles);
  await page.evaluate(() => (window as any).__porto.advance(30));
  const after = await page.evaluate(() => (window as any).__porto.stats());
  expect(after.cycles).toBeGreaterThan(before);
  expect(after.containersMoved).toBeGreaterThan(0);
});

test("pause freezes motion, resume restores it", async ({ page }) => {
  await page.evaluate(() => (window as any).__porto.pause());
  const s1 = await page.evaluate(() => (window as any).__porto.stats());
  await page.evaluate(() => (window as any).__porto.advance(10));
  const s2 = await page.evaluate(() => (window as any).__porto.stats());
  expect(s2.state).toBe("PAUSED");
  expect(s2.containersMoved).toBe(s1.containersMoved);
  await page.evaluate(() => (window as any).__porto.resume());
  await page.evaluate(() => (window as any).__porto.advance(40));
  const s3 = await page.evaluate(() => (window as any).__porto.stats());
  expect(s3.state).toBe("RUNNING");
  expect(s3.containersMoved).toBeGreaterThan(s2.containersMoved);
});

test("camera modes switch without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  for (const mode of ["aerial", "isometric", "cinematic", "follow", "orbit"]) {
    await page.evaluate((m) => (window as any).__porto.setCamera(m), mode);
    await page.evaluate(() => (window as any).__porto.advance(2));
  }
  const canvas = page.locator("#scene");
  await expect(canvas).toBeVisible();
  expect(errors).toEqual([]);
});

test("keyboard shortcut toggles pause via state", async ({ page }) => {
  await page.keyboard.press("Space");
  let stats = await page.evaluate(() => (window as any).__porto.stats());
  expect(stats.state).toBe("PAUSED");
  await page.keyboard.press("Space");
  stats = await page.evaluate(() => (window as any).__porto.stats());
  expect(stats.state).toBe("RUNNING");
});

test("selection exposes inspector data", async ({ page }) => {
  await page.evaluate(() => (window as any).__porto.selectShip());
  const info = await page.evaluate(() => (window as any).__porto.app.selectionInfo());
  expect(info).not.toBeNull();
  expect(info.name).toContain("ship");
});
