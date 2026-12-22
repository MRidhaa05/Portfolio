#!/usr/bin/env node
/**
 * One-time local git setup, run automatically by `npm install` (the "prepare" script).
 * Turns on the repo's hooks and the pull/push defaults the workflow relies on.
 * Only touches this repository's config, never your global one.
 */
import { execFileSync } from "node:child_process";

const git = (...args) => execFileSync("git", args, { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();

try {
  git("rev-parse", "--is-inside-work-tree");
} catch {
  process.exit(0); // not a git checkout (e.g. a CI tarball): nothing to set up
}
if (process.env.CI) process.exit(0);

const settings = {
  "core.hooksPath": ".githooks", // commit-msg, pre-commit and pre-push hooks
  "commit.template": ".gitmessage", // reminder of the message format in the editor
  "pull.rebase": "true", // `git pull` replays your local commits on top: no "Merge branch 'x' of github…" noise
  "rebase.autoStash": "true", // pull works even with uncommitted changes
  "fetch.prune": "true", // forget remote branches that were deleted on GitHub
  "push.autoSetupRemote": "true", // first `git push` of a new branch sets its upstream
};
for (const [key, value] of Object.entries(settings)) git("config", "--local", key, value);
console.log("git: hooks and pull/push defaults set for this repo");
