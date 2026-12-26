// Procedural epicyclic gear set mounted on the crane machinery house.
// Geometry only — the coupling between sun, planets and carrier lives in
// PlanetaryGear (src/simulation/GearTrain.ts).

import * as THREE from "three";

import { GeometryFactory } from "../../procedural/GeometryFactory.js";
import { MaterialFactory } from "../../procedural/MaterialFactory.js";
import { PlanetaryGear, pitchRadius } from "../../simulation/GearTrain.js";

export interface GearView {
  group: THREE.Group;
  sun: THREE.Mesh;
  carrier: THREE.Group;
  planets: THREE.Mesh[];
  ring: THREE.Mesh;
  gear: PlanetaryGear;
}

const MODULE = 0.16;

export class GearGenerator {
  constructor(private geo: GeometryFactory, private mat: MaterialFactory) {}

  build(spec: { sunTeeth: number; planetTeeth: number; planetCount: number }): GearView {
    const gear = new PlanetaryGear(spec);
    const group = new THREE.Group();
    const steel = this.mat.paint(0x9aa0a8, 0.85, 0.3);
    const brass = this.mat.paint(0xc9a227, 0.7, 0.35);
    const dark = this.mat.paint(0x2a2f36, 0.7, 0.45);

    const rSun = pitchRadius(gear.sunTeeth, MODULE);
    const rPlanet = pitchRadius(gear.planetTeeth, MODULE);
    const rRing = pitchRadius(gear.ringTeeth, MODULE);

    const sun = new THREE.Mesh(this.toothed(gear.sunTeeth, rSun, 0.5), brass);
    group.add(sun);

    // Carrier: a plate that carries the planet pins and orbits the sun.
    const carrier = new THREE.Group();
    const plate = new THREE.Mesh(this.geo.cyl(rSun + rPlanet * 0.9, rSun + rPlanet * 0.9, 0.18, 24), dark);
    plate.rotation.x = Math.PI / 2;
    plate.position.z = -0.42;
    carrier.add(plate);

    const planets: THREE.Mesh[] = [];
    for (let i = 0; i < gear.planetCount; i++) {
      const planet = new THREE.Mesh(this.toothed(gear.planetTeeth, rPlanet, 0.45), steel);
      const a = (i * Math.PI * 2) / gear.planetCount;
      planet.position.set(Math.cos(a) * (rSun + rPlanet), Math.sin(a) * (rSun + rPlanet), 0);
      carrier.add(planet);
      planets.push(planet);
    }
    group.add(carrier);

    // Fixed ring gear: an annulus of teeth around the planets.
    const ring = new THREE.Mesh(this.ringGeometry(gear.ringTeeth, rRing, 0.4), steel);
    group.add(ring);

    return { group, sun, carrier, planets, ring, gear };
  }

  /** Spur gear as an extruded toothed profile, axis along Z. */
  private toothed(teeth: number, radius: number, thickness: number): THREE.BufferGeometry {
    const shape = new THREE.Shape();
    const step = (Math.PI * 2) / teeth;
    // Addendum/dedendum from the module so neighbouring gears actually mesh.
    const rOut = radius + MODULE;
    const rIn = radius - MODULE * 1.25;
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.25;
      const a2 = a0 + step * 0.5;
      const a3 = a0 + step * 0.75;
      const pts: [number, number][] = [
        [Math.cos(a0) * rIn, Math.sin(a0) * rIn],
        [Math.cos(a1) * rOut, Math.sin(a1) * rOut],
        [Math.cos(a2) * rOut, Math.sin(a2) * rOut],
        [Math.cos(a3) * rIn, Math.sin(a3) * rIn],
      ];
      pts.forEach(([x, y], k) => {
        if (i === 0 && k === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      });
    }
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 1 });
    g.translate(0, 0, -thickness / 2);
    return g;
  }

  /** Internal ring gear: solid outer rim, teeth pointing inward at the planets. */
  private ringGeometry(teeth: number, radius: number, thickness: number): THREE.BufferGeometry {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, radius + MODULE * 5, 0, Math.PI * 2, false);

    // The bore is the toothed profile: tips point inward, roots sit at the pitch circle.
    const bore = new THREE.Path();
    const step = (Math.PI * 2) / teeth;
    // Internal teeth: tips point inward, roots sit outside the pitch circle.
    const rTip = radius - MODULE;
    const rRoot = radius + MODULE * 1.25;
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.25;
      const a2 = a0 + step * 0.5;
      const a3 = a0 + step * 0.75;
      const pts: [number, number][] = [
        [Math.cos(a0) * rRoot, Math.sin(a0) * rRoot],
        [Math.cos(a1) * rTip, Math.sin(a1) * rTip],
        [Math.cos(a2) * rTip, Math.sin(a2) * rTip],
        [Math.cos(a3) * rRoot, Math.sin(a3) * rRoot],
      ];
      pts.forEach(([x, y], k) => {
        if (i === 0 && k === 0) bore.moveTo(x, y);
        else bore.lineTo(x, y);
      });
    }
    bore.closePath();
    shape.holes.push(bore);

    const g = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 1 });
    g.translate(0, 0, -thickness / 2);
    return g;
  }
}
