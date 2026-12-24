# 3D Room Portfolio

An explorable 3D room built with **Next.js 16**, **React 19**, **React Three Fiber** and **TypeScript**.
Visitors look around your room, play with the objects, then (soon) sit at the computer to enter your
portfolio website.

**Status:** explorable 12 × 12 m room with a playable avatar, desk setup, chess, music wall and a working gym. The website (`/portfolio`) has placeholder content.

## Getting started

You need **Node.js 22 LTS** (minimum 20.9). Check with `node -v`.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

| URL | What it is |
| --- | --- |
| `/` | The 3D room. Drag to orbit, scroll to zoom, click the chess set to play me, `Esc` to go back. Press **Walk around the room** for first person: `WASD` walk, `Shift` run, `Space` jump, `C` (hold) crouch, `E` interact, `Esc` pause. |
| `/portfolio` | The 2D portfolio website (placeholder content). |
| `/lab/chessSet` | **Asset lab** (dev only): inspect and play with one asset on its own. |

## Scripts

| Command | Does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run dev:site` | Website only: `/` opens `/portfolio`, the 3D room never loads |
| `npm run build` / `npm start` | Production build / serve it |
| `npm run lint` | ESLint, including the architecture boundary rules |
| `npm run typecheck` | Next route types + TypeScript, no emit |
| `npm run test` / `test:watch` | Vitest unit tests (chess rules, collisions, …) |
| `npm run check` | Typecheck + lint + unit tests (run before committing; the pre-push hook runs it too) |
| `npm run smoke` | Headless smoke test of the room (needs `npm run dev` running) |

## Workflow

Two tracks, each with a stable branch and a dev branch, meeting on `main`:

```
room-dev    ─PR─►  room     ─PR─┐
                                ├─►  main
website-dev ─PR─►  website  ─PR─┘
```

Commits are small and grouped by concern, written as `type(scope): summary`
(`feat(gym): add a squat rack`). Every merge into `room`, `website` and `main` is a pull
request that has to pass CI: types, lint, unit tests, production build and the 3D smoke test.
The full guide, including the daily loop and one-time GitHub setup, is in
[CONTRIBUTING.md](CONTRIBUTING.md).

## Make it yours

| To change… | Edit |
| --- | --- |
| Your name, role, site description | `src/shared/config/site.ts` |
| Portfolio text, projects, skills, links | `src/modules/portfolio/content/profile.ts` |
| What's in the room and where | `src/modules/room/config/layout.ts` |
| Room size, window, camera limits, first-person spawn point | `src/modules/room/config/room.ts` |
| Walk/run speed, jump height, mouse feel | `src/modules/player/config/player.ts` |
| Colours of the whole 3D scene | `src/shared/three/palette.ts` |
| Outfits in the wardrobe | `src/modules/avatar/config/outfits.ts` |
| Playlists on the music TV (paste Spotify share links) | `src/modules/music/config/music.ts` |
| Anime posters | drop `poster-1.jpg` … `poster-3.jpg` into `public/posters/` |
| Album covers around the music TV | drop `cover-1.jpg` … `cover-5.jpg` into `public/music/covers/` |
| Wake-up intro timing, bed poses | `src/modules/room/config/wake.ts` |

### The music TV and Spotify

Each channel in `src/modules/music/config/music.ts` has a `spotify` field. Paste a share link
from Spotify (Share → Copy link) for a playlist, album, artist or track, e.g.
`https://open.spotify.com/playlist/37i9dQZF1DX…`. The playlist has to be public. The TV
plays it in Spotify's embed player, controlled through their iFrame API
(`src/modules/music/lib/spotifyPlayer.ts`), so there is no Spotify app, key or secret to set up.
Visitors signed in to Spotify in the same browser can hear full tracks; everyone else gets short previews.
Spotify's player only lists the first 100 songs of a playlist, so the TV plays the full list in
`src/modules/music/content/playlists.json` (Spotify track ids) song by song. That list
isn't synced: when a playlist changes, update it (in Spotify, select all, copy, and paste the ids).

Songs can also be picked by artist, on the TV (Artists) and in the menu (Music → Songs by artist).
Those lists come from `src/modules/music/content/songs.json` (playlist → artist → title → Spotify track
id). Titles and artists there are from MusicBrainz and Wikidata, both CC0, which know about a quarter
of the songs; add the rest in the same shape.

### The wardrobe

Open it to pick a whole outfit or mix a top, trousers and shoes yourself: a design, any colour and a second
colour for each. What you wear, and your last own mix, are saved in the browser.

- Ready-made outfits: `src/modules/avatar/config/outfits.ts`. Designs and swatches: `config/clothes.ts` beside it.
- A new design: add it to `DESIGNS` in `clothes.ts` and draw it in `src/modules/avatar/lib/designs.ts`. Designs are
  painted onto your VRoid model's own garments, so the cut stays that of the T-shirt, trousers and trainers in `avatar.vrm`.
- What's inside the cupboard: `src/modules/assets/catalog/wardrobe/lib/contents.ts`.

### 3D models

Furniture models (GLB) live in `public/models/room/` and are placed with `<Model>` from
`src/modules/assets/lib/Model.tsx` (sized in metres, shadows on, materials restyled in code).
Credits for CC-BY models: `public/models/room/CREDITS.md` and `src/shared/config/credits.ts` (not shown in the app; show them on a credits page if you ever publish the site).

### Layout check (no object inside another)

In development the room measures every item's real shape once its models load (surfaces
sampled into boxes, `src/modules/room/lib/bounds.ts`). Those shapes are what you collide
with when walking, and `LayoutCheck` warns in the browser console — and sets
`window.__layoutCheck` — if any object sits inside another or pokes through a wall.
Move things in `src/modules/room/config/layout.ts` until it says `[layout] OK`.

### Chess

You play against the character. Click the chess set (or walk up and press E) and you sit down opposite him, with
White, Black or a random colour. Your side is always nearest you; click or drag to move. He picks his own pieces up.

- **How he plays** (`src/modules/assets/catalog/chess/content/`): `openings.ts` holds his opening lines by position,
  with weights (mostly the London System as White, the Caro-Kann and Slav as Black). After that a small engine
  (`lib/engine.ts`, in a web worker, no network) takes over. `opponent.ts` has his name, the three strengths and the
  clocks. Edit these freely: a test replays every line.
- **Kinds of game:** standard, King of the Hill and Three-check (`lib/variants.ts`), with or without a clock. Undo,
  hint, resign and rematch with colours swapped.
- **Learn:** short lessons tried out on the board (`content/lessons.ts`).
- **Watch:** the openings he plays, explained, and famous games (`content/replays.ts`).
- **Looks** (`lib/looks.ts`): eleven boards, eight finishes and four shapes of piece, picked separately and saved in
  the browser. Heirloom is Poly Haven's chess set (`chess-heirloom.glb`, CC0); Carved and the marble board are the
  "A Beautiful Game" set (`chess-set.glb`, CC BY 4.0), smoothed by `lib/polish.ts`; both are in `public/models/room/`
  and credited in its `CREDITS.md`. The rest is made in code (`lib/shapes.ts`, `lib/paintBoard.ts`).
- **Looking around:** drag anywhere but on your own pieces to turn your head, all the way round, and scroll or pinch to
  lean in; double-click or "Face the board" looks back (`src/modules/room/model/chessLook.ts`). Looking down past about
  70° (or the 2D button) turns it into a flat board you can play on (`src/modules/room/ui/chess/FlatBoard.tsx`).
- **Rules** (`lib/rules.ts`, no libraries, verified with standard perft counts): castling, en passant, promotion,
  checkmate, stalemate, and draws by insufficient material, the fifty-move rule and threefold repetition.
- **Code:** the game lives in `model/chess.store.ts`, the 3D set in `ui/`, the side panel in
  `src/modules/room/ui/chess/`. Keyboard: arrow keys walk over the board, Enter picks up and puts down.

### The wake-up intro

You start asleep in bed. The first time you step in (click yourself, or "Walk around the room") you wake
up in first person: blink awake, throw the duvet off, sit on the edge of the bed, then "Get up".
After that, stepping in drops you straight onto your feet.

## Your character

Your avatar is your own VRoid model, **MRidhaa**, stored at `public/models/avatar.vrm`. On load it gets
an "animated" cel-shaded style, procedural body animation and clothes physics.

- **Animation** (`src/modules/avatar/lib/pose.ts`, `gait.ts`):
  - **Walking and running** use joint-angle curves from human gait studies for the hip, knee and ankle:
    heel strike, a soft knee to absorb it, roll over the foot, toe push-off and a high swing knee when
    running (with a flight phase). The stride length grows with speed, so the feet don't skate. The pelvis
    turns, tilts, shifts over the standing foot and rises and falls each step, while the shoulders turn
    against it and the head stays steady.
  - **Jumping:** one knee drives up on take-off with the other leg trailing and toes pointed, both legs
    reach down before landing, and the landing folds hips, knees and ankles together (a squat that keeps
    the feet planted), deeper for bigger drops, then springs back.
  - **Arms and hands:** a relaxed stance with arms beside the body, each arm joint a spring so arms swing,
    lag and settle; a relaxed resting hand.
  - **Ragdoll layer:** the whole body reacts to its own motion: arms trail when you set off and swing on
    when you stop, the torso and head sway, landings compress the legs. Joint limits stop knees, ankles
    and shoulders bending the wrong way.
- **Playing chess:** he sits in his armchair with his hands on the edge of the table and looks at the board, and now
  and then at you. To move a piece he reaches over it, opens thumb, index and middle finger just wider than it is,
  closes them where it is narrow, lifts it clear of its neighbours, sets it down and lets go. The grip is worked out
  from each piece's real shape (`chess/lib/grip.ts`), the timing is in `src/modules/avatar/lib/gesture.ts`, and the
  arm follows with two-bone IK, so the piece stays between his fingertips the whole way. A captured piece comes off
  first; castling is the king, then the rook.
- **At the computer:** click the desk (or press E at it in first person) and you sit down on the chair,
  left hand on the keyboard, right hand on the mouse (IK), seen from behind or through your own eyes.
  Click the screen and the camera flies into the monitor, fades to black and opens `/portfolio`. The
  station (seat, where the hands rest, what you look at) is set on the desk in
  `src/modules/room/config/layout.ts`; the screen shows a picture of the page,
  `public/screens/portfolio.jpg`, bent to follow the monitor's curved glass. After changing the portfolio page, take
  a new one with `npm run screen` (dev server running; `SMOKE_URL` if it isn't on port 3000).
- **The notebook:** at the desk, press N or click it. It floats over, opens in his hands, and he turns the pages (← →, or
  click a page). Esc puts it back. The to-do pages list the challenges in `src/modules/room/content/quests.ts` with your
  progress; the notes after them are in `src/modules/room/content/notebook.ts`. The last page links to `/credits`, which
  lists every model from `src/shared/config/credits.ts`: add an entry there whenever you add someone else's model.
- **Physics:** shirt and sleeve spring bones from your VRoid model react to movement. Hair physics is off
  because this model's hair springs glitch in the browser. Turn it back on with `physics.hair` in
  `src/modules/avatar/config/avatar.ts` if you re-export with different hair settings.
- **First person:** your body stands under the camera and moves back as you look down, so the camera never
  ends up inside you. Look down to see your arms and hands.
- **Updating the model:** export from VRoid again and replace `avatar.vrm`. Your original export contained
  ~45 MB of stray hair geometry floating far above the head. I removed it, bringing the file from 53 MB to
  16 MB. If it reappears, check VRoid's Hairstyle tab for a hair group placed far from the head.
- **Optional:** `look.hairColor` recolours the hair and `look.outfitTint` tints clothing.

## Adding a new 3D object

1. Create `src/modules/assets/catalog/<name>/` with a `ui/<Name>.tsx` component and an `index.ts` that
   exports an `AssetDefinition` (copy `side-table/` as a template).
2. Register it in `src/modules/assets/registry.ts`.
3. Preview it at `/lab/<id>`.
4. Place it in the room in `src/modules/room/config/layout.ts`.

Want to use a model from Blender or a free asset site instead? Put the `.glb` in `public/models/`, then run
`npx gltfjsx public/models/thing.glb --transform --types` to turn it into a component. Wrap that component
in an asset definition as in step 1.

## Architecture

The app is a **modular monolith**: feature modules (`room`, `assets`, `player`, `avatar`, `portfolio`, `lab`) on top of a
`shared` kernel. Each module has a public API and its boundaries are enforced by ESLint.
See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the structure, the reasoning and the roadmap.

```
src/
├─ app/        routing only (thin pages)
├─ modules/
│  ├─ room/        3D room: scene, camera rig, layout, HUD
│  ├─ assets/      catalogue of 3D objects (chess set, side table…)
│  ├─ player/      first-person walk / run / jump / interact
│  ├─ avatar/      your VRoid character + animation and physics
│  ├─ portfolio/   the 2D portfolio site
│  └─ lab/         dev playground for assets
└─ shared/     3D toolkit, UI, config, utilities
```

## Performance and the smoke test

Run `npm run smoke` after every change, with `npm run dev` running (`SMOKE_URL=http://localhost:3100 npm run smoke` for another port). First time only: `npm install` then `npx playwright install chromium`. It opens the room headless and fails on page/console errors, any object inside another (`[layout]`), a frame over budget (950 draw calls, 720k triangles, 100 shaders, measured with the avatar loaded and quality pinned — counts, not fps, so it's the same on every machine), GPU memory that keeps growing over a minute, or the lab/portfolio pages erroring. Budgets are at the top of `scripts/smoke.mjs`.

What keeps the room fast:

- **Merged draw calls** — `mergeStatic()` (`src/shared/three/mergeStatic.ts`) bakes meshes that look the same into one. Every `<Model>` does it automatically (`merge={false}` to opt out); mark animated parts with `userData={DYNAMIC}`.
- **Light chess pieces** — `chess-set.glb` simplified to ~75k triangles for all 32 pieces (was ~450k); they look the same at board distance.
- **Mirror** — full-resolution reflection only within 3.5 m; further away it renders at quarter size every third frame.
- **Sun shadows** refresh every other frame.
- **Adaptive resolution** — `SceneCanvas` drops the pixel ratio when frames slow down.
