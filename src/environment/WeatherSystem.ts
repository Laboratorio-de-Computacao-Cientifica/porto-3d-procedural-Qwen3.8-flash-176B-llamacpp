// Toggleable rain particles, funnel smoke and flags (memorial 13.1-13.3).
// Cheap: fixed buffers, CPU-updated, hidden when inactive.

import * as THREE from "three";

export class WeatherSystem {
  rain: THREE.Points;
  smoke: THREE.Points;
  kind: "clear" | "rain" | "fog" = "clear";
  rainIntensity = 0; // 0..1, animated
  cloudCover = 0.15;

  private rainVel: Float32Array;
  private smokeLife: Float32Array;
  private smokeOrigin: THREE.Vector3;
  private flags: THREE.Mesh[] = [];

  constructor(scene: THREE.Scene, rng: { range(a: number, b: number): number }) {
    // Rain column volume centred on the action.
    const N = 900;
    const pos = new Float32Array(N * 3);
    this.rainVel = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = rng.range(-160, 160);
      pos[i * 3 + 1] = rng.range(0, 70);
      pos[i * 3 + 2] = rng.range(-120, 140);
      this.rainVel[i] = rng.range(38, 62);
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const rainMat = new THREE.PointsMaterial({ color: 0xbfc8d0, size: 0.16, transparent: true, opacity: 0.6 });
    this.rain = new THREE.Points(rainGeo, rainMat);
    this.rain.visible = false;
    scene.add(this.rain);

    // Smoke plume (shared buffer reused for tug funnel; origin set later).
    const M = 24;
    const sp = new Float32Array(M * 3);
    this.smokeLife = new Float32Array(M);
    for (let i = 0; i < M; i++) this.smokeLife[i] = rng.range(0, 1);
    const smokeGeo = new THREE.BufferGeometry();
    smokeGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
    const smokeMat = new THREE.PointsMaterial({ color: 0x9aa0a8, size: 1.6, transparent: true, opacity: 0.35, depthWrite: false });
    this.smoke = new THREE.Points(smokeGeo, smokeMat);
    scene.add(this.smoke);
    this.smokeOrigin = new THREE.Vector3(0, -50, 0); // below scene until anchored

    // Flags along the quay: simple planes that sway with wind.
    for (const x of [-60, 0, 60]) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.1, 8, 6),
        new THREE.MeshStandardMaterial({ color: 0x8a8f96, metalness: 0.7, roughness: 0.4 }),
      );
      pole.position.set(x, 6, 30);
      pole.castShadow = true;
      const flag = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 1.5, 8, 4),
        new THREE.MeshStandardMaterial({ color: 0xc23b26, side: THREE.DoubleSide, roughness: 0.8 }),
      );
      flag.position.set(x + 1.4, 9.2, 30);
      scene.add(pole, flag);
      this.flags.push(flag);
    }
  }

  setKind(kind: "clear" | "rain" | "fog"): void {
    this.kind = kind;
  }

  update(dt: number, simSpeed: number, windSpeed: number, shipFunnel?: THREE.Vector3): void {
    const target = this.kind === "rain" ? 1 : 0;
    this.rainIntensity += (target - this.rainIntensity) * Math.min(1, dt * 2);
    this.rain.visible = this.rainIntensity > 0.05;
    (this.rain.material as THREE.Material).opacity = 0.6 * this.rainIntensity;

    if (this.rain.visible) {
      const pos = this.rain.geometry.getAttribute("position") as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      for (let i = 0; i < this.rainVel.length; i++) {
        arr[i * 3 + 1] = (arr[i * 3 + 1] ?? 0) - this.rainVel[i]! * dt * simSpeed;
        arr[i * 3] = (arr[i * 3] ?? 0) + windSpeed * 6 * dt * simSpeed;
        if ((arr[i * 3 + 1] ?? 0) < 0) {
          arr[i * 3 + 1] = 70;
          arr[i * 3] = -160 + Math.random() * 320;
        }
      }
      pos.needsUpdate = true;
    }

    // Smoke: particles rise from the funnel anchor, drift with wind.
    if (shipFunnel) this.smokeOrigin.copy(shipFunnel);
    const sp = this.smoke.geometry.getAttribute("position") as THREE.BufferAttribute;
    const sarr = sp.array as Float32Array;
    for (let i = 0; i < this.smokeLife.length; i++) {
      let life = this.smokeLife[i]! + dt * simSpeed * 0.12;
      if (life > 1) life = 0;
      this.smokeLife[i] = life;
      sarr[i * 3] = this.smokeOrigin.x + life * (2 + windSpeed * 8);
      sarr[i * 3 + 1] = this.smokeOrigin.y + life * 9;
      sarr[i * 3 + 2] = this.smokeOrigin.z + Math.sin(i * 2.1) * life * 1.5;
    }
    sp.needsUpdate = true;

    // Flag sway via vertex displacement on the CPU (small grids).
    for (const flag of this.flags) {
      const g = flag.geometry as THREE.PlaneGeometry;
      const pa = g.getAttribute("position") as THREE.BufferAttribute;
      for (let v = 0; v < pa.count; v++) {
        const x = pa.getX(v);
        pa.setZ(v, Math.sin(x * 2.0 + performance.now() * 0.002 * (1 + windSpeed * 3)) * (0.12 + 0.08 * windSpeed) * (x + 1.3));
      }
      pa.needsUpdate = true;
    }

    this.cloudCover = this.kind === "clear" ? 0.12 : this.kind === "fog" ? 0.55 : 0.45;
  }

  wetness(): number {
    return this.kind === "rain" ? this.rainIntensity : 0;
  }
}
