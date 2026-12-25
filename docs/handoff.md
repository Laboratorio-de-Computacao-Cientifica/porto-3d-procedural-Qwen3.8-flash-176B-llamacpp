# Handoff

## Resumo / estado atual

Full implementation of the memorial spec: procedural port, simulation, UI,
tests (22 unit + 6 e2e), deterministic screenshot harness, scripts
`start.sh`/`stop.sh`, README gallery. All checks green as of this session
(typecheck, build, unit, e2e, screenshots). No commits yet — repo is
untracked; commit when asked.

## Concluded

Ships, cranes (FSM), yard, vehicles/routes, day-night, weather, water
shader, bloom pipeline, inspector/selection, didactic mode, docs, LICENSE.

## Pending / next

- Optional: bench real fps on GPU hardware (needs `?debug=1` + perf probe).
- Optional: re-shoot 01-visao-geral from a lower angle if the panorama
  haze looks too strong in your taste.

## Decisions architecturale

- Pure logic separated from THREE for Node testability.
- Centripetal Catmull-Rom (uniform overshoots 90° corners).
- Water as shader quad; fog reduced globally (0.0011) for readable
  long-range shots.

## Commands

`npm run dev` / `./start.sh` / `./stop.sh` · `npm test` · `npx playwright
test` · `npm run typecheck` · `npm run build` · `npm run screenshots`.

## Known limitations

- AP-style single-page app: no server state, no persistence.
- `maxPixelRatio` 1.5 on displays; capture overrides to 4 for 3× shots.
