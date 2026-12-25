# Splitting the large files

## js/game.js: done
`js/game.js` (about 8,000 lines) is now sixteen files in `js/game/`, cut at its own section headers and loaded in the same order by `index.html`. The table of parts is in [ARCHITECTURE.md](ARCHITECTURE.md).

Code was moved, not changed. Two exceptions were needed because the parts now share their names with the other files:
1. The `{ … }` block around the whole file is gone.
2. Its random helper `rnd` is called `terrRnd`, because `js/models.js` has another `rnd`.

## A branch that still changes js/game.js
Git shows a conflict: the file is deleted on `main` and changed on the branch. Do not bring the old file back. Take each changed piece from `git diff $(git merge-base origin/main HEAD) HEAD -- js/game.js` and apply it to the part in `js/game/` that holds the lines around it, then delete `js/game.js`.

## The rule for a next split
- Move code only: no rewrites and no fixes in the same pull request.
- The parts, in `index.html` order, add up to the old file. Check that with a script.
- Check that no top-level name is also declared at the top level of another file, and that code which runs at load time uses only parts loaded before it.
- The full test suite runs before the merge.

## Other large files
- `js/data.js` (121 KB): split by army after the army work is merged. Each army in its own file, loaded after `data.js`, the way `data-mordor.js` already works.
- `js/models.js` (138 KB): split the helper functions from the per-unit figures, the same way as `models-mordor.js`.
- `js/ai.js` (75 KB) and `js/builder.js` (55 KB): these are already one block each. They can be split later, if needed, with the same rule.

## Branches and PRs that are not ours to remove
Not deleted, listed for the project owner. Merged into main (safe to delete later): 29 remote branches, for example `origin/claude/elf-bases-fix`. Not merged: 27 remote branches, among them `origin/claude/balrog-tiebreak`, `origin/claude/split-figs-table` and `origin/fix-barrier-prone`. `origin/claude/ci-concurrency-docs-skip` is a leftover of this session; it points to the same commit as PR 54.
