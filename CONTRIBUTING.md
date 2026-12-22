# Workflow

How this repo is worked on: branches, commits, pull requests and CI. It's a solo project, but it runs like a team one, so every change is reviewed by CI and the history reads as a record of decisions.

## Branches

```mermaid
flowchart LR
  subgraph Room track
    rt["feat/… fix/…<br/>(optional topic branches)"] --> rd[room-dev] -->|PR| r[room]
  end
  subgraph Website track
    wt["feat/… fix/…<br/>(optional topic branches)"] --> wd[website-dev] -->|PR| w[website]
  end
  r -->|PR| m[main]
  w -->|PR| m
  h["hotfix/… ci/… docs/…<br/>dependabot/…"] -->|PR| m
```

| Branch | What it's for | How it changes |
| --- | --- | --- |
| `main` | The finished site: room + website together. Always builds, always passes the smoke test. Tagged for releases. | Pull requests from `room`, `website`, `hotfix/…`, `ci/…`, `docs/…`, Dependabot |
| `room` | The 3D room when it's stable: models, layout, avatar, games. | Pull requests from `room-dev` |
| `room-dev` | Day-to-day room work. Try things here. | Direct commits, or topic branches |
| `website` | The portfolio website when it's stable. | Pull requests from `website-dev` |
| `website-dev` | Day-to-day website work. | Direct commits, or topic branches |

The two tracks touch different code (`src/modules/room`, `assets`, `avatar`, `player` vs `src/modules/portfolio` and `src/app/portfolio`), so they rarely conflict. They meet on `main`: the monitor in the room shows the live `/portfolio` page, so a website release shows up inside the room automatically.

### Working on the website alone

```bash
npm run dev:site
```

Same dev server, but `/` goes straight to `/portfolio`: no 3D room, no models, no wake-up intro.

### Topic branches (optional)

For something bigger or risky (a new room area, a redesign), branch off the dev branch, e.g. `feat/squat-rack` from `room-dev`, then open a PR back into `room-dev`. Small changes can go straight onto the dev branch.

## The daily loop

```bash
git switch room-dev          # or website-dev
git pull                     # always first: get what's on GitHub (rebases your local commits on top)

# … work …

git add -p                   # stage one concern at a time (see "Grouping commits")
git commit                   # the hook checks the message format
# … more grouped commits …

git pull                     # again, right before pushing
git push                     # the pre-push hook runs npm run check first
```

When a chunk of work is stable, open a pull request **room-dev → room** (or website-dev → website). When the track is ready to go live, open **room → main** (or website → main).

### After anything lands on main: sync both dev branches

```bash
git switch room-dev && git pull && git merge origin/main && git push
git switch website-dev && git pull && git merge origin/main && git push
```

This keeps each track up to date with the other, and `main` requires the incoming branch to contain its latest commit before merging.

### Hotfix

Something broken on `main`: branch `hotfix/<what>` from `main`, fix, PR into `main`, then sync both dev branches as above.

## Grouping commits

One commit = one reason to change. Someone reading `git log` should see the steps you took, not one big "update".

- **Split by concern, not by file.** A new gym item is often three commits: the asset (`assets/catalog/gym/…`), placing it in the room (`room/config/layout.ts`), and the game/interaction that uses it.
- **Keep refactors, fixes and features apart.** Renaming things while adding a feature hides the feature in the diff.
- **Tests and docs go with the change they describe** when they're small; on their own when they're big.
- **Dependencies get their own commit** (`build(deps): …`), with `package.json` and `package-lock.json` together.
- **Every commit should build.** Run `npm run check` before committing anything you'd be embarrassed to check out.

Staging parts of files: `git add -p` asks hunk by hunk. In VS Code, select lines in the diff view and choose *Stage Selected Ranges*.

## Commit messages

[Conventional Commits](https://www.conventionalcommits.org): `type(scope): summary`.

```
feat(gym): add a squat rack beside the deadlift platform
fix(player): stop the avatar sinking into the bench
perf(room): bake the bookshelf into one draw call
build(deps): bump three to 0.188
```

- **Types:** `feat` new behaviour · `fix` bug fix · `perf` faster/lighter · `refactor` same behaviour, better code · `style` formatting only · `test` · `docs` · `build` deps/tooling · `ci` workflows · `chore` everything else · `revert`
- **Scopes:** `room` `gym` `desk` `chess` `bed` `gaming-pc` `menu` `avatar` `player` `assets` `music` `lab` · `site` · `shared` `deps` `lint` `git` `repo` `release`
- Imperative mood ("add", not "added"), no full stop, at most 72 characters. Explain *why* in the body when it isn't obvious.
- A breaking change gets a `!`: `refactor(assets)!: rename AssetDefinition.size to footprint`.

The `commit-msg` hook rejects messages that don't fit; CI checks the PR title and every commit in the PR the same way.

## Pull requests

Every change to `main`, `room` and `website` goes through a pull request, even working alone, because:

- CI runs the full suite, including the 3D smoke test, before anything merges.
- Each PR is a readable summary of a piece of work, with the grouped commits inside it.
- Nothing can be pushed to the stable branches by accident.

Rules:

- **Title** follows the commit format (`feat(room): first-person gym stations`). Fill in the template.
- **Merge with "Create a merge commit".** Squash and rebase are switched off: the grouped commits are the point, and long-lived branches stay in sync more cleanly with merge commits.
- **Required checks** on `main`, `room` and `website`: Quality, Production build, Smoke test, Branch flow, Conventional commits.
- No approving review is required (there's one author), but read your own diff on GitHub before merging; it's where mistakes show.

## CI

| Workflow | When | What |
| --- | --- | --- |
| **CI** · Quality | every push and PR | `next typegen` + `tsc`, ESLint (incl. module-boundary rules), Vitest unit tests |
| **CI** · Production build | every push and PR | `next build` |
| **CI** · Smoke test | PRs, pushes to `main` | Boots the room headless (Playwright, software WebGL): page/console errors, `[layout]` overlaps, per-frame budget (1000 draw calls, 600k triangles, 60 shaders), GPU memory growth, `/lab` and `/portfolio` load |
| **Pull request** | every PR | Branch flow (right source → target), PR title + commit messages, dependency review (blocks high-severity vulnerabilities) |
| **CodeQL** | PRs to `main`, pushes to `main`, weekly | Static security analysis |
| **Release** | pushing a `v*.*.*` tag on `main` | GitHub release with generated notes |
| **Dependabot** | weekly (npm), monthly (actions) | Grouped update PRs into `main` |

Locally, `npm run check` runs the Quality job, and `npm run smoke` (with `npm run dev` running) the smoke test.

## Releases

After a merge into `main` that's worth calling a version:

```bash
git switch main && git pull
git tag -a v0.2.0 -m "v0.2.0: gym area"
git push origin v0.2.0
```

[Semantic versioning](https://semver.org): minor (`0.2.0`) for new areas or features, patch (`0.2.1`) for fixes.

## One-time GitHub setup

1. **Settings → General → Pull Requests:** allow merge commits only (untick squash and rebase); tick *Always suggest updating pull request branches* and *Automatically delete head branches* (protected branches are never deleted).
2. **Settings → Rules → Rulesets → New ruleset → Import a ruleset**, once for each file in `.github/rulesets/` (`main.json`, `tracks.json`, `dev.json`).
3. **Settings → Code security:** turn on Dependabot alerts and security updates. CodeQL runs from its workflow.

## Local setup

`npm install` also runs `scripts/git/setup.mjs`, which sets (for this repo only): the hooks in `.githooks/`, the commit message template, `pull.rebase`, `rebase.autoStash`, `fetch.prune` and `push.autoSetupRemote`.

Hooks: `commit-msg` checks the format · `pre-commit` refuses commits made directly on `main`, `room` or `website` · `pre-push` runs `npm run check`. Skip once with `--no-verify` if you really must.
