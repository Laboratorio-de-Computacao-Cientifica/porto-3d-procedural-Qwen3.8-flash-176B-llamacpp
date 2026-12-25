# Porto Industrial 3D Procedural

> A **three-dimensional industrial port generated entirely by code** — no 3D
> model files, no textures downloaded, no external assets. Every ship, crane,
> container, warehouse, truck, wave and cloud is built procedurally with
> TypeScript + Three.js and runs in real time in the browser.

This repository is both a working application and a **documented experiment**:
it evaluates how far a large language model can go in producing a complete,
tested, maintainable 3D web application from a written specification.

---

## 1. Characterization of the experiment

This project constitutes a *Proof of Concept (PoC)* carried out on 25/12/2026
to assess the capacity of a large-scale language model (*Large Language Model
— LLM*) in the development of three-dimensional web applications through **procedural
modeling and procedural programming**.

The experiment used the model **Qwen3.8 flash-next-gsq 176B** (vision-capable,
extra-high effort configuration) with a **llama.cpp**-optimized inference setup
as the development-support agent, including the generation, structuring and
implementation of code for a 3D interactive environment executed directly
in the browser.

The application is a procedural simulation of an industrial port environment,
containing the geometric composition of three-dimensional elements such as
**container ships, quay cranes, operational structures and support vehicles**,
plus animation mechanisms, component movement, dynamic lighting and
interaction with the scene.

From a technical point of view, the study assesses the applicability of AI
models to interactive graphics applications — especially the capacity to
produce geometric structures by code, implement dynamic behaviors, and
integrate the many components of a web 3D application into one coherent
architecture.

### Acknowledgments

**SENAI CIMATEC** (Centro Supercomputing for Industrial Innovation) for
making the experiment possible and providing high-performance computing
infrastructure for the training and execution of the language model.

---

## 2. Running it

Requirements: **Node.js 20+** and an internet-capable GPU/browser (WebGL 2).

```bash
npm install      # install dependencies
./start.sh       # start the server in the background (http://localhost:4321)
```

Open **http://localhost:4321**. To stop the service:

```bash
./stop.sh
```

Other everyday commands:

| Command | What it does |
|---|---|
| `npm run dev` | dev server in the foreground (hot reload) |
| `npm run typecheck` | full TypeScript check (`tsc --noEmit`) |
| `npm test` | unit tests of the pure logic (Vitest) |
| `npx playwright test` | end-to-end tests on a real browser |
| `npm run build` | production bundle in `dist/` |
| `npm run screenshots` | regenerate the gallery images in `public/screenshots/` |

---

## 3. What you see — gallery of the port

All images below were **captured automatically** from the running app
(`npm run screenshots`, Playwright at 3× device pixel ratio — each image is
3840×2160). They are deterministic: same code → same pictures.

### 3.1 General view

![General view of the port — quay, crane, ship and yard](public/screenshots/01-visao-geral.png)

The whole layout in one frame: the sea with the moored container ship to the
left, the two quay cranes on their rails, the container yard, the road with
moving vehicles and the warehouses in the back.

### 3.2 The container ship

![The container ship moored at the quay](public/screenshots/02-navio.png)

Hull, bow, bridge tower, mast, lashing bridges and a randomized-but-stable
stack of containers on deck. Click it to see its inspector card (name, type,
dimensions).

### 3.3 The quay crane in operation

![Quay crane lifting a container](public/screenshots/03-guindaste.png)

The crane is a small finite-state machine: *idle → pick → lift → transport →
place → position*. This frame was captured mid-transport, trolley extended
over the ship.

### 3.4 The container yard (patio)

![Container yard with stacks and support equipment](public/screenshots/04-patio.png)

Stacks are placed with support-safety rules: no container ever floats over
an empty cell. Stencils and markings are drawn procedurally on canvas
textures.

### 3.5 Vehicles on the road

![Trucks and carts circulating on the internal road](public/screenshots/05-veiculos.png)

Vehicles follow a centripetal Catmull-Rom route with signed-gap spacing,
so they never overlap or teleport on the loops.

### 3.6 Night mode

![Port at night with floodlights and ship lights](public/screenshots/06-modo-noturno.png)

Press `T` repeatedly (or move the time slider) to reach hour 22:30: the
sun goes below the horizon, floodlight cones and beacons turn on, and the
water reflects the lights.

### 3.7 Interaction — selection and inspector

![Ship selected with the inspector card open](public/screenshots/07-interacao.png)

Click any object: the outline highlights it and the inspector shows a
metadata card (name, category, dimensions). Double-click focuses the camera.

### 3.8 Aerial view

![Orthographic aerial view of the whole facility](public/screenshots/08-vista-aerea.png)

Press `2` for the orthographic aerial camera — useful to see the logistics
flow: ship → crane → transfer pad → yard stacks → trucks on the road.

### 3.9 Golden hour

![Late afternoon light with long shadows](public/screenshots/09-por-do-sol.png)

The lighting model is physical: sun elevation from the clock, sky gradient,
shadow length, and exponentially-squared fog for atmospheric depth.

### 3.10 Didactic mode

![Labels identifying each system element](public/screenshots/10-modo-didatico.png)

Turn on *didactic mode* and every subsystem gets a floating label — crane,
ship, yard, road, warehouses, sea — for classroom-style explanation.

---

## 4. How it is built (architecture)

No asset files means every object is a function that returns a
`THREE.Group`. The codebase separates **pure logic** (testable on Node, no
DOM/WebGL) from **rendering** (Three.js) and **simulation** (state machines
that move things each frame):

```text
src/
  core/           # pure logic: clock, route math, containers, registry
  simulation/     # CraneController, VehicleController, ContainerManager
  procedural/     # the "modeling language": builders for hull, crane,
  entities/       # composition of builders into entities + userData.info
  environment/    # sky, water surface, lighting, weather, fog
  ui/             # control panel, object inspector, FPS monitor, help
  app/            # Application.ts — assembles everything, owns the loop
```

Key ideas, in plain language:

1. **Procedural modeling.** A ship is not a file: it is
   `buildHull() + buildBow() + buildBridge() + buildDeckStack()` — extruded
   profiles, Lathe geometries and boxes, with per-instance colors seeded
   deterministically. Change one constant and the whole fleet changes.
2. **Simulation as state machines.** Each crane runs an FSM with stages
   (`pick`, `lift`, `transport`, `place`) driven by the master clock. Trucks
   advance along a parametric route; spacing is enforced with a signed-gap
   clamp instead of collision detection.
3. **One clock, no blocking.** Everything is non-blocking `millis()`-style
   scheduling on a single `requestAnimationFrame` loop; pausing freezes
   simulation time while rendering continues.
4. **Determinism.** Randomness is seeded per entity, so screenshots, tests,
   and reloads reproduce the same port.

## 5. Controls

| Control | Effect |
|---|---|
| Drag | Orbit camera |
| Click / double-click | Select + inspect / focus camera |
| `Space` | Pause / resume simulation |
| `1`–`5` | Cameras: orbit, aerial, isometric, cinematic, follow |
| `R` / `F` | Reset view / focus selection |
| `+` / `−` | Simulation speed ×2 / ÷2 (0.25×–4×) |
| `T` | Advance time of day one hour |
| `W` | Cycle weather: clear → rain → fog |
| `H` | Toggle the shortcut help dialog |

The HTML control panel additionally exposes sliders for time of day,
simulation speed, quality profile (`low → ultra`), weather intensity and
didactic mode. Append `?debug=1` to the URL to enable the scripted API
(`window.__porto`) used by the screenshot and E2E harnesses.

## 6. Quality and performance

The quality profile scales shadow-map size, bloom, water detail and
pixel-ratio cap (`maxPixelRatio: 1.5` by default). On modest hardware the
default profile sustains 60 fps at 1280×720; the screenshots above used the
`ultra` profile with a raised pixel-ratio cap for capture fidelity. Actual
frame rates on your GPU were **not** benchmarked as part of this session.

## 7. Tests and evidence

| Layer | What proves | How to run |
|---|---|---|
| Unit (22) | Route math, container stacking safety, crane FSM, core timing | `npm test` |
| E2E (6) | App boots, HUD present, selection works, sim advances | `npx playwright test` |
| Visual (10) | The gallery in §3 is produced by `npm run screenshots` | deterministic capture script |

## 8. License

Apache License 2.0 — Copyright 2026 William (see [LICENSE](LICENSE)).
