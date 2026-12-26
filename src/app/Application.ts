// Application controller: builds the world, wires simulation to visuals and
// exposes the control surface used by the UI (memorial 18.1).

import * as THREE from "three";

import { sceneConfig } from "../config/sceneConfig.js";
import { SeededRandom } from "../core/SeededRandom.js";
import { SceneManager } from "../core/SceneManager.js";
import { RenderManager } from "../core/RenderManager.js";
import { CameraManager } from "../core/CameraManager.js";
import { SimulationManager } from "../core/SimulationManager.js";
import { InteractionManager } from "../core/InteractionManager.js";
import { GeometryFactory } from "../procedural/GeometryFactory.js";
import { MaterialFactory } from "../procedural/MaterialFactory.js";
import { TextureFactory } from "../procedural/TextureFactory.js";
import { ContainerManager } from "../simulation/ContainerManager.js";
import { CraneController } from "../simulation/CraneController.js";
import { Route } from "../simulation/RouteManager.js";
import { VehicleController } from "../simulation/VehicleController.js";
import { ShipGenerator } from "../entities/ship/ShipGenerator.js";
import type { ShipView } from "../entities/ship/ShipGenerator.js";
import { CraneGenerator } from "../entities/crane/CraneGenerator.js";
import type { CraneView } from "../entities/crane/CraneGenerator.js";
import { QuayGenerator } from "../entities/infrastructure/QuayGenerator.js";
import { LightingTowerGenerator } from "../entities/infrastructure/LightingTowerGenerator.js";
import type { TowerView } from "../entities/infrastructure/LightingTowerGenerator.js";
import { BuildingGenerator } from "../entities/buildings/BuildingGenerator.js";
import type { GatehouseView } from "../entities/buildings/BuildingGenerator.js";
import { VehicleGenerator } from "../entities/vehicles/VehicleGenerator.js";
import type { VehicleView } from "../entities/vehicles/VehicleGenerator.js";
import { MaritimeGenerator } from "../entities/maritime/MaritimeGenerator.js";
import type { BuoysView, TugView } from "../entities/maritime/MaritimeGenerator.js";
import { ContainerFactory } from "../entities/container/ContainerFactory.js";
import { ContainerView } from "../entities/container/ContainerView.js";
import { WaterSurface } from "../environment/WaterSurface.js";
import { SkySystem } from "../environment/SkySystem.js";
import { LightingSystem } from "../environment/LightingSystem.js";
import { WeatherSystem } from "../environment/WeatherSystem.js";
import type { CameraMode, WeatherKind, QualityProfile, ContainerData } from "../types/sceneTypes.js";

const SHIP_POS = new THREE.Vector3(0, 0, -17);
const CRANE = sceneConfig.crane;
const CONT_H = 2.7;

export interface VehicleInstance {
  controller: VehicleController;
  view: VehicleView;
  kind: string;
  info: Record<string, string | number>;
}

export class Application {
  sim = new SimulationManager();
  sceneM = new SceneManager();
  cameraM: CameraManager;
  renderM: RenderManager;
  interaction: InteractionManager;
  lighting: LightingSystem;
  sky: SkySystem;
  water: WaterSurface;
  weather: WeatherSystem;

  containers = new ContainerManager(
    sceneConfig.ship.containerRows,
    sceneConfig.ship.containerColumns,
    sceneConfig.ship.containerLevels,
    sceneConfig.yard.blocks,
    sceneConfig.yard.colsPerBlock,
    sceneConfig.yard.rowsPerBlock,
    sceneConfig.yard.maxStackHeight,
    sceneConfig.seed,
  );

  craneCtl: CraneController;
  shipView!: ShipView;
  craneView!: CraneView;
  vehicles: VehicleInstance[] = [];
  tug!: TugView & { controller?: VehicleController };
  buoys!: BuoysView;
  gate!: GatehouseView;
  towers: TowerView[] = [];
  route!: Route;

  carriedData: ContainerData | null = null;
  carriedMesh: THREE.Mesh | null = null;
  dropTarget: { kind: "transfer"; col: number; level: number } | { kind: "ship"; row: number; col: number; level: number } | null = null;
  containersMoved = 0;
  gearAngle = 0;
  ready = false;
  private didactic: THREE.Group | null = null;

  private rng: SeededRandom;
  private geoF = new GeometryFactory();
  private matF = new MaterialFactory();
  private texF: TextureFactory;
  private containerView!: ContainerView;
  private moorLines: { line: THREE.Line; ship: THREE.Vector3; quay: THREE.Vector3 }[] = [];

  constructor(canvas: HTMLCanvasElement, width: number, height: number) {
    this.rng = new SeededRandom(sceneConfig.seed);
    this.texF = new TextureFactory(new SeededRandom(sceneConfig.seed ^ 0x77));
    void this.geoF;
    void this.matF;

    this.cameraM = new CameraManager(width, height, canvas);
    this.renderM = new RenderManager(canvas, this.sceneM.scene, this.cameraM.activeCamera(), sceneConfig.rendering.maxPixelRatio);
    this.renderM.applyProfile(sceneConfig.quality);
    this.lighting = new LightingSystem(this.sceneM.scene, this.matF);
    this.sky = new SkySystem();
    this.sceneM.scene.add(this.sky.mesh);
    this.water = new WaterSurface(1500, 900);
    this.water.mesh.position.set(0, 0.6, -450);
    this.sceneM.scene.add(this.water.mesh);
    this.weather = new WeatherSystem(this.sceneM.scene, this.rng);
    this.lighting.setHour(sceneConfig.environment.hour);

    this.craneCtl = new CraneController(
      { topY: CRANE.height, parkZ: 2, minY: 3 },
      (e) => this.onCraneEvent(e),
    );

    this.build();

    this.interaction = new InteractionManager(
      canvas,
      this.sceneM.scene,
      () => this.cameraM.activeCamera(),
      () => this.sceneM.pickables(),
      (root, worldPos) => this.onSelection(root, worldPos),
      (root) => this.focusOnObject(root),
    );

    this.sim.ready();
    this.ready = true;
    if (sceneConfig.simulation.autoStart) this.sim.start();
  }

  private build(): void {
    const L = sceneConfig.ship.length;
    void L;

    // --- Land + roads --------------------------------------------------
    const ground = new THREE.Mesh(
      this.geoF.box(250, 2, 132),
      new THREE.MeshStandardMaterial({ map: this.texF.asphalt(), roughness: 0.95 }),
    );
    ground.position.set(0, 1, 100);
    ground.receiveShadow = true;
    this.sceneM.layers.decor.add(ground);

    const asphaltRoad = new THREE.MeshStandardMaterial({ color: 0x2c2e31, roughness: 0.9 });
    for (const [z, len] of [[40, 190], [70, 190]] as const) {
      const road = new THREE.Mesh(this.geoF.box(len, 0.08, 9), asphaltRoad);
      road.position.set(0, 2.06, z);
      road.receiveShadow = true;
      this.sceneM.layers.decor.add(road);
    }
    for (const x of [-95, 95]) {
      const leg = new THREE.Mesh(this.geoF.box(9, 0.08, 40), asphaltRoad);
      leg.position.set(x, 2.05, 55);
      leg.receiveShadow = true;
      this.sceneM.layers.decor.add(leg);
    }

    // --- Quay ------------------------------------------------------------
    const quay = new QuayGenerator(this.geoF, this.matF, this.texF, this.rng).build(
      sceneConfig.world.quayLength,
      sceneConfig.world.quayDepth,
    );
    quay.userData.pickable = true;
    this.sceneM.layers.signage.add(quay);

    // Transfer pad markings where the crane lands containers (z=18).
    for (let c = 0; c < 6; c++) {
      const pad = new THREE.Mesh(this.geoF.box(0.3, 0.05, 8), this.matF.paint(0xdedacd, 0.05, 0.8));
      pad.position.set(-36 + c * 12, 2.08, 18);
      this.sceneM.layers.signage.add(pad);
    }

    // --- Ship ------------------------------------------------------------
    const shipGen = new ShipGenerator(this.geoF, this.matF, { ...sceneConfig.ship, seed: sceneConfig.seed });
    this.shipView = shipGen.build();
    this.shipView.group.position.copy(SHIP_POS);
    this.shipView.group.userData.pickable = true;
    this.shipView.group.userData.info = { name: "Cargo ship CARGO-01", type: "Container ship", length: "190 m", beam: "30 m" };
    this.sceneM.layers.ship.add(this.shipView.group);

    for (const m of this.shipView.moorPoints) {
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(6 * 3), 3));
      const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0x3a3f45 }));
      this.moorLines.push({ line, ship: m.ship, quay: m.quay });
      this.sceneM.layers.ship.add(line);
    }

    // --- Crane ------------------------------------------------------------
    const craneGen = new CraneGenerator(this.geoF, this.matF, this.texF);
    this.craneView = craneGen.build(CRANE.height);
    this.craneView.group.userData.pickable = true;
    this.craneView.group.userData.info = this.craneView.info;
    this.sceneM.layers.crane.add(this.craneView.group);
    this.lighting.registerBlinker(this.matF.lamp(0xff3524));

    // --- Containers ------------------------------------------------------
    this.containers.populate();
    const containerFactory = new ContainerFactory(this.geoF, this.texF);
    this.containerView = new ContainerView(containerFactory, {
      "20ft": 700,
      "40ft": 700,
      "high-cube": 700,
      reefer: 700,
    });
    this.sceneM.layers.containers.add(this.containerView.group());
    this.refreshAllContainers();

    // --- Buildings ---------------------------------------------------------
    const buildings = new BuildingGenerator(this.geoF, this.matF);
    for (const [x, rot] of [[-60, 0], [30, 0.06]] as const) {
      const wh = buildings.buildWarehouse();
      wh.position.set(x, 2, 118);
      wh.rotation.y = rot;
      this.sceneM.layers.buildings.add(wh);
    }
    const admin = buildings.buildAdmin();
    admin.position.set(104, 2, 22);
    this.sceneM.layers.buildings.add(admin);
    this.gate = buildings.buildGatehouse();
    this.gate.group.position.set(88, 2, 40);
    this.gate.barrier.rotation.y = Math.PI / 2;
    this.sceneM.layers.buildings.add(this.gate.group);

    // --- Lighting towers ---------------------------------------------------
    const towers = new LightingTowerGenerator(this.geoF, this.matF);
    for (const x of [-100, -50, 0, 50, 100]) {
      const t = towers.build(30, x === 0 || x === 50);
      t.group.position.set(x, 2, 31);
      this.sceneM.layers.lighting.add(t.group);
      this.towers.push(t);
    }
    for (const x of [-80, -10, 60]) {
      const t = towers.build(26, false);
      t.group.position.set(x, 2, 66);
      this.sceneM.layers.lighting.add(t.group);
      this.towers.push(t);
    }

    // --- Decorations ---------------------------------------------------------
    this.scatterDecor();

    // --- Maritime ----------------------------------------------------------
    const maritime = new MaritimeGenerator(this.geoF, this.matF);
    this.buoys = maritime.buildBuoys(this.rng, 6, { x: [-140, 140], z: [-140, -60] });
    this.sceneM.layers.maritime.add(this.buoys.group);
    const tug = maritime.buildTugboat();
    this.tug = tug as TugView & { controller?: VehicleController };
    this.sceneM.layers.maritime.add(tug.group);

    // --- Vehicles -----------------------------------------------------------
    // Rounded-corner loop: the corner waypoints keep the Catmull-Rom curve
    // inside the road envelope (no overshoot at 90-degree turns).
    this.route = new Route([
      { x: -80, y: 2.04, z: 40 },
      { x: 80, y: 2.04, z: 40 },
      { x: 95, y: 2.04, z: 44 },
      { x: 95, y: 2.04, z: 66 },
      { x: 80, y: 2.04, z: 70 },
      { x: -80, y: 2.04, z: 70 },
      { x: -95, y: 2.04, z: 66 },
      { x: -95, y: 2.04, z: 44 },
    ]);
    this.spawnVehicles();
  }

  // World placement helpers --------------------------------------------------
  shipSlotWorld(row: number, col: number, level: number): THREE.Vector3 {
    return new THREE.Vector3(
      -60 + row * 12.6,
      7 + (level + 0.5) * CONT_H,
      -17 + (col - (sceneConfig.ship.containerColumns - 1) / 2) * 2.62,
    );
  }

  transferWorld(col: number, level: number): THREE.Vector3 {
    return new THREE.Vector3(-30 + col * 12, 2.2 + (level + 0.5) * CONT_H, 18);
  }

  yardWorld(block: number, col: number, row: number, level: number): THREE.Vector3 {
    return new THREE.Vector3(-104 + block * 50 + col * 12.6, 2 + (level + 0.5) * CONT_H, 50 + row * 2.92);
  }

  private refreshAllContainers(): void {
    for (const [key, data] of this.containers.ship) {
      const [row, col, level] = key.split(",").map(Number) as [number, number, number];
      const w = this.shipSlotWorld(row, col, level);
      data.position = { x: w.x, y: w.y, z: w.z };
      this.containerView.set(data, w);
    }
    for (const [key, data] of this.containers.yard) {
      const [b, col, row, level] = key.split(",").map(Number) as [number, number, number, number];
      const w = this.yardWorld(b, col, row, level);
      data.position = { x: w.x, y: w.y, z: w.z };
      this.containerView.set(data, w);
    }
  }

  // Crane mission logic -------------------------------------------------------
  private lastShipSlot: { row: number; col: number; level: number } | null = null;

  private assignMission(): void {
    const colNearCrane = Math.floor((sceneConfig.ship.containerColumns - 1) / 2);
    const pickShip = this.containers.removeTopShip(colNearCrane);
    if (pickShip) {
      const target = this.containers.freeTransferSlot();
      if (!target) {
        this.containers.ship.set(`${pickShip.slot.row},${pickShip.slot.col},${pickShip.slot.level}`, pickShip.data);
        return;
      }
      this.dropTarget = { kind: "transfer", col: target.col, level: target.level };
      const src = this.shipSlotWorld(pickShip.slot.row, pickShip.slot.col, pickShip.slot.level);
      const dst = this.transferWorld(target.col, target.level);
      this.startMovement(pickShip.data, src, dst);
      return;
    }
    const pickT = this.containers.removeTopTransfer();
    if (!pickT) return;
    const back = this.lastShipSlot ?? { row: 0, col: Math.floor((sceneConfig.ship.containerColumns - 1) / 2), level: 0 };
    this.dropTarget = { kind: "ship", row: back.row, col: back.col, level: back.level };
    const src = this.transferWorld(pickT.col, pickT.level);
    const dst = this.shipSlotWorld(back.row, back.col, back.level);
    this.startMovement(pickT.data, src, dst);
  }

  private startMovement(data: ContainerData, src: THREE.Vector3, dst: THREE.Vector3): void {
    this.carriedData = data;
    this.craneCtl.setMission(src.z, dst.z, src.y + CONT_H / 2, dst.y + CONT_H / 2);
    this.containerView.hide(data.id);
    this.craneCtl.start();
  }

  private onCraneEvent(e: "START" | "PICK" | "DROP" | "CYCLE"): void {
    if (e === "PICK") {
      if (this.carriedData && !this.carriedMesh) {
        this.carriedMesh = this.buildCarriedMesh(this.carriedData);
        this.sceneM.layers.containers.add(this.carriedMesh);
      }
      this.sim.emit("CONTAINER_PICKED");
    } else if (e === "DROP") {
      this.placeCarried();
      this.sim.emit("CONTAINER_DROPPED");
    } else if (e === "CYCLE") {
      this.sim.emit("CYCLE_COMPLETED");
    }
  }

  private buildCarriedMesh(data: ContainerData): THREE.Mesh {
    const dims: Record<string, [number, number, number]> = {
      "20ft": [6.06, 2.59, 2.44],
      "40ft": [12.19, 2.59, 2.44],
      "high-cube": [12.19, 2.89, 2.44],
      reefer: [12.19, 2.59, 2.44],
    };
    const [L, H, W] = dims[data.type]!;
    const mesh = new THREE.Mesh(
      this.geoF.box(L, H, W),
      new THREE.MeshStandardMaterial({ color: data.color, metalness: 0.45, roughness: 0.55 }),
    );
    mesh.castShadow = true;
    return mesh;
  }

  private placeCarried(): void {
    const t = this.dropTarget;
    if (!t || !this.carriedData) return;
    let w: THREE.Vector3;
    if (t.kind === "transfer") {
      this.containers.placeAtTransfer(t.col, t.level, this.carriedData);
      w = this.transferWorld(t.col, t.level);
    } else {
      this.containers.placeAtShipSlot(t.row, t.col, t.level, this.carriedData);
      w = this.shipSlotWorld(t.row, t.col, t.level);
      this.lastShipSlot = { row: t.row, col: t.col, level: t.level };
    }
    this.carriedData.position = { x: w.x, y: w.y, z: w.z };
    this.containerView.set(this.carriedData, w);
    if (this.carriedMesh) {
      this.sceneM.layers.containers.remove(this.carriedMesh);
      this.carriedMesh.geometry = this.geoF.box(0.01, 0.01, 0.01);
      this.carriedMesh = null;
    }
    this.carriedData = null;
    this.containersMoved += 1;
  }

  // ---- Frame update -------------------------------------------------------
  tick(dt: number, elapsed: number): void {
    this.sim.tick(dt);
    const running = this.sim.state === "RUNNING";
    const sdt = dt * this.sim.speed;

    // Crane.
    if (this.craneCtl.running) {
      this.craneCtl.update(sdt, 1);
    } else if (running && sceneConfig.simulation.craneEnabled) {
      this.assignMission();
    }
    {
      const pose = this.craneCtl.computePose();
      this.craneView.trolley.position.z = pose.trolleyZ;
      this.craneView.spreader.position.set(0, pose.spreaderY, pose.trolleyZ);
      const boomY = CRANE.height - 8;
      const cablePos = this.craneView.cables.geometry.getAttribute("position") as THREE.BufferAttribute;
      cablePos.setY(0, boomY);
      cablePos.setY(1, pose.spreaderY + 0.2);
      cablePos.setY(2, boomY);
      cablePos.setY(3, pose.spreaderY + 0.2);
      cablePos.setZ(0, pose.trolleyZ);
      cablePos.setZ(1, pose.trolleyZ);
      cablePos.setZ(2, pose.trolleyZ);
      cablePos.setZ(3, pose.trolleyZ);
      cablePos.needsUpdate = true;
      if (this.carriedMesh) {
        this.carriedMesh.position.set(0, pose.spreaderY - 1.65, pose.trolleyZ);
        this.carriedMesh.visible = this.craneCtl.carried;
      }
    }

    // Epicyclic gear set: the sun gear is driven by the hoist, and the planets
    // orbit the sun because their carrier angle follows the Willis equation.
    {
      const gv = this.craneView.gears;
      this.gearAngle += sdt * 1.6;
      gv.sun.rotation.z = this.gearAngle;
      gv.carrier.rotation.z = gv.gear.carrierAngle(this.gearAngle);
      for (let i = 0; i < gv.planets.length; i++) {
        gv.planets[i]!.rotation.z = gv.gear.planetSpin(this.gearAngle);
      }
    }

    // Vehicles.
    for (const v of this.vehicles) {
      v.controller.update(sdt, 1, []);
      const p = v.controller.pose();
      v.view.group.position.set(p.pos.x, 2, p.pos.z);
      v.view.group.rotation.y = p.heading;
      // Wheels have their axle along local Z; rolling forward (+X) is -Z rotation.
      const spin = -v.controller.distance / v.view.wheelRadius;
      for (const w of v.view.wheels) w.rotation.z = spin;
    }

    // Tugboat.
    if (this.tug.controller) {
      (this.tug.controller as VehicleController).update(sdt, 1);
      const p = (this.tug.controller as VehicleController).pose();
      this.tug.group.position.set(p.pos.x, 0.4 + Math.sin(elapsed * 0.9) * 0.15, p.pos.z);
      this.tug.group.rotation.y = p.heading;
      this.tug.group.rotation.z = Math.sin(elapsed * 0.6) * 0.02;
    }

    // Ship sway, moorings, radar.
    const bob = Math.sin(elapsed * 0.5) * 0.12;
    this.shipView.group.position.set(SHIP_POS.x, bob, SHIP_POS.z);
    this.shipView.group.rotation.z = Math.sin(elapsed * 0.4) * 0.004;
    this.shipView.group.rotation.x = Math.sin(elapsed * 0.33) * 0.003;
    if (this.shipView.radar) this.shipView.radar.rotation.y = elapsed * 0.8;
    for (const m of this.moorLines) {
      const attr = m.line.geometry.getAttribute("position") as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const shipP = m.ship.clone().add(new THREE.Vector3(SHIP_POS.x, bob, SHIP_POS.z));
      const sag = 1.2 + Math.sin(elapsed * 0.5) * 0.15;
      for (let i = 0; i < 6; i++) {
        const t = i / 5;
        arr[i * 3] = m.quay.x + (shipP.x - m.quay.x) * t;
        arr[i * 3 + 1] = m.quay.y + (shipP.y - m.quay.y) * t - Math.sin(Math.PI * t) * sag;
        arr[i * 3 + 2] = m.quay.z + (shipP.z - m.quay.z) * t;
      }
      attr.needsUpdate = true;
      m.line.geometry.computeBoundingSphere();
    }

    // Buoys.
    for (let i = 0; i < this.buoys.buoys.length; i++) {
      const b = this.buoys.buoys[i]!;
      b.position.y = 0.4 + Math.sin(elapsed * 0.8 + i * 1.7) * 0.25;
      b.rotation.x = Math.sin(elapsed * 0.6 + i) * 0.06;
    }

    // Gate barrier follows nearest truck.
    const truckCtl = this.vehicles.find((v) => v.kind === "truck")?.controller;
    const open = truckCtl ? Math.hypot(truckCtl.pose().pos.x - 88, truckCtl.pose().pos.z - 40) < 26 : false;
    this.gate.barrier.rotation.z = THREE.MathUtils.lerp(this.gate.barrier.rotation.z, open ? -1.35 : 0, Math.min(1, dt * 3));

    // Environment.
    this.weather.update(dt, this.sim.speed, sceneConfig.environment.windSpeed, this.tug.smokeAnchor.getWorldPosition(new THREE.Vector3()));
    this.lighting.update(elapsed, dt, this.sim.speed, this.weather.cloudCover, this.weather.wetness());
    this.sky.update(
      this.lighting.fog.color.clone().lerp(new THREE.Color(0x2e6cb0), 0.6),
      this.lighting.fog.color,
      this.lighting.sun.position,
      this.weather.cloudCover,
      this.lighting.nightFactor,
      elapsed,
    );
    this.water.update(elapsed, this.lighting.fog.color, this.lighting.fog.density);
    this.water.uniforms.sunDir!.value = this.lighting.sun.position;
    this.water.uniforms.night!.value = this.lighting.nightFactor;
    this.water.uniforms.waveAmp!.value = running ? 1 : 0.25;
    this.water.uniforms.chop!.value = this.weather.kind === "rain" ? 1 : 0;
    for (const t of this.towers) {
      if (t.realLight) t.realLight.intensity = this.lighting.nightFactor * 2.4;
    }
    this.renderM.exposure = 1.05 + this.lighting.nightFactor * 0.15;
  }

  // ---- Control surface -----------------------------------------------------
  setCameraMode(mode: CameraMode): void {
    this.cameraM.setMode(mode);
  }

  focusOnObject(root: THREE.Object3D): void {
    const box = new THREE.Box3().setFromObject(root);
    const c = new THREE.Vector3();
    const s = new THREE.Vector3();
    box.getCenter(c);
    box.getSize(s);
    this.cameraM.focusOn(c, Math.max(25, s.length() * 1.4));
  }

  focusSelection(): void {
    if (this.interaction.selected) this.focusOnObject(this.interaction.selected);
  }

  followSelected(): void {
    if (this.interaction.selected) this.cameraM.follow(this.interaction.selected);
  }

  resetView(): void {
    this.cameraM.resetView();
  }

  setHour(hour: number): void {
    this.lighting.setHour(hour);
    this.sim.emit("LIGHTS_ENABLED");
  }

  setWeather(kind: WeatherKind): void {
    this.weather.setKind(kind);
    this.sim.emit("WEATHER_CHANGED");
  }

  setSpeed(speed: number): void {
    this.sim.setSpeed(speed);
  }

  pause(): void {
    this.sim.pause();
  }

  resume(): void {
    this.sim.resume();
  }

  startSim(): void {
    this.sim.start();
  }

  resetSim(): void {
    this.sim.reset();
  }

  setQuality(q: QualityProfile): void {
    this.renderM.applyProfile(q);
    this.renderM.camera = this.cameraM.activeCamera();
  }

  setLayer(name: keyof SceneManager["layers"], visible: boolean): void {
    this.sceneM.setLayerVisible(name, visible);
  }

  selectionInfo(): { name: string; rows: [string, string][] } | null {
    if (!this.interaction.selected) return null;
    const info = this.interaction.selected.userData.info as Record<string, string | number> | undefined;
    if (!info) return null;
    const rows: [string, string][] = Object.entries(info).map(([k, v]) => [k, String(v)]);
    rows.push(["Cycles completed", String(this.craneCtl.cyclesCompleted)]);
    rows.push(["Containers moved", String(this.containersMoved)]);
    return { name: String(info.name ?? "Object"), rows };
  }

  private onSelection(root: THREE.Object3D | null, worldPos: THREE.Vector3 | null): void {
    void worldPos;
    if (root && root.userData.info) {
      const name = String((root.userData.info as Record<string, unknown>).name ?? "");
      if (name.startsWith("Truck")) this.sim.emit("TRUCK_ARRIVED");
    }
  }
  private spawnVehicles(): void {
    const vf = new VehicleGenerator(this.geoF, this.matF);
    const defs: { kind: string; build: () => VehicleView; speed: number; info: Record<string, string | number> }[] = [
      { kind: "truck", build: () => vf.buildTruck(), speed: 7.2,
        info: { name: "Container Truck TRK-01", type: "Truck", cargo: "20ft box" } },
      { kind: "truck", build: () => vf.buildTruck(), speed: 6.4,
        info: { name: "Container Truck TRK-02", type: "Truck", cargo: "40ft box" } },
      { kind: "truck", build: () => vf.buildTruck(), speed: 6.8,
        info: { name: "Container Truck TRK-03", type: "Truck", cargo: "empty" } },
      { kind: "forklift", build: () => vf.buildForklift(), speed: 4.5,
        info: { name: "Forklift FLT-01", type: "Forklift", capacity: "1.5 t" } },
      { kind: "reachstacker", build: () => vf.buildReachStacker(), speed: 5.2,
        info: { name: "Reach Stacker RS-01", type: "Reach stacker", reach: "12 m" } },
    ];
    for (let i = 0; i < defs.length; i++) {
      const def = defs[i]!;
      const view = def.build();
      const offset = (i / defs.length) * this.route.length;
      const controller = new VehicleController(this.route, def.speed, offset);
      this.sceneM.layers.vehicles.add(view.group);
      this.vehicles.push({ controller, view, kind: def.kind, info: def.info });
    }
  }

  private scatterDecor(): void {
    // Deterministic small props near the quay edge and yard (memorial 10.7):
    // bollards, pallets, barrels and cones.
    const rng = new SeededRandom(sceneConfig.seed + 7);
    const QY = 2; // quay slab top
    const steelDark = this.matF.paint(0x24272d, 0.55, 0.5);
    const bollardGeo = this.geoF.cyl(0.35, 0.42, 0.9, 10);
    for (let i = 0; i < 14; i++) {
      const x = -105 + i * 16 + rng.next() * 4;
      const b = new THREE.Mesh(bollardGeo, steelDark);
      b.position.set(x, QY + 0.45, 1.6);
      b.userData.info = { name: `Bollard B-${String(i + 1).padStart(2, "0")}`, type: "Mooring bollard" };
      this.sceneM.layers.decor.add(b);
    }
    const coneGeo = this.geoF.cone(0.35, 0.9, 10);
    const cone = this.matF.paint(0xe4571c, 0.6, 0.4);
    for (let i = 0; i < 8; i++) {
      const c = new THREE.Mesh(coneGeo, cone);
      c.position.set(-90 + i * 24 + rng.next() * 8, QY + 0.45, 30 + rng.next() * 3);
      this.sceneM.layers.decor.add(c);
    }
    const barrelGeo = this.geoF.cyl(0.55, 0.55, 1.15, 12);
    for (let i = 0; i < 6; i++) {
      const color = [0x2b6cb0, 0xb0432b, 0x3a7d44][i % 3]!;
      const b = new THREE.Mesh(barrelGeo, this.matF.paint(color, 0.6, 0.45));
      b.position.set(112 + rng.next() * 8, QY + 0.58, 8 + i * 4 + rng.next() * 2);
      this.sceneM.layers.decor.add(b);
    }
    const palletGeo = this.geoF.box(1.4, 0.18, 1.2);
    const wood = this.matF.paint(0x8a6b45, 0.75, 0.55);
    for (let i = 0; i < 7; i++) {
      const p2 = new THREE.Mesh(palletGeo, wood);
      p2.position.set(-40 + rng.next() * 24, QY + 0.09, 26 + rng.next() * 6);
      p2.rotation.y = rng.next() * Math.PI;
      this.sceneM.layers.decor.add(p2);
    }
  }


  // Didactic mode (screenshot 10): sprite labels over the main systems.
  setDidacticMode(on: boolean): void {
    if (on) {
      if (this.didactic) return;
      this.didactic = new THREE.Group();
      const label = (text: string, x: number, y: number, z: number): void => {
        const c = document.createElement("canvas");
        c.width = 512;
        c.height = 96;
        const ctx = c.getContext("2d")!;
        ctx.fillStyle = "rgba(20,23,28,0.85)";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.strokeStyle = "#e8a13a";
        ctx.lineWidth = 6;
        ctx.strokeRect(3, 3, c.width - 6, c.height - 6);
        ctx.fillStyle = "#ffd9a0";
        ctx.font = "bold 44px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, c.width / 2, c.height / 2);
        const tex = new THREE.CanvasTexture(c);
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
        sp.position.set(x, y, z);
        sp.scale.set(34, 6.4, 1);
        sp.renderOrder = 999;
        this.didactic!.add(sp);
      };
      label("Cargo ship CARGO-01", 0, 34, -17);
      label("Ship-to-shore crane", 0, 64, 12);
      label("Transfer pad", -30, 10, 18);
      label("Container yard", -4, 15, 66);
      label("Access road", 40, 7, 40);
      label("Warehouses", 60, 22, 118);
      this.sceneM.scene.add(this.didactic);
    } else if (this.didactic) {
      this.sceneM.scene.remove(this.didactic);
      this.didactic.traverse((o) => {
        if (o instanceof THREE.Sprite) o.material.dispose();
      });
      this.didactic = null;
    }
  }

}
