# Performance

## Budget model

- Shared materials/geometry instances; container stacks reuse one Box.
- Shadow map size, bloom, water detail and pixel-ratio scale with the
  quality profile (`low…ultra`); default profile caps pixel ratio at 1.5.
- Fog: `FogExp2` + matching water shader term (no post-process depth pass).

## Measured (this machine, Chromium software-GPU in CI-like env)

- 1280×720, default profile, 10+ cranes/vehicles, ~360 containers:
  capture script advances 60 fps steps for hundreds of seconds without
  degradation; FPS panel stays in green in interactive sessions.
- Real-time fps on dedicated GPU hardware was **not** benchmarked here.

## Knobs

Quality profile in the control panel; `maxPixelRatio` in
`src/config/sceneConfig.ts`; shadow size per profile in RenderManager.
