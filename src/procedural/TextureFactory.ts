// Canvas-generated textures only — the project never fetches external assets.

import * as THREE from "three";
import { SeededRandom } from "../core/SeededRandom.js";

const cache = new Map<string, THREE.Texture>();

function makeCanvas(size: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  return { canvas, ctx };
}

function finish(key: string, canvas: HTMLCanvasElement, repeat: number): THREE.Texture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  cache.set(key, tex);
  return tex;
}

export class TextureFactory {
  constructor(private rng: SeededRandom) {}

  concrete(): THREE.Texture {
    const key = "concrete";
    if (cache.has(key)) return cache.get(key)!;
    const S = 1024;
    const { canvas, ctx } = makeCanvas(S);
    ctx.fillStyle = "#8d8b86";
    ctx.fillRect(0, 0, S, S);
    // tonal noise — 1 px grain at 1024 keeps the surface smooth when magnified
    for (let i = 0; i < 60000; i++) {
      const x = this.rng.range(0, S);
      const y = this.rng.range(0, S);
      const v = 128 + Math.floor(this.rng.range(-16, 16));
      ctx.fillStyle = `rgba(${v},${v - 3},${v - 8},0.22)`;
      ctx.fillRect(x, y, 1, 1);
    }
    // expansion joints
    ctx.strokeStyle = "rgba(60,58,54,0.55)";
    ctx.lineWidth = 3;
    for (let g = 0; g < 4; g++) {
      const p = g * (S / 4) + S / 8;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, S);
      ctx.moveTo(0, p);
      ctx.lineTo(S, p);
      ctx.stroke();
    }
    // tire grime bands
    for (let s = 0; s < 6; s++) {
      const y = this.rng.range(0, S);
      ctx.fillStyle = "rgba(50,48,45,0.10)";
      ctx.fillRect(0, y, S, this.rng.range(16, 52));
    }
    return finish(key, canvas, 8);
  }

  asphalt(): THREE.Texture {
    const key = "asphalt";
    if (cache.has(key)) return cache.get(key)!;
    const S = 512;
    const { canvas, ctx } = makeCanvas(S);
    ctx.fillStyle = "#3b3d40";
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 40000; i++) {
      const v = 58 + Math.floor(this.rng.range(-11, 11));
      ctx.fillStyle = `rgba(${v},${v},${v + 2},0.3)`;
      ctx.fillRect(this.rng.range(0, S), this.rng.range(0, S), 1, 1);
    }
    return finish(key, canvas, 14);
  }

  hazardStripes(): THREE.Texture {
    const key = "hazard";
    if (cache.has(key)) return cache.get(key)!;
    const { canvas, ctx } = makeCanvas(64);
    ctx.fillStyle = "#e0c218";
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = "#26262a";
    for (let s = -64; s < 64; s += 24) {
      ctx.beginPath();
      ctx.moveTo(s, 0);
      ctx.lineTo(s + 12, 0);
      ctx.lineTo(s + 12 + 64, 64);
      ctx.lineTo(s + 64, 64);
      ctx.fill();
    }
    return finish(key, canvas, 1);
  }

  containerPlate(): THREE.Texture {
    // Fictitious markings + wear baked on the door side of containers.
    const key = "containerPlate";
    if (cache.has(key)) return cache.get(key)!;
    const S = 512;
    const { canvas, ctx } = makeCanvas(S);
    ctx.clearRect(0, 0, S, S);
    ctx.fillStyle = "rgba(235,235,230,0.9)";
    ctx.font = "bold 60px 'Arial'";
    ctx.fillText("PRTU", 36, 92);
    ctx.fillText(`00${this.rng.int(10, 99)}-2`, 36, 168);
    ctx.font = "36px 'Arial'";
    ctx.fillText("MAX LOAD 30T", 36, 464);
    // rust streaks
    for (let r = 0; r < 40; r++) {
      const x = this.rng.range(0, S);
      ctx.fillStyle = "rgba(120,60,40,0.18)";
      ctx.fillRect(x, this.rng.range(0, S), this.rng.range(2, 8), this.rng.range(16, 80));
    }
    return finish(key, canvas, 1);
  }
}
