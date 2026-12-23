# Architecture

## TL;DR

A **modular monolith**: one Next.js app, split into **feature modules** that
each own one area of the product. Each module uses the same set of internal
folders (segments), only exposes a public API (`index.ts`), and may depend only
on layers below it. ESLint enforces these boundaries.

```
src/
├─ app/                 Routing layer (Next.js App Router). Thin: each page just renders a module.
│  ├─ page.tsx          /            → room module
│  ├─ portfolio/        /portfolio   → portfolio module
│  ├─ credits/          /credits     → credits module
│  └─ lab/[asset]/      /lab/<id>    → lab module (dev only)
│
├─ modules/             Feature modules: the actual product.
│  ├─ room/             The explorable 3D room (scene, camera, layout, HUD)
│  ├─ assets/           Catalogue of 3D objects (chess set, table, …)
│  ├─ player/           First-person movement: walk, run, jump, interact
│  ├─ avatar/           Your character: customised anime VRM (code-built fallback) + animation
│  ├─ portfolio/        The 2D portfolio website shown "inside" the computer
│  ├─ credits/          The page crediting everyone whose models are in the room
│  └─ lab/              Dev playground to build/inspect one asset at a time
│
└─ shared/              Shared kernel: no feature knowledge at all.
   ├─ three/            3D toolkit (SceneCanvas, textures, palette, hooks)
   ├─ ui/               Generic 2D UI (Button)
   ├─ config/           Site-wide settings (name, role, description)
   └─ lib/              Plain TS utilities (seeded random)
```

## Why this structure

| Option | Verdict for this project |
| --- | --- |
| **Layered** (`components/`, `hooks/`, `utils/` at the top) | Fine for tiny apps. Scatters each feature across the tree; the 3D room would be spread over five folders. |
| **Classic Clean Architecture** (domain / use-cases / infrastructure / presentation) | Built for business logic behind a backend. A portfolio has very little domain logic. Four layers per feature would mostly be empty ceremony. |
| **Feature-Sliced Design** (app / pages / widgets / features / entities / shared) | Good ideas, but its `app`/`pages` layer names clash with Next.js folders, and seven layers is heavy for one developer. |
| **Feature modules + shared kernel (chosen)** | Takes the best of the above: features are grouped (like FSD), modules talk only through public APIs (like a modular monolith), dependencies point one way (Clean Architecture's dependency rule), and content is separated from UI. |

## Dependency rule

```
app  ──►  modules  ──►  shared
            │
   room ────┼──► assets
   lab  ────┘
   room ───────► player   (player knows nothing about the room: it gets colliders,
                           bounds, a spawn point and interactables as props)
   room, player ► avatar  (avatar knows nothing about either)
   portfolio (independent)
```

- `app` may import any module, but **only through its `index.ts`**.
- Modules import each other only through `@/modules/<name>` (never deep paths).
- `assets` must **not** import `room`, `lab` or `portfolio`. An asset doesn't
  know where it will be placed, so it can be reused anywhere (room, lab, a future
  "about me" scene…).
- `shared` must **not** import anything from `modules` or `app`.

These rules live in `eslint.config.mjs` (`no-restricted-imports`). Breaking
one fails `npm run lint`.

## Inside a module: segments

Every module uses the same folder names, so you always know where things go:

| Segment | Holds | Example |
| --- | --- | --- |
| `ui/` | React components (2D or 3D) | `room/ui/CameraRig.tsx` |
| `model/` | Types and state (zustand stores, reducers) | `room/model/room.store.ts` |
| `config/` | Static data and tunables | `room/config/layout.ts` |
| `lib/` | Pure helpers, no React | `room/lib/viewpoint.ts` |
| `content/` | Copy and data shown to visitors | `portfolio/content/profile.ts` |
| `index.ts` | **Public API**: the only file others may import | `room/index.ts` |

## Key design decisions

1. **The room is data.** `room/config/layout.ts` is a list of `{ id, asset, position, rotation }`.
   Adding or moving furniture is a one-line change and never touches scene code.
2. **Assets are a plugin catalogue.** Each asset is a self-contained folder that exports an
   `AssetDefinition` (name, size, close-up viewpoint, hint, component). `assets/registry.ts` lists them.
   New assets extend the system without modifying it (open/closed principle).
3. **Focus, then interact.** Clicking an item sets `focusedId` in the room store. `CameraRig` flies the
   camera to the item's viewpoint, and the item receives `active`. Only active assets react to their
   inner clicks (moving chess pieces). This pattern will drive the computer: focus → sit → zoom → enter site.
   Active assets can also call `onAction` (e.g. `{ type: "grab", object }`). The room turns that into an
   `AvatarReach` and your avatar, standing at the item's `station`, plays the gesture. Assets never import
   the avatar.
   A focus is shown one of two ways (`focusView` in the room store): `thirdPerson` flies the orbit camera
   to the item's viewpoint; `firstPerson` (when you press E while walking) swaps the orbit camera for
   `StationEyeCamera`, which rides your avatar's head at the station and watches the hand.
4. **Procedural, not downloaded.** Geometry and textures are generated in code (lathe and extrude
   geometry, canvas wood grain). The result is tiny downloads, no licensing questions, and everything can
   be themed from `shared/three/palette.ts`. A `.glb` from Blender can still be added as an asset later
   (`public/models/`).
5. **Performance by default.** The 3D canvas is client-only and lazy-loaded (`next/dynamic`, `ssr: false`),
   pixel ratio is capped at 2, pieces share 6 geometries, and GPU resources are disposed on unmount
   (`useDisposable`).
6. **Two camera modes, one owner at a time.** `room.store.mode` is `overview` (orbit `CameraRig`) or
   `firstPerson` (`player/FirstPersonController`). Only one is mounted, so they never fight over the camera.
   Colliders and "Press E" targets are derived from the layout (`room/lib/colliders.ts`) using each asset's
   `size`. Mouse-look uses three.js's own `PointerLockControls` (no extra physics library needed for a room).
7. **The avatar is your VRoid model.** `public/models/avatar.vrm` is loaded with `@pixiv/three-vrm`, then
   restyled at load time (`avatar/lib/customize.ts`): `applyAnimeStyle` switches the MToon materials to crisp
   cel shading with flat ambient light, clean ink outlines, double-sided cloth and skin (so you can't see
   through the body), and alpha-to-coverage for smooth hair edges. Animation is procedural on the humanoid rig
   (`avatar/lib/pose.ts`, which handles VRM 0.x axis mirroring) in three layers: the gait and pose, a
   "ragdoll" layer where arms, torso, head and legs react to the body's acceleration, turning, gravity and
   landings through springs, and IK for gestures such as moving chess pieces. In first person, VRM
   first-person layers hide the head while the full body still casts your shadow. Nothing is drawn while
   the model downloads, and a missing model leaves the room working without a character.
8. **Content stays reachable without 3D.** `/portfolio` is a normal page that recruiters and search engines
   can read. The room HUD always offers "Skip to portfolio".

## Roadmap (planned modules)

| Module / asset | Purpose |
| --- | --- |
| `assets/catalog/desk`, `computer`, `chair`, `bed`, … | Room furniture and interest props (gaming, music, art, sports, chess ✓) |
| `room` + computer focus | Walk to desk → press E → sit → zoom into monitor → fade → `/portfolio` |
| `modules/audio` | Click sounds, record player and guitar audio (respecting mute) |
| `room/ui/editor` | Dev-only edit mode: drag items with gizmos and export `layout.ts` |
