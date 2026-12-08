# Art Direction Brief — Grand Station (`StationBiomeMap`)

## Game frame

- **Player fantasy:** Step into a bustling, sunlit Victorian European railway terminus (inspired by London Paddington & King's Cross) where every sign, machine, cart, and commuter invites practical travel-English discovery.
- **Core verbs:** Walk, inspect, buy/scan tickets, check timetables & rail maps, store luggage, grab refreshments, help a fellow traveler, board the 09:00 train.
- **Engine and renderer:** React 19 + Three.js `0.176` + `@react-three/fiber` `9.1` (`WebGLRenderer`, selective bloom, contact/directional shadows).
- **Target platforms:** Modern desktop (`1366×768+`) and mobile portrait (`375×812+`) browsers.
- **Camera/view/facing:** Elevated 3/4 diorama perspective (`cameraOffset: [0, 11.0, 9.0]`, `fov: 27°` desktop / up to `42°` portrait pullback `0.9`), looking north (`-z`). Props present readable `+z` / 3/4 faces toward the camera.
- **Native viewport and common display scale:** `1366×768` desktop (`DPR <= 1.5`), `375×812` mobile portrait; tap targets must span at least `44×30 CSS px` inside HUD safe margins.
- **Typical asset size on screen:** `48–180 CSS px` tall at native gameplay camera distance.

## Visual system

- **Shape language:** Chunky "Toy Town Diorama" bevelled primitives (`RoundedBoxGeometry`, lathe turnings, torus rings, capsules) with generous radii (`0.015–0.06 m`) and clear architectural moldings.
- **Silhouette priorities:** Unmistakable top/front silhouettes at 12 m camera distance — arched brick concourse bays, scalloped café cart awning, T-post signs, cylindrical espresso urn, round brass clock, signal mast arm, locomotive chimney & dome.
- **Value structure:** Three clear value bands:
  1. Light warm marble & cream stone trim (`#e6dccb`, `#f3e8d0`, `#f8fafc`) for floor and architectural framing.
  2. Mid-value terracotta brick, forest green, warm wood, and leather (`#b45f3c`, `#1f5c4a`, `#3f6f64`, `#b47b4e`) for structures and furniture.
  3. Deep slate iron & navy (`#27313f`, `#1f2937`, `#1e3a8a`) for structural ironwork, frames, and signage backgrounds, punctuated by high-value brass (`#d4a017`) and emissive warm lamps (`#ffe3a1`).
- **Palette roles and exact swatches:**
  - *Concourse brick & copper roof:* `#b45f3c` (brick), `#3f6f64` / `#1f5c4a` (Victorian station green), `#f3e8d0` / `#d9d0bf` (cream/stone).
  - *Ironwork & rails:* `#27313f` (cast iron), `#1f2937` (ink), `#8b97a8` (steel rail).
  - *Interactive accents:* `#d4a017` (brass hardware), `#1e3a8a` (navy signage/lockers/carriage), `#b91c1c` (crimson accents), `#facc15` (safety line & timetable headers), `#22c55e` / `#ef4444` (signal & gate status).
- **Materials and surface cues:** Shared vertex-painted `toyMaterial('matte')` (`roughness: 0.82`, subtle `clayBump` `0.006`), `toyMaterial('gloss')` for glass/screens, and `toyMaterial('glow')` for warm bulbs, signal lamps, and lit displays.
- **Edge/line treatment:** No ink outlines; form separation comes from 3D bevels, vertical vertex-color ambient occlusion (`shade: 0.16–0.35`), and ground `BlobShadow`s.
- **Lighting direction and contrast:** Warm daylight key from above-south-east with soft directional shadows and baked underside darkening (`paint(..., { shade })`).
- **Detail density and focal hierarchy:** High detail on interactive stations (counters, buttons, goods, canvas typography); rhythmic, low-frequency architectural repetition on background walls, tracks, and arches.
- **Motion character:** Restrained, tactile, damped mechanical motion (`THREE.MathUtils.damp` with clamped `dt <= 0.05` via `useMapFrame`): gliding train, rising steam puffs, swinging turnstile paddles, opening locker door, spinning postcard rack, bobbing pigeons, and railway signal transition.
- **Explicit exclusions:** No external `.glb`/raster downloads, no unmerged multi-draw-call prop trees, no tall foreground canopy at `z > -3.5` that occludes camera raycasts, no fake baked text where `CanvasTexture` (`stationSigns.tsx`) provides crisp code-native typography.

## Technical contract

- **Asset dimensions/aspect:** World units in meters (`1 unit = 1 m`); humanoid height `~1.35 m`, counters `0.78–0.90 m`, kiosks/machines `1.45–1.65 m`.
- **Alpha/background:** Opaque merged vertex-color meshes; `BlobShadow` uses shared `32×32` procedural alpha `DataTexture`.
- **Anchor/pivot/baseline:** Prop origins rest at `[0, 0, 0]` on the platform floor (`y = 0`), centred in `X/Z` inside their `TapSpot.hit` bounding box; hinged sub-parts (turnstile paddle, locker door, postcard carousel, signal arm) pivot around their local hinge axis.
- **Color space:** `THREE.SRGBColorSpace` on all procedural `CanvasTexture` signs with `anisotropy = 4`.
- **Texture/poly/material budgets:** Reuse global `toyMaterial` instances (`matte`, `gloss`, `glow`); cache every merged `BufferGeometry` and `CanvasTexture` via `once(...)`; use `InstancedMesh` for repeated sleepers, columns, arches, lamps, tactile tiles, and perimeter posts.
- **Naming and folders:** Geometry builders in `src/scene/maps/stationProps.tsx`, layout/hitboxes/obstacles in `src/scene/stationLayout.ts`, canvas signs in `src/scene/maps/stationSigns.tsx`, domain logic in `src/domain/stationVisit.ts`, speech in `src/content/speech/station.ts`, Kokoro audio in `public/audio/lesson1/station_*.mp3`.

## Visual target

- **Approved seed/reference paths:** `src/scene/StationTownGate.tsx` (Grand Station town gatehouse), `src/scene/toyKit.tsx`, `src/scene/toyProps.ts`, `src/scene/toyBuildings.tsx`.
- **Required do/don't examples:**
  - *Do:* Keep every interactive prop inside its `TapSpot.hit` box (enforced by `fitsHitBox` in `stationLayout.test.ts`) and keep `raycast={noRaycast}` on visual meshes so `Target` owns pointer hits.
  - *Don't:* Place tall scenery between camera `[cx, 11, cz + 9]` and any target center, or block the `0.6 m` east-west promenade clearance between spawn and the Airport Express portal.
- **Approval owner/date:** Baeuda Engineering · 2026-12-08.
