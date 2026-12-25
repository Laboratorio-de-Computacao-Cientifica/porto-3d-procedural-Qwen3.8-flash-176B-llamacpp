// Industrial quay slab with edge fenders, crane rails, bollards and painted
// signaling (memorial 8).

import * as THREE from "three";

import { GeometryFactory } from "../../procedural/GeometryFactory.js";
import { MaterialFactory } from "../../procedural/MaterialFactory.js";
import { TextureFactory } from "../../procedural/TextureFactory.js";
import { SeededRandom } from "../../core/SeededRandom.js";

export class QuayGenerator {
  constructor(
    private geo: GeometryFactory,
    private mat: MaterialFactory,
    private tex: TextureFactory,
    private rng: SeededRandom,
  ) {}

  build(length: number, depth: number): THREE.Group {
    const g = new THREE.Group();
    g.userData.info = { name: "Quay industrial PIER-01", type: "Quay", area: `${length} × ${depth} m` };

    // Concrete slab, top surface at y=2.
    const slab = new THREE.Mesh(this.geo.box(length, 2, depth), this.mat.paint(0x8d8b86, 0.05, 0.92));
    slab.position.set(0, 1, depth / 2);
    slab.receiveShadow = true;
    g.add(slab);
    // Texture overlay plane just above the slab for concrete pattern.
    const overlay = new THREE.Mesh(
      this.geo.box(length - 0.5, 0.06, depth - 0.5),
      new THREE.MeshStandardMaterial({ map: this.tex.concrete(), roughness: 0.95 }),
    );
    overlay.position.set(0, 2.03, depth / 2);
    overlay.receiveShadow = true;
    g.add(overlay);

    // Water-edge fenders + hazard band.
    const fender = new THREE.Mesh(
      this.geo.box(length, 1.4, 0.5),
      new THREE.MeshStandardMaterial({ map: this.tex.hazardStripes(), roughness: 0.8 }),
    );
    fender.position.set(0, 1.4, 0.25);
    g.add(fender);
    // Rubber tire fenders hanging on the edge.
    for (let x = -length / 2 + 8; x < length / 2 - 8; x += 16) {
      const tire = new THREE.Mesh(this.geo.cyl(1.1, 1.1, 0.35, 12), this.mat.rubber());
      tire.rotation.x = Math.PI / 2;
      tire.position.set(x, 2.4, -0.1);
      g.add(tire);
    }
    // Mooring bollards along the edge.
    for (let x = -length / 2 + 10; x < length / 2 - 10; x += 12) {
      const bit = new THREE.Mesh(this.geo.cyl(0.35, 0.42, 1.1, 10), this.mat.paint(0x27313a, 0.6, 0.5));
      bit.position.set(x, 2.6, 2.4);
      bit.castShadow = true;
      g.add(bit);
    }

    // Crane rails (the STS crane runs along X).
    for (const rz of [6, 26]) {
      for (const off of [-0.5, 0.5]) {
        const rail = new THREE.Mesh(
          this.geo.box(length - 6, 0.18, 0.3),
          this.mat.paint(0x9aa0a8, 0.85, 0.3),
        );
        rail.position.set(0, 2.1, rz + off);
        g.add(rail);
      }
    }

    // Painted markings: zebra pedestrian crossing, berth number pads.
    const zebra = new THREE.Group();
    for (let s = 0; s < 8; s++) {
      const stripe = new THREE.Mesh(this.geo.box(0.7, 0.02, 4.5), this.mat.paint(0xdedacd, 0.05, 0.8));
      stripe.position.set(-92 + s * 1.4, 2.08, 30);
      zebra.add(stripe);
    }
    g.add(zebra);

    // Berth numbering plate (canvas texture).
    const berthPlate = document.createElement("canvas");
    berthPlate.width = 256;
    berthPlate.height = 128;
    const bctx = berthPlate.getContext("2d")!;
    bctx.fillStyle = "#1d2833";
    bctx.fillRect(0, 0, 256, 128);
    bctx.fillStyle = "#f2e8c8";
    bctx.font = "bold 72px Arial";
    bctx.fillText("BERTH 07", 24, 84);
    const plateTex = new THREE.CanvasTexture(berthPlate);
    plateTex.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(
      this.geo.box(12, 3, 0.3),
      new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.6 }),
    );
    plate.position.set(60, 4.2, 0.4);
    g.add(plate);

    // Inspection boxes and drains, seeded scatter.
    for (let i = 0; i < 10; i++) {
      const box = new THREE.Mesh(this.geo.box(0.9, 0.5, 0.5), this.mat.paint(0x4a5058, 0.5, 0.6));
      box.position.set(this.rng.range(-length / 2 + 6, length / 2 - 6), 2.25, this.rng.range(3, depth - 4));
      g.add(box);
    }
    return g;
  }
}
