// Day/night cycle driving sun position, sky color, fog, exposure, emissive
// lamps and beacon blinking (memorial 12 + 12.6).

import * as THREE from "three";

import { MaterialFactory } from "../procedural/MaterialFactory.js";

export class LightingSystem {
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  ambient: THREE.AmbientLight;
  moon: THREE.DirectionalLight;

  fog = new THREE.FogExp2(0x9db2c0, 0.0011);
  hour = 16.5; // 0..24 virtual clock
  nightFactor = 0;
  windSpeed = 0.3;

  private blinkers: THREE.MeshStandardMaterial[] = [];

  constructor(
    private scene: THREE.Scene,
    private mat: MaterialFactory,
  ) {
    this.sun = new THREE.DirectionalLight(0xfff0d8, 2.1);
    this.sun.castShadow = true;
    const s = 240;
    this.sun.shadow.camera.left = -s;
    this.sun.shadow.camera.right = s;
    this.sun.shadow.camera.top = s;
    this.sun.shadow.camera.bottom = -s;
    this.sun.shadow.camera.near = 10;
    this.sun.shadow.camera.far = 600;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.hemi = new THREE.HemisphereLight(0xbfd4e8, 0x54504a, 0.9);
    this.ambient = new THREE.AmbientLight(0xffffff, 0.25);
    this.moon = new THREE.DirectionalLight(0x7f96c8, 0);
    this.moon.position.set(-120, 200, -60);
    this.scene.add(this.sun, this.sun.target, this.hemi, this.ambient, this.moon);
    this.scene.fog = this.fog;
  }

  registerBlinker(mat: THREE.MeshStandardMaterial): void {
    this.blinkers.push(mat);
  }

  update(elapsed: number, dt: number, speed: number, weatherCloud: number, rainWet: number): void {
    // Virtual clock: 1 sim-second = 1 real minute at 1x when cycling, but
    // hour is authoritative when the user sets it manually.
    const h = (this.hour % 24 + 24) % 24;
    const dayT = (h - 6) / 12; // sunrise at 06:00, sunset at 18:00
    const elev = Math.sin(Math.PI * dayT);
    this.nightFactor = THREE.MathUtils.clamp(0.5 - elev * 2.2, 0, 1);

    const sunDir = new THREE.Vector3(Math.cos(Math.PI * dayT) * 260, Math.max(-40, elev * 240), 60);
    this.sun.position.copy(sunDir);
    this.sun.target.position.set(0, 0, 0);

    const golden = THREE.MathUtils.clamp(1 - Math.abs(elev) * 4, 0, 1);
    const dayColor = new THREE.Color(0xfff0d8).lerp(new THREE.Color(0xff8a4a), golden);
    this.sun.color.copy(dayColor);
    this.sun.intensity = Math.max(0, elev * 2.2) * (1 - weatherCloud * 0.45);
    this.moon.intensity = this.nightFactor * 0.35;
    this.hemi.intensity = 0.35 + Math.max(0, elev) * 0.7;
    this.ambient.intensity = 0.12 + this.nightFactor * 0.05;

    // Fog: denser at dusk, heavier with weather.
    const fogCol = new THREE.Color(0x9db2c0)
      .lerp(new THREE.Color(0xd88a5a), THREE.MathUtils.clamp(1 - Math.abs(elev) * 2.5, 0, 1) * 0.6)
      .lerp(new THREE.Color(0x0d1420), this.nightFactor * 0.85)
      .lerp(new THREE.Color(0x5a5f66), weatherCloud * 0.5);
    this.fog.color.copy(fogCol);
    this.fog.density = 0.0008 + weatherCloud * 0.0012 + rainWet * 0.001;

    // Emissive lamps fade in with night; beacons blink always.
    for (const m of this.mat.lampList) {
      m.emissiveIntensity = this.nightFactor * 1.6;
    }
    for (const m of this.mat.nightGlassList) {
      m.emissiveIntensity = 0.2 + this.nightFactor * 0.8;
    }
    for (let i = 0; i < this.blinkers.length; i++) {
      const phase = Math.sin((elapsed + i * 0.9) * 4.5);
      this.blinkers[i]!.emissiveIntensity = 0.6 + Math.max(0, phase) * 1.4;
    }
    void dt;
    void speed;
  }

  setHour(hour: number): void {
    this.hour = ((hour % 24) + 24) % 24;
  }
}
