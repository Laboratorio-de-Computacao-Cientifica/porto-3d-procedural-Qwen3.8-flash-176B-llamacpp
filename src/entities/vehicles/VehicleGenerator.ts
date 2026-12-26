// Procedural industrial vehicles: container truck, forklift and reach stacker
// (memorial 10.1-10.3). Wheels are returned so controllers can spin them.

import * as THREE from "three";

import { GeometryFactory } from "../../procedural/GeometryFactory.js";
import { MaterialFactory } from "../../procedural/MaterialFactory.js";

export interface VehicleView {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  headLamp?: THREE.Mesh;
  tailLamp?: THREE.Mesh;
  beacon?: THREE.Mesh;
  forks?: THREE.Object3D; // forklift forks / reacher boom
  wheelRadius: number;
}

export class VehicleGenerator {
  constructor(private geo: GeometryFactory, private mat: MaterialFactory) {}

  buildTruck(): VehicleView {
    const g = new THREE.Group();
    const wheels: THREE.Mesh[] = [];
    const cabColor = 0xc23b26;
    const chassis = this.mat.paint(0x30353c, 0.7, 0.4);
    const rubber = this.mat.rubber();

    // Chassis.
    const frame = new THREE.Mesh(this.geo.box(15.5, 0.6, 2.4), chassis);
    frame.position.set(0, 1.2, 0);
    g.add(frame);
    // Cabin.
    const cab = new THREE.Mesh(this.geo.box(3.4, 2.6, 2.5), this.mat.paint(cabColor, 0.4, 0.45));
    cab.position.set(6.2, 2.9, 0);
    cab.castShadow = true;
    g.add(cab);
    // Windscreen + side windows.
    const glass = this.mat.glassNight();
    const wind = new THREE.Mesh(this.geo.box(0.12, 1.5, 2.1), glass);
    wind.position.set(7.95, 3.3, 0);
    g.add(wind);
    for (const sz of [-1.3, 1.3]) {
      const win = new THREE.Mesh(this.geo.box(2.2, 1.1, 0.1), glass);
      win.position.set(6.2, 3.3, sz);
      g.add(win);
    }
    // Mirrors.
    for (const sz of [-1.7, 1.7]) {
      const arm = new THREE.Mesh(this.geo.box(0.8, 0.1, 0.1), chassis);
      arm.position.set(7.6, 3.6, sz);
      g.add(arm);
    }
    // Container support frame + transported container placeholder color.
    const support = new THREE.Mesh(this.geo.box(11.5, 0.3, 2.5), chassis);
    support.position.set(-1.6, 1.75, 0);
    g.add(support);
    // Fuel tank + mudguards.
    const tank = new THREE.Mesh(this.geo.cyl(0.6, 0.6, 1.8, 10), this.mat.paint(0x9aa0a8, 0.85, 0.3));
    tank.rotation.z = Math.PI / 2;
    tank.position.set(3.6, 1.6, 1.5);
    g.add(tank);
    // Wheels: 3 axles trailer + 2 bogie.
    const wheel = this.geo.wheel(0.85, 0.55, "z");
    for (const x of [5.4, 2.2, -9.8, -7.6, -5.4, -3.2]) {
      for (const sz of [-1.35, 1.35]) {
        const w = new THREE.Mesh(wheel, rubber);
        w.position.set(x, 0.85, sz);
        g.add(w);
        wheels.push(w);
      }
    }
    // Head/tail lamps.
    const headLamp = new THREE.Mesh(this.geo.sphere(0.16), this.mat.lamp(0xfff2c0));
    headLamp.position.set(8.0, 2.0, 0.8);
    g.add(headLamp);
    const tailLamp = new THREE.Mesh(this.geo.sphere(0.14), this.mat.lamp(0xff2a1a));
    tailLamp.position.set(-7.8, 1.8, -1.0);
    g.add(tailLamp);
    // Roof beacon.
    const beacon = new THREE.Mesh(this.geo.sphere(0.18), this.mat.lamp(0xffa020));
    beacon.position.set(6.2, 4.4, 0);
    g.add(beacon);

    return { group: g, wheels, headLamp, tailLamp, beacon, wheelRadius: 0.85 };
  }

  buildForklift(): VehicleView {
    const g = new THREE.Group();
    const wheels: THREE.Mesh[] = [];
    const body = this.mat.paint(0xd78a24, 0.6, 0.45);
    const dark = this.mat.paint(0x2a2f36, 0.7, 0.45);

    const chassis = new THREE.Mesh(this.geo.box(3.2, 1.2, 1.9), body);
    chassis.position.set(0, 1.1, 0);
    g.add(chassis);
    // Overhead guard + seat block.
    for (const dx of [-1.2, 1.2])
      for (const dz of [-0.8, 0.8]) {
        const post = new THREE.Mesh(this.geo.box(0.14, 2.4, 0.14), dark);
        post.position.set(dx, 2.9, dz);
        g.add(post);
      }
    const roof = new THREE.Mesh(this.geo.box(2.8, 0.16, 1.9), dark);
    roof.position.set(0, 4.1, 0);
    g.add(roof);
    // Counterweight at the rear.
    const cw = new THREE.Mesh(this.geo.box(0.9, 1.1, 1.7), dark);
    cw.position.set(-1.9, 1.0, 0);
    g.add(cw);
    // Mast: two uprights + carriage (forks move with the carriage).
    const carriage = new THREE.Object3D();
    for (const dz of [-0.55, 0.55]) {
      const upright = new THREE.Mesh(this.geo.box(0.18, 4.2, 0.22), dark);
      upright.position.set(1.9, 2.6, dz);
      g.add(upright);
    }
    const bar = new THREE.Mesh(this.geo.box(0.25, 0.3, 1.3), dark);
    bar.position.set(1.9, 1.2, 0);
    carriage.add(bar);
    for (const dz of [-0.45, 0.45]) {
      const fork = new THREE.Mesh(this.geo.box(1.6, 0.12, 0.22), this.mat.paint(0x4a5058, 0.8, 0.35));
      fork.position.set(2.9, 1.05, dz);
      carriage.add(fork);
    }
    g.add(carriage);
    // Small wheels.
    const wheel = this.geo.wheel(0.55, 0.4, "z");
    for (const x of [1.1, -1.3])
      for (const sz of [-0.95, 0.95]) {
        const w = new THREE.Mesh(wheel, this.mat.rubber());
        w.position.set(x, 0.55, sz);
        g.add(w);
        wheels.push(w);
      }
    const beacon = new THREE.Mesh(this.geo.sphere(0.14), this.mat.lamp(0xffa020));
    beacon.position.set(-0.9, 4.35, 0);
    g.add(beacon);
    return { group: g, wheels, beacon, forks: carriage, wheelRadius: 0.55 };
  }

  buildReachStacker(): VehicleView {
    const g = new THREE.Group();
    const wheels: THREE.Mesh[] = [];
    const heavy = this.mat.paint(0xc97b2f, 0.6, 0.45);
    const dark = this.mat.paint(0x2a2f36, 0.7, 0.45);

    // Heavy chassis, cab high at the front, counterweight rear.
    const chassis = new THREE.Mesh(this.geo.box(9.5, 1.1, 2.8), heavy);
    chassis.position.set(0, 1.6, 0);
    g.add(chassis);
    const cw = new THREE.Mesh(this.geo.box(2.2, 2.2, 2.6), dark);
    cw.position.set(-4.6, 2.2, 0);
    g.add(cw);
    const cab = new THREE.Mesh(this.geo.box(2.6, 2.6, 2.4), heavy);
    cab.position.set(2.6, 3.6, 0);
    g.add(cab);
    const glass = this.mat.glassNight();
    const win = new THREE.Mesh(this.geo.box(0.12, 1.3, 2.0), glass);
    win.position.set(3.95, 3.9, 0);
    g.add(win);
    // Telescopic boom: two nested sections + spreader at the tip.
    const boom = new THREE.Object3D();
    const s1 = new THREE.Mesh(this.geo.box(7.5, 0.7, 0.7), this.mat.paint(0xb35a1f, 0.65, 0.4));
    s1.position.set(1.0, 0, 0);
    const s2 = new THREE.Mesh(this.geo.box(6.5, 0.55, 0.55), this.mat.paint(0xd78a24, 0.65, 0.4));
    s2.position.set(5.6, 0, 0);
    boom.add(s1, s2);
    const spreader = new THREE.Mesh(this.geo.box(1.4, 0.5, 6.2), this.mat.paint(0xe8c81a, 0.6, 0.4));
    spreader.position.set(9.4, 0, 0);
    boom.add(spreader);
    boom.position.set(2.0, 3.2, 0);
    boom.rotation.z = 0.6;
    g.add(boom);
    // Hydraulic cylinder along the boom.
    const hyd = new THREE.Mesh(this.geo.cyl(0.18, 0.18, 6, 8), this.mat.paint(0x6a6f78, 0.85, 0.3));
    hyd.rotation.z = Math.PI / 2;
    hyd.position.set(3.2, 2.6, 0.9);
    hyd.rotation.x = 0;
    g.add(hyd);
    // Big industrial tires.
    const wheel = this.geo.wheel(1.35, 0.8, "z");
    for (const x of [3.2, -3.6])
      for (const sz of [-1.5, 1.5]) {
        const w = new THREE.Mesh(wheel, this.mat.rubber());
        w.position.set(x, 1.35, sz);
        g.add(w);
        wheels.push(w);
      }
    const beacon = new THREE.Mesh(this.geo.sphere(0.16), this.mat.lamp(0xffa020));
    beacon.position.set(2.6, 5.2, 0);
    g.add(beacon);
    return { group: g, wheels, beacon, forks: boom, wheelRadius: 1.35 };
  }
}
