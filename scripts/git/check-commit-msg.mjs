#!/usr/bin/env node
/**
 * Checks commit messages (and PR titles) follow Conventional Commits:
 *
 *   type(scope): short summary in the imperative
 *
 * Used by the commit-msg hook (`.githooks/commit-msg <file>`) and by CI
 * (`--text "<message>"`, one or more). Exits 1 on the first bad message.
 */
import { readFileSync } from "node:fs";

const TYPES = ["feat", "fix", "perf", "refactor", "style", "test", "docs", "build", "ci", "chore", "revert"];
/** Known scopes. Others are allowed but warned about, so new areas can be added on purpose. */
const SCOPES = [
  "room", "gym", "desk", "chess", "bed", "gaming-pc", "menu", "avatar", "player", "assets", "music", "lab",
  "site", "shared", "deps", "lint", "git", "repo", "release",
];
const MAX_SUBJECT = 72;
const PATTERN = new RegExp(`^(${TYPES.join("|")})(\\(([a-z0-9-]+)\\))?(!)?: (.+)$`);

/** Messages git writes itself; they don't need to follow the format. */
const GENERATED = /^(Merge |Revert "|fixup! |squash! |amend! )/;

function check(message) {
  const subject = message.split("\n").find((line) => line.trim() && !line.startsWith("#"))?.trim() ?? "";
  if (!subject) return { ok: false, why: "empty commit message" };
  if (GENERATED.test(subject)) return { ok: true };
  const match = PATTERN.exec(subject);
  if (!match) {
    return {
      ok: false,
      why: `"${subject}"\n  should look like:  feat(room): add a squat rack to the gym\n  types: ${TYPES.join(", ")}`,
    };
  }
  const [, , , scope, , summary] = match;
  if (subject.length > MAX_SUBJECT) return { ok: false, why: `"${subject}"\n  is ${subject.length} characters; keep the subject to ${MAX_SUBJECT}` };
  if (/\.$/.test(summary)) return { ok: false, why: `"${subject}"\n  drop the full stop at the end of the subject` };
  const warning = scope && !SCOPES.includes(scope) ? `unknown scope "${scope}" (known: ${SCOPES.join(", ")})` : undefined;
  return { ok: true, warning };
}

const args = process.argv.slice(2);
const messages = args[0] === "--text" ? args.slice(1) : [readFileSync(args[0], "utf8")];
let failed = false;
for (const message of messages) {
  const { ok, why, warning } = check(message);
  if (warning) console.warn(`warning: ${warning}`);
  if (!ok) {
    console.error(`✗ commit message: ${why}`);
    failed = true;
  }
}
if (failed) {
  console.error("\nSee CONTRIBUTING.md → Commit messages.");
  process.exit(1);
}
