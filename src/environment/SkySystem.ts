// Gradient sky dome with sun disc, procedural clouds drifting with the
// wind, and weather-dependent overcast (memorial 12.1-12.3 / 13.5).

import * as THREE from "three";

export class SkySystem {
  mesh: THREE.Mesh;
  uniforms: Record<string, { value: unknown }>;

  constructor(radius = 900) {
    const geo = new THREE.SphereGeometry(radius, 24, 16);
    this.uniforms = {
      topColor: { value: new THREE.Color(0x3f7fc0) },
      horizonColor: { value: new THREE.Color(0xbfd4e8) },
      sunDir: { value: new THREE.Vector3(0.4, 0.5, 0.2).normalize() },
      sunColor: { value: new THREE.Color(0xfff2c0) },
      cloudCover: { value: 0.15 },
      night: { value: 0 },
      time: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: this.uniforms,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vDir;
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        uniform vec3 sunDir;
        uniform vec3 sunColor;
        uniform float cloudCover;
        uniform float night;
        uniform float time;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.31, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p);
          float a = hash(i), b = hash(i + vec2(1,0)), c = hash(i + vec2(0,1)), d = hash(i + vec2(1,1));
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
        }

        void main() {
          float up = clamp(vDir.y, 0.0, 1.0);
          vec3 col = mix(horizonColor, topColor, pow(up, 0.65));

          // Sun disc + glow.
          float sd = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
          col += sunColor * pow(sd, 350.0) * 1.5;
          col += sunColor * pow(sd, 12.0) * 0.25 * (1.0 - night);

          // Cloud band projected on the upper dome.
          vec2 cuv = vDir.xz / max(vDir.y, 0.08) * 0.35 + vec2(time * 0.01, 0.0);
          float n = noise(cuv * 2.0) * 0.6 + noise(cuv * 5.0) * 0.4;
          float band = smoothstep(0.05, 0.35, vDir.y);
          float clouds = smoothstep(0.55 - cloudCover * 0.35, 0.85 - cloudCover * 0.2, n) * band;
          vec3 cloudCol = mix(vec3(0.85, 0.86, 0.88), vec3(0.25, 0.27, 0.3), night);
          col = mix(col, cloudCol, clouds * (0.35 + cloudCover * 0.65));

          col *= mix(1.0, 0.25, night);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1;
  }

  update(top: THREE.Color, horizon: THREE.Color, sunDir: THREE.Vector3, cloudCover: number, night: number, time: number): void {
    (this.uniforms.topColor!.value as THREE.Color).copy(top);
    (this.uniforms.horizonColor!.value as THREE.Color).copy(horizon);
    (this.uniforms.sunDir!.value as THREE.Vector3).copy(sunDir).normalize();
    this.uniforms.cloudCover!.value = cloudCover;
    this.uniforms.night!.value = night;
    this.uniforms.time!.value = time;
  }
}
