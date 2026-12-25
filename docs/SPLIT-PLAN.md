# Plan: splitting js/game.js and the other large files

Status: plan only. Step 2 (moving code) waits until the rules work is on `main`.

## Why
`js/game.js` is about 544 KB and 6,800 lines. It holds the whole rules engine, the table and the online glue. Finding one rule means searching a file this size. The goal is to split it into files that match its own section headers, without a build step and without changing how the game behaves.

## Two things that make this harder than copying text
1. **`game.js` is one `{ … }` block** (line 2 and the last line). Its `const`s and `function`s are private to the block. A split into several `<script>` files would break every cross-reference unless the block goes first. Removing the block makes its names global (the same as `data.js`, which is already global). A check on this repo: no top-level name in `game.js` is also declared at top level in `data.js`, `data-mordor.js`, `data-harad.js` or `look.js`. The other files are IIFEs or blocks, so they keep their private names.
2. **Top-level code runs at load time.** Several lines in `game.js` create objects and add them to the scene (for example `const flameG = new THREE.Group(); scene.add(flameG);`). The new files must keep the same order, so the code still runs after `scene` exists.

Both are handled by the rule below: the files are the old file cut into pieces, in the same order.

## The rule for every step
- Move code only. No renames, no rewrites, no fixes in the same PR.
- The concatenation of the new files, in `index.html` order, equals the old `game.js` (check with a diff script before the PR).
- The full test suite runs (`npm test`, all four shards) before the PR is merged.
- Global names stay the same, so `window.ENGINE`, `window.startGame` and the other `window.*` names keep working.

## Steps

**Step 0, comments only (one small PR).** Add a section header where the file has none. Known gaps: the "In The Way" code (about lines 1264–1608), the move phase (about 2530–2706), the shooting code (about 4498–4750) and the combat code (about 4751–5737). This only adds comments and makes the cut points easy to see.

**Step 1, remove the block (one PR).** First safe step once all open PRs that touch `js/game.js` are merged to main (at the moment PR 65 still has one commit, 8f4471b, that is not on main). Do not start before then. Delete the `{` on line 2 and the `}` on the last line, and reindent nothing else. Check for collisions with the other global files and for names that clash with browser globals (`escape`, `log`, `status`, `name` and so on): `function escape()` in game.js already replaces `window.escape`, and nothing in the repo calls the built-in. Then run the full suite.

**Step 2…n, one PR per file, in this order.** Each file is loaded by its own `<script>` tag in `index.html`, between `js/maps.js` and `js/ai.js`, in the order below.

| # | New file | Old lines (main at 9c5f4a2) | Content |
|---|---|---|---|
| 1 | `js/game/01-terrain-scene.js` | 1–286 | helpers, the battlefield, the Three.js scene |
| 2 | `js/game/02-state-setup.js` | 287–560 | state, setup, army building |
| 3 | `js/game/03-deployment-scenarios.js` | 561–860 | Matched Play deployment, objectives and supplies, scoring helpers |
| 4 | `js/game/04-army-specials.js` | 861–1263 | Mirror of Galadriel, Moria (Balrog, Watcher), Enchanting Song, Dragons and Desolator |
| 5 | `js/game/05-movement.js` | 1264–1880 | In The Way, Back Away, blocking and line of sight, path finding |
| 6 | `js/game/06-dice-courage-wounds.js` | 1881–2302 | dice and the log, dialogs, Courage, wounds, animation |
| 7 | `js/game/07-turn-move.js` | 2303–2706 | the turn sequence, heroic declarations, the move phase |
| 8 | `js/game/08-engines-beasts-eye.js` | 2707–3133 | the Great Eye, Siege Engines, War Beasts |
| 9 | `js/game/09-hero-rules.js` | 3134–4497 | hero rules, heroic orders, powers and spells |
| 10 | `js/game/10-shoot-fight.js` | 4498–5737 | shooting, fight pairing, the combat dialog, Back Away results, end of game |
| 11 | `js/game/11-flow-display.js` | 5738–6127 | step-by-step flow for player and NPC, the HUD, cards and markers |
| 12 | `js/game/12-input-render.js` | 6128–6493 | mouse and touch input, the render loop |
| 13 | `js/game/13-session.js` | 6494–6646 | start and resume, saving, the Book of Battles log view |
| 14 | `js/game/14-online.js` | 6647–end | online play glue, `window.ENGINE` and `window.WTGAME` |

The line numbers are from main at `9c5f4a2`. Recompute them from the section headers before each step, because other PRs change the file.

Each step is one PR: move the lines, add the `<script>` tag, run the suite. The old file is deleted in the last step only, after the new files cover every line.

## Other large files
- `js/data.js` (121 KB): split by army after the army work is merged. Each army in its own file, loaded after `data.js`, the way `data-mordor.js` already works.
- `js/models.js` (138 KB): split the helper functions from the per-unit figures, the same way as `models-mordor.js`.
- `js/ai.js` (75 KB) and `js/builder.js` (55 KB): these are already one block each. They can be split later, if needed, with the same rule.

## Branches and PRs that are not ours to remove
Not deleted, listed for the project owner. Merged into main (safe to delete later): 29 remote branches, for example `origin/claude/elf-bases-fix`. Not merged: 27 remote branches, among them `origin/claude/balrog-tiebreak`, `origin/claude/split-figs-table` and `origin/fix-barrier-prone`. `origin/claude/ci-concurrency-docs-skip` is a leftover of this session; it points to the same commit as PR 54.
