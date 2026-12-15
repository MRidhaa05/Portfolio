<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project rules

- Read `docs/ARCHITECTURE.md` before changing structure. Modules: `room`, `assets`, `player`, `avatar`, `portfolio`, `lab`. Shared kernel: `src/shared`.
- Import other modules only via their public API (`@/modules/<name>`). `assets` must not import scene modules; `shared` must not import modules. ESLint enforces this.
- Every module uses the segments `ui/`, `model/`, `config/`, `lib/`, `content/`.
- New 3D objects go in `src/modules/assets/catalog/<name>/` with an `AssetDefinition`, are registered in `assets/registry.ts`, and are placed via `room/config/layout.ts`.
- Use `palette` colours and `useDisposable` for GPU resources. Guard 3D click handlers with `isTap`.
- Run `npm run check` before finishing a change, then `npm run smoke` (with `npm run dev` running; set `SMOKE_URL` if not on port 3000). It must pass: no page or console errors, `[layout] OK`, and the per-frame budget (draw calls, triangles, shaders).
