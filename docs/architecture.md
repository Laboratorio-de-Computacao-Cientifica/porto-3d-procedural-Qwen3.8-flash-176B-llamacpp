# Architecture

## Layers

| Layer | Directory | Rule |
|---|---|---|
| Core (pure) | `src/core/` | No DOM, no THREE scene graph mutation; clock, seeded RNG, container model, route math. Fully unit-testable on Node. |
| Simulation | `src/simulation/` | State machines (crane FSM, vehicle progress, container transfers). Mutates entities but contains no rendering code. |
| Procedural modeling | `src/procedural/` | Pure functions `build*(): THREE.Group`. No state. |
| Entities | `src/entities/` | Compose builders, attach `userData.info` metadata for the inspector. |
| Environment | `src/environment/` | Sky, water, lighting, weather, fog. Shader code lives here. |
| UI | `src/ui/` | DOM panels only; never touch simulation internals directly. |
| App | `src/app/Application.ts` | Owns the rAF loop, wires layers, exposes debug API. |

## Data flow

```
main.ts (loop)
  └─ Application.tick(dt)
       ├─ Clock.advance → day/hour
       ├─ Weather.update → fog density, rain, wetness
       ├─ CraneController / VehicleController / ContainerManager
       └─ RenderManager.render()  (EffectComposer: RenderPass + BloomPass + OutputPass)
```

## Determinism

All randomness goes through `core/Rng` (mulberry32, seeded per entity id).
The capture script and E2E tests rely on `?debug=1` exposing
`window.__porto` (`setHour`, `setWeather`, `setView`, `advance`, `selectShip`,
`stats`).

## Camera switching

`RenderManager` keeps one perspective camera (orbit/free modes) and one
orthographic camera (aerial). The active camera is assigned to the
`RenderPass` every frame — switching modes never rebuilds the composer.
