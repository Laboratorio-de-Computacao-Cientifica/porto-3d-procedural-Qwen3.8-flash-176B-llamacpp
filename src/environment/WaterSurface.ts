// Procedural sea surface: layered sine waves on the vertex, animated normals
// with Fresnel, sun specular, foam bands near the quay and hull (memorial 9.1).

import * as THREE from "three";

export class WaterSurface {
  uniforms: Record<string, { value: unknown }>;
  mesh: THREE.Mesh;

  constructor(width: number, depth: number, segments = 120) {
    this.uniforms = {
      time: { value: 0 },
      sunDir: { value: new THREE.Vector3(0.4, 0.6, -0.5) },
      sunColor: { value: new THREE.Color(0xffe2b0) },
      waterColor: { value: new THREE.Color(0x2b4a5e) },
      skyTint: { value: new THREE.Color(0x7fa8c8) },
      night: { value: 0 },
      waveAmp: { value: 1 },
      chop: { value: 0 },
      fogColor: { value: new THREE.Color(0x9db2c0) },
      fogDensity: { value: 0.0011 },
    };

    const geo = new THREE.PlaneGeometry(width, depth, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      fog: false, // fog handled manually with fogColor/fogDensity uniforms
      vertexShader: /* glsl */ `
        uniform float time;
        uniform float waveAmp;
        uniform float chop;
        varying vec3 vWorldPos;
        varying float vWave;

        float waveH(vec2 p) {
          float w = sin(p.x * 0.12 + time * 1.1) * 0.20
                  + sin(p.y * 0.17 + time * 0.8) * 0.16
                  + sin((p.x + p.y) * 0.045 + time * 0.35) * 0.34;
          w += sin(p.x * 1.7 + time * 3.0) * sin(p.y * 2.1 + time * 2.6) * chop * 0.25;
          return w;
        }

        void main() {
          vec3 p = position;
          float h = waveH(p.xz);
          p.y += h * waveAmp;
          vWave = h;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 sunDir;
        uniform vec3 sunColor;
        uniform vec3 waterColor;
        uniform vec3 skyTint;
        uniform float night;
        uniform float time;
        uniform float waveAmp;
        uniform float chop;
        uniform vec3 fogColor;
        uniform float fogDensity;
        varying vec3 vWorldPos;
        varying float vWave;

        // Same height field as the vertex waveH(), sampled for normals.
        float waveHd(vec2 p) {
          return sin(p.x * 0.12 + time * 1.1) * 0.20
               + sin(p.y * 0.17 + time * 0.8) * 0.16
               + sin((p.x + p.y) * 0.045 + time * 0.35) * 0.34;
        }

        void main() {
          // Approximate normal from the wave height field.
          float e = 0.6;
          float hx = waveHd(vWorldPos.xz + vec2(e, 0.0));
          float hz = waveHd(vWorldPos.xz + vec2(0.0, e));
          vec3 n = normalize(vec3((vWave - hx) * 2.0, e * 0.9, (vWave - hz) * 2.0));

          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float fres = pow(1.0 - dot(n, viewDir), 3.0);
          vec3 base = mix(waterColor * (0.55 + 0.45 * vWave * 0.3), skyTint, clamp(fres, 0.0, 0.6));

          vec3 h = normalize(normalize(sunDir) + viewDir);
          float spec = pow(max(dot(n, h), 0.0), 120.0);
          base += sunColor * spec * (1.0 - night * 0.8);

          // Foam bands: quay edge (z ~ 0..1 for |x| < 118) and ship hull.
          float quayFoam = smoothstep(2.2, 0.2, abs(vWorldPos.z - 0.4))
                         * (1.0 - smoothstep(112.0, 122.0, abs(vWorldPos.x)));
          float hullFoam = (1.0 - smoothstep(13.0, 16.5, abs(vWorldPos.z + 17.0)))
                         * (1.0 - smoothstep(76.0, 88.0, abs(vWorldPos.x)));
          float foam = clamp(quayFoam + hullFoam, 0.0, 1.0);
          foam *= 0.55 + 0.45 * sin(vWorldPos.x * 2.2 + time * 2.0);
          base = mix(base, vec3(0.85, 0.87, 0.86), clamp(foam, 0.0, 0.7) * 0.5);

          base *= mix(1.0, 0.22, night);

          float depth = length(cameraPosition - vWorldPos);
          float fogF = 1.0 - exp(-fogDensity * depth);
          base = mix(base, fogColor, fogF);
          gl_FragColor = vec4(base, 1.0);
        }
      `,
    });

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.receiveShadow = false;
  }

  update(time: number, fogColor: THREE.Color, fogDensity: number): void {
    this.uniforms.time!.value = time;
    (this.uniforms.fogColor!.value as THREE.Color).copy(fogColor);
    this.uniforms.fogDensity!.value = fogDensity;
  }
}

