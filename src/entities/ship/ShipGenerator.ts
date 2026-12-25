// Procedural container ship (memorial 5). The hull is a lofted mesh built
// from transverse sections — never a plain box — with vertex colors for the
// antifouling band, plus superstructure, deck fittings and navigation lights.

import * as THREE from "three";

import { GeometryFactory } from "../../procedural/GeometryFactory.js";
import { MaterialFactory } from "../../procedural/MaterialFactory.js";
import type { ShipConfig } from "../../types/sceneTypes.js";

export interface ShipView {
  group: THREE.Group;
  radar: THREE.Object3D | null;
  navLampMeshes: THREE.Mesh[];
  deckY: number;
  moorPoints: { quay: THREE.Vector3; ship: THREE.Vector3 }[];
  info: Record<string, string | number>;
}

export class ShipGenerator {
  private waterlineY = 1.4;

  constructor(private geo: GeometryFactory, private mat: MaterialFactory, private cfg: ShipConfig) {}

  build(): ShipView {
    const g = new THREE.Group();
    const { length, beam, hullHeight } = this.cfg;
    g.add(this.hull(length, beam, hullHeight));
    g.add(this.deckAndBulwark(length, beam, hullHeight));
    const sup = this.superstructure(length, beam, hullHeight);
    g.add(sup.group);
    const deckY = hullHeight - 1;
    const extras = this.deckFittings(length, beam, deckY);
    g.add(extras);

    const radar = sup.radar;
    const lamps: THREE.Mesh[] = [];
    g.add(this.navLights(length, beam, deckY, lamps));

    return {
      group: g,
      radar,
      navLampMeshes: lamps,
      deckY,
      moorPoints: this.moorPoints(length, beam, deckY),
      info: {
        name: "PRT-ARGOS V",
        type: "Nav cargo container",
        length: length,
        beam: beam,
        draft: "9.2 m",
      },
    };
  }

  private hull(L: number, B: number, H: number): THREE.Mesh {
    // Station layout: parallel midbody with a tapered, pointed bow (+X)
    // and a rounded transom (-X).
    const stations: { x: number; beamK: number }[] = [];
    const nBody = 16;
    for (let i = 0; i <= nBody; i++) {
      const t = i / nBody;
      const x = -L / 2 + 0.18 * L * t; // parallel body occupies 82% of the length
      stations.push({ x, beamK: 1 });
    }
    // bow taper
    const nBow = 8;
    for (let i = 1; i <= nBow; i++) {
      const t = i / nBow;
      const k = 1 - t;
      stations.push({ x: -L / 2 + 0.18 * L + (0.82 * L) * (0.55 + 0.45 * (i / nBow)), beamK: k * k * 0.9 });
    }
    // stern round-down: pull the last body station slightly and close
    stations.unshift({ x: -L / 2 - 1.5, beamK: 0.55 });

    const P = 10; // points per section, from deck edge (port) around keel to deck edge (starboard)
    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    const hullCol = new THREE.Color(this.cfg.hullColor);
    const redCol = new THREE.Color(0x6b2b23);
    const deckCol = new THREE.Color(this.cfg.deckColor);

    for (let s = 0; s < stations.length; s++) {
      const { x, beamK } = stations[s]!;
      const halfBeam = (B / 2) * beamK;
      for (let p = 0; p < P; p++) {
        // Parametric rounded rectangle: deck edge -> bilge -> keel -> bilge -> deck edge.
        const u = p / (P - 1); // 0..1 across the section
        const angle = Math.PI * u; // 0 at port deck edge, PI at starboard deck edge
        const z = -Math.cos(angle) * halfBeam;
        const side = Math.sin(angle); // 1 at keel
        const y = H - side * H; // from deck level down to keel and back
        const vv = new THREE.Color(y < this.waterlineY ? redCol.getHex() : hullCol.getHex());
        if (y > H - 0.35) vv.lerp(deckCol, 0.25);
        positions.push(x, y, z);
        colors.push(vv.r, vv.g, vv.b);
      }
    }
    for (let s = 0; s < stations.length - 1; s++) {
      for (let p = 0; p < P - 1; p++) {
        const a = s * P + p;
        const b = a + P;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(
      geo,
      this.mat.paintVertex(0.5, 0.55),
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  private deckAndBulwark(L: number, B: number, H: number): THREE.Group {
    const g = new THREE.Group();
    // Main deck plate covering the parallel body + bow area.
    const deck = new THREE.Mesh(this.geo.box(0.98 * L, 0.3, B * 0.96), this.mat.paint(this.cfg.deckColor));
    deck.position.set(0.06 * L * 0, H - 0.15, 0);
    deck.receiveShadow = true;
    g.add(deck);
    // Bulwarks along both sides.
    for (const sz of [-1, 1]) {
      const bw = new THREE.Mesh(this.geo.box(0.98 * L, 1.1, 0.18), this.mat.paint(0x39424c));
      bw.position.set(0, H + 0.4, sz * (B / 2 - 0.2));
      g.add(bw);
    }
    return g;
  }

  private superstructure(L: number, B: number, H: number): {
    group: THREE.Group;
    radar: THREE.Object3D | null;
  } {
    const g = new THREE.Group();
    const sx = -L / 2 + 0.18 * L * 1 + 10; // accommodation block near the stern
    const white = this.mat.paint(0xd9d5c9, 0.2, 0.5);
    let radar: THREE.Object3D | null = null;

    let y = H;
    for (let floor = 0; floor < 5; floor++) {
      const w = 16 - floor * 1.2;
      const d = B * 0.7 - floor * 1.4;
      const block = new THREE.Mesh(this.geo.box(w, 3, d), white);
      block.position.set(sx, y + 1.5, 0);
      block.castShadow = true;
      g.add(block);
      // Window strip on each side.
      for (const sz of [-1, 1]) {
        const win = new THREE.Mesh(this.geo.box(w * 0.8, 1.2, 0.1), this.mat.glassNight());
        win.position.set(sx, y + 1.5, sz * (d / 2 + 0.02));
        g.add(win);
      }
      y += 3;
    }
    // Bridge wing.
    const bridge = new THREE.Mesh(this.geo.box(19, 2.4, B * 0.75), white);
    bridge.position.set(sx, y + 1.2, 0);
    g.add(bridge);
    // Funnel (raked stack).
    const funnel = new THREE.Mesh(this.geo.cyl(2.2, 2.6, 12, 10), this.mat.paint(0xc8c2b4));
    funnel.position.set(sx - 7, y + 6, 0);
    funnel.rotation.z = -0.12;
    funnel.castShadow = true;
    g.add(funnel);
    const capBand = new THREE.Mesh(this.geo.cyl(2.35, 2.35, 2.4, 10), this.mat.paint(0x241f1b));
    capBand.position.set(sx - 7.7, y + 11, 0);
    capBand.rotation.z = -0.12;
    g.add(capBand);
    // Mast + radar.
    const mast = new THREE.Mesh(this.geo.cyl(0.18, 0.28, 9, 8), this.mat.paint(0x8a8f96));
    mast.position.set(sx + 10, y + 4.5, 0);
    g.add(mast);
    const radarGeo = this.geo.cyl(1.6, 1.6, 0.35, 12);
    radar = new THREE.Mesh(radarGeo, this.mat.paint(0x4a5058));
    radar.position.set(sx + 10, y + 9.2, 0);
    g.add(radar);
    // Lifeboats along the accommodation sides.
    for (let i = 0; i < 3; i++) {
      for (const sz of [-1, 1]) {
        const boat = new THREE.Mesh(this.geo.cyl(0.9, 1.1, 5.5, 8), this.mat.paint(0xe2762a, 0.1, 0.7));
        boat.rotation.z = Math.PI / 2;
        boat.position.set(sx - 4 + i * 4.5, H + 7.5, sz * (B * 0.36 + 0.8));
        g.add(boat);
      }
    }
    return { group: g, radar };
  }

  private deckFittings(L: number, B: number, deckY: number): THREE.Group {
    const g = new THREE.Group();
    const steel = this.mat.paint(0x7d8288, 0.7, 0.45);
    // Hatch covers, winch and pipe run forward of the container area.
    for (let i = 0; i < 5; i++) {
      const hatch = new THREE.Mesh(this.geo.cyl(1.1, 1.2, 0.35, 10), steel);
      hatch.position.set(L / 2 - 14 - i * 4.5, deckY + 0.2, 0);
      g.add(hatch);
    }
    // Mooring bits along both bulwarks.
    for (let i = 0; i < 7; i++) {
      for (const sz of [-1, 1]) {
        const bit = new THREE.Mesh(this.geo.cyl(0.28, 0.34, 0.9, 8), this.mat.paint(0x2f3640));
        bit.position.set(-L / 2 + 6 + i * (0.86 * L) / 6, deckY + 0.9, sz * (B / 2 - 0.7));
        g.add(bit);
      }
    }
    // Forecastle mast.
    const fm = new THREE.Mesh(this.geo.cyl(0.15, 0.25, 7, 8), steel);
    fm.position.set(L / 2 - 10, deckY + 3.5, 0);
    g.add(fm);
    return g;
  }

  private navLights(L: number, _B: number, deckY: number, lamps: THREE.Mesh[]): THREE.Group {
    const g = new THREE.Group();
    const spots: [number, number, number, number][] = [
      [L / 2 - 9, deckY + 7, 0, 0x3f8f4f], // starboard green
      [-L / 2 + 4, deckY + 16, 0, 0xc03a2f], // stern red
      [0, deckY + 26, 0, 0xfff2c0], // masthead
    ];
    for (const [x, y, z, c] of spots) {
      const lamp = new THREE.Mesh(this.geo.sphere(0.28), this.mat.lamp(c));
      lamp.position.set(x, y, z);
      g.add(lamp);
      lamps.push(lamp);
    }
    return g;
  }

  private moorPoints(L: number, B: number, deckY: number): ShipView["moorPoints"] {
    // Four lines: two forward, two aft, from ship bits to quay-side bits.
    const pts: ShipView["moorPoints"] = [];
    for (const sx of [-L / 2 + 8, L / 2 - 8]) {
      pts.push({
        ship: new THREE.Vector3(sx, deckY + 1, -B / 2 + 0.7),
        quay: new THREE.Vector3(sx + 6, 3.2, 0.6), // quay side (world offset applied later)
      });
    }
    return pts;
  }
}

