// Shared PBR materials (memorial 20.1). Every material is created once and
// reused across all generators to keep draw calls and GPU memory low.

import * as THREE from "three";

export class MaterialFactory {
  private cache = new Map<string, THREE.Material>();

  // Painted steel keyed by color.
  paint(color: number, metalness = 0.55, roughness = 0.42): THREE.MeshStandardMaterial {
    const key = `painted:${color}:${metalness}:${roughness}`;
    return this.get(key, () =>
      new THREE.MeshStandardMaterial({ color, metalness, roughness }),
    ) as THREE.MeshStandardMaterial;
  }

  get(key: string, make: () => THREE.Material): THREE.Material {
    let m = this.cache.get(key);
    if (!m) {
      m = make();
      this.cache.set(key, m);
    }
    return m;
  }

  rubber(): THREE.MeshStandardMaterial {
    return this.get("rubber", () =>
      new THREE.MeshStandardMaterial({ color: 0x232326, metalness: 0.1, roughness: 0.92 }),
    ) as THREE.MeshStandardMaterial;
  }

  // Vertex-colored hull material (antifouling band painted via vertex colors).
  paintVertex(metalness = 0.5, roughness = 0.55): THREE.MeshStandardMaterial {
    return this.get(`paintVertex:${metalness}:${roughness}`, () =>
      new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, metalness, roughness }),
    ) as THREE.MeshStandardMaterial;
  }

  glassNight(): THREE.MeshStandardMaterial {
    const m = this.glass(true) as THREE.MeshStandardMaterial;
    this.nightGlassList.push(m);
    return m;
  }

  glass(night = false): THREE.MeshStandardMaterial {
    return this.get(`glass:${night}`, () => {
      const m = new THREE.MeshStandardMaterial({
        color: 0x1c2733,
        metalness: 0.2,
        roughness: 0.15,
      });
      if (night) {
        m.emissive = new THREE.Color(0xffe9b0);
        m.emissiveIntensity = 0.85;
      }
      return m;
    }) as THREE.MeshStandardMaterial;
  }

  lamp(color: number): THREE.MeshStandardMaterial {
    // Emissive lamp material: intensity is animated by the day/night rig.
    const m = this.get(`lamp:${color}`, () => {
      const lm = new THREE.MeshStandardMaterial({
        color: 0x111111,
        emissive: new THREE.Color(color),
        emissiveIntensity: 0.0,
      });
      this.lampList.push(lm);
      return lm;
    }) as THREE.MeshStandardMaterial;
    return m;
  }

  // Materials whose emissiveIntensity follows night factor (0 = day).
  readonly lampList: THREE.MeshStandardMaterial[] = [];
  readonly nightGlassList: THREE.MeshStandardMaterial[] = [];
}
