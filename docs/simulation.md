# Simulation

## Master clock

`Clock` (src/core) accumulates non-blocked dt from rAF; `speed` scales it
(0.25×–4×). `Space` pauses simulation while rendering continues.

## Crane pipeline

FSM stages: `idle → position → pick → lift → transport → place → position…`
Each stage has a target and a speed; guards prevent skipping (e.g. trolley
cannot lift without a spreader-locked container). Containers move ship →
transfer pad → yard block; `ContainerManager` keeps occupancy so stacks are
always supported.

## Vehicles

Vehicles carry a scalar `distance` along a route; `RouteManager` converts it
to pose (centripetal Catmull-Rom; alpha=0.5). Spacing uses a signed-gap
clamp: if the gap ahead < 12 m the follower is held back on the loop.

## Time of day & weather

`LightingSystem` derives sun elevation/azimuth from the hour; night turns
floodlights and beacons on. `WeatherSystem` interpolates clear/rain/fog and
feeds fog density (`0.0008 + cloud*0.0012 + wet*0.001`) to both the scene
fog and the water shader uniform.
