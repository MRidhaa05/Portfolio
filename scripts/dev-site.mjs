#!/usr/bin/env node
/**
 * Website-only dev server: `npm run dev:site`.
 *
 * Same as `npm run dev`, but `/` sends you straight to `/portfolio`, so the 3D room,
 * its models and the wake-up intro never load while you work on the website.
 * The room's monitor shows this same `/portfolio` page, so whatever you build here
 * appears on the screen inside the room too. Extra arguments go to `next dev`,
 * e.g. `npm run dev:site -- --port 3001`.
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const next = require.resolve("next/dist/bin/next");

const child = spawn(process.execPath, [next, "dev", ...process.argv.slice(2)], {
  stdio: "inherit",
  env: { ...process.env, SITE_ONLY: "1" },
});
child.on("exit", (code) => process.exit(code ?? 0));
