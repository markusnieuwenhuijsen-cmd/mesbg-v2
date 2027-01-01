# CLAUDE.md – notes for working on War Table

Read this first, then `docs/ARCHITECTURE.md` (which file does what) and `docs/HOW-TO-ADD.md` (adding an army or a model).

## What this is
War Table is a 3D table for the Middle-earth Strategy Battle Game. It is plain HTML, CSS and JavaScript:
no bundler, no build step, no framework. GitHub Pages serves the files of `main` as they are.
The only npm packages (`package.json`) are for the tests: Playwright, three.js and the Supabase library.

## Run it
- Open `index.html` in a browser, or serve the folder over HTTP. Both work.
- Three.js 0.147 and PeerJS load from jsDelivr; the fonts come from Google Fonts. Online play needs those.

## Test it
```
npm ci
npx playwright install --with-deps chromium
npm test                        # the whole suite (about 10 minutes split over ten shards on CI)
npm test -- --shard=1/4         # one part
npx playwright test tests/rivendell.spec.js --trace off   # one file
```
- Tests open the real `index.html` in headless Chromium. Three.js comes from `node_modules`, so no network is needed.
- Dice are fixed per test through `window.WT_TEST_DICE`. Tests that need the 3D picture say so; the others stub the renderer.
- `tests/helpers.js` has `openApp` and `startSmall`, which the other specs build on.
- A human player clicks "Roll dice" before each roll (`rollGate` in js/game/06-dice-courage-wounds.js). `openApp` sets `window.WT_TEST_ROLL = 'auto'`, so the tests skip that click; `tests/roll-dice.spec.js` switches it on. A new roll of a player needs its own `await rollGate(...)`.
- `window.ENGINE` exposes rules functions for the tests. If you rename one, check `grep -rn "ENGINE\." tests`.
- A human-controlled Hero whose roll fails opens a Might prompt that blocks the test. Use warriors, or fix the dice.

## CI
- `.github/workflows/tests.yml` runs the suite in ten matrix shards on every pull request and on pushes to `main`.
- A new push to a pull request cancels the still-running run of that same pull request. Runs on `main` are never cancelled.
- A pull request that changes only `*.md` or `docs/**` does not start the suite. Such a PR has no Tests check.
- Do not skip, disable or weaken tests to get a green check.

## Rules work: the project owner's standing rules
These come from the project owner. They override anything else in this file.
1. Never change official MESBG rules, unit profiles or points. Balance work may only fix rules bugs, NPC play or the sample army lists.
2. For army rules, profiles and points, Tabletop Admiral (https://modular.tabletopadmiral.com/mesbg) is the reference. It has the latest FAQs. The data files say which source each list used.
3. For core game mechanics that Tabletop Admiral does not cover, the 2024 Rules Manual is the source. The Rules Manual PDF is not in this repository.
4. Scenarios follow the official Matched Play Guide.
5. Good never shoots into combat, except Legolas through his special rule.
6. A Moria army is not Broken while the Balrog lives. That is correct.

## Pitfalls
- **Silent freeze in combat.** An exception inside `openCombat` (js/game/12-fighting.js) leaves `busy` set to true, and the fight phase stops without a message. To find it, run NPC games with `page.on('pageerror', …)` logging.
- **Load order matters.** `index.html` loads the scripts in a fixed order: data, then the figure models, then maps and scenery, the twenty parts in `js/game/`, AI, builder, tutorial, net. Code that runs at load time (for example `scene.add(...)`) needs its dependencies loaded first. Keep the order when you add a file.
- **The rules engine is twenty files that share their names.** `js/game/01-…` to `js/game/16-…` were one file; `04b-arrivals.js`, `04c-scenarios.js`, `04d-dol-guldur.js` and `04d-trolls-and-wolves.js` came later. A `const` or function at the top level of one part can be used in all parts, and it is a global name, so no other file may declare the same name at its top level (the browser then refuses the whole file). Code that runs while the page loads can only use parts that are loaded already. Put new code in the part it belongs to.
- **Models that are not on the table.** `m.reserve` with `m.alive` 0 means: no casualty. `m.wait` is on top of that in the scenarios with `arrive` (Hold Ground, Reconnoitre, Command the Battlefield) until the Warband arrives, `m.escaped` once it has left. Rules that look for models before the first turn use `mustered(side)`, not `alive(side)`.
- **The other files are one block each.** `js/ai.js`, `js/builder.js`, `js/net.js` and the `models-*.js` files start with `{` and end with `}`. Their `const`s are private to the block. Other files reach them only through `window.*` (`window.ENGINE`, `window.AI`, `window.startGame`, `window.WTB`, `window.WTNET`, and so on). Do not add a global that a second file needs without going through one of those.
- **NPC tests.** In a test, setting `G.ctrl.<side> = 'ai'` while that side is active in the Move Phase lets the NPC act and take the queued dice. Keep both sides human and click the prompt instead.
- **GitHub runners have no GPU.** Drawing the 3D table is slow there. Only the "3D table drawn" smoke tests draw it; the others stub `WT_RENDERER.render`.
- **Saved battles.** A battle is kept in `localStorage` under `wartable-battle`. If you change the shape of `G`, the save format changes too (see `saveBattle` and `readSave` in js/game/15-session.js).
- **Accounts are off until `CLOUD` is filled in.** `js/account.js` works on copies of `localStorage`: if you change a key or a format there, check `DOCS`, `syncBattle` and `tests/account.spec.js`. Only the public Supabase key may be in this repository.
- **The lessons lean on the interface.** `js/tutorial.js` names buttons and dialogs by their selectors and says in words what the player must press. If you rename a button or change the order of a phase, check the steps there and `tests/lessons.spec.js`. A lesson is a real battle with `G.lesson` set: it is never saved, recorded or learned from.
- **The apps follow `main`.** The Windows and Android apps (`app/`) fetch the files of `main` themselves, only `index.html`, `css/`, `js/`, `img/` and `models/`. A new top-level folder must be added in `app/tools/prepare.mjs`, `updater.js` and `Store.java`. Write a library address in full, or the apps cannot take it along.

## Conventions
- This repository is public. Do not write the owner's name, private words or PC paths in files; write "the project owner".
- Comments and rule texts are in English. The UI is in English.
- Keep the `window.*` names listed above stable. The tests and the other files depend on them.
- Models in `models/` are referenced by name from `js/figmodel.js` and `js/figs/*.js`. Check those files before you rename or delete one.
- Every file in `models/` is packed with `tools/pack_models.mjs` as its last step, because GitHub Pages serves at most 1 GB. `tests/model-files.spec.js` checks it. The Python tools need an unpacked copy (`--unpack`).
- `tools/base/` holds one-off Python and Node scripts that prepared the 3D models. The app does not load them.
- Do not commit local scratch files, screenshots from test runs, or `test-results/`.
