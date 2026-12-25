# Procedural modeling

## Principles

1. Every object is `build*(config): THREE.Group` — stateless, seeded.
2. Materials come from a shared factory (`src/procedural/materials.ts`):
   painted steel, galvanised steel, rusty metal, concrete, rubber, glass,
   asphalt, water, emissives. Instances share materials; only colors/seeds vary.
3. Surface detail (road markings, yard stencils, hazard stripes) is drawn on
   canvas textures — no image files.

## Notable techniques

- **Hull**: extruded profile + bow wedge; deck stack filled via
  `ContainerManager.populate` with support-safety (no floating boxes).
- **Crane**: legs + boom + trolley + spreader groups; the trolley/spreader
  subgroups are animated by the FSM, so the model is a kinematic tree, not
  a static mesh.
- **Road**: a centripetal Catmull-Rom route (`core/RouteManager`) sampled for
  geometry *and* driven by vehicles — geometry and motion share one source.
- **Water**: full-screen quad fragment shader (gerst waves + specular +
  fog match) instead of tessellated geometry.
