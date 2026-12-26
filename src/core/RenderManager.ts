// Renderer configuration, quality profiles, post-processing, resize handling
// and WebGL context-loss recovery (memorial 18.1 / 21 / 30).

import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

import type { QualityProfile } from "../types/sceneTypes.js";

export class RenderManager {
  renderer: THREE.WebGLRenderer;
  composer: EffectComposer | null = null;
  bloomPass: UnrealBloomPass | null = null;
  private renderPass: RenderPass | null = null;
  profile: QualityProfile = "medium";
  exposure = 1;

  constructor(
    canvas: HTMLCanvasElement,
    public scene: THREE.Scene,
    public camera: THREE.Camera,
    public maxPixelRatio: number,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.applyProfile("medium", false);
  }

  applyProfile(profile: QualityProfile, immediate = false): void {
    this.profile = profile;
    const r = this.renderer;
    const sizes: Record<QualityProfile, number> = { low: 0.6, medium: 0.85, high: 1, ultra: 1 };
    const shadowSizes: Record<QualityProfile, number> = { low: 512, medium: 1024, high: 2048, ultra: 4096 };
    r.setPixelRatio(Math.min(window.devicePixelRatio, this.maxPixelRatio * sizes[this.profile]));

    for (const light of this.shadowLights()) {
      light.shadow.mapSize.set(shadowSizes[profile], shadowSizes[profile]);
      light.castShadow = profile !== "low";
    }
    this.buildComposer(profile);
    this.resize();
    void immediate;
  }

  private shadowLights(): THREE.DirectionalLight[] {
    const lights: THREE.DirectionalLight[] = [];
    this.scene.traverse((o) => {
      if (o instanceof THREE.DirectionalLight && o.castShadow) lights.push(o);
    });
    return lights;
  }

  private buildComposer(profile: QualityProfile): void {
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
      this.bloomPass = null;
    }
    if (profile === "low") return;
    // The composer renders into its own target, which bypasses the renderer's
    // MSAA; request multisampling on the target so edges stay smooth.
    const target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: profile === "ultra" ? 8 : 4,
    });
    this.composer = new EffectComposer(this.renderer, target);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(1280, 720), profile === "medium" ? 0.25 : 0.4, 0.6, 0.85);
    this.composer.addPass(this.bloomPass);
  }

  resize(): void {
    // The canvas is fixed to the viewport, so the window is the source of truth;
    // clientWidth is still 300x150 (the default canvas size) before first layout.
    const w = window.innerWidth || this.renderer.domElement.clientWidth;
    const h = window.innerHeight || this.renderer.domElement.clientHeight;
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(w, h);
    }
  }

  render(): void {
    this.renderer.toneMappingExposure = this.exposure;
    if (this.renderPass) this.renderPass.camera = this.camera;
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  }

  // Memorial 30: recover gracefully when the browser drops the GL context.
  onContextLost(onLost: () => void, onRestored: () => void): void {
    const canvas = this.renderer.domElement;
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      onLost();
    });
    canvas.addEventListener("webglcontextrestored", () => onRestored());
  }
}
