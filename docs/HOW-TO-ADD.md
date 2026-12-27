# How to add an army or a model

Read `docs/ARCHITECTURE.md` first for the file map. Every rule change must follow `CLAUDE.md`: no official rule, profile or point is changed, and the source for each number is Tabletop Admiral (or the Rules Manual where Tabletop Admiral has no entry).

## Adding an army list

An army is a set of units (profiles and points), a list entry, a builder preset and any special rules. Use an existing army of the same kind as the model: `js/data-mordor.js` shows how a second data file adds to the shared objects.

1. **Data file.** Create `js/data-<army>.js`, loaded after `data.js`, in the same style as `data-mordor.js`:
   ```js
   /* War Table – <Army name> data, checked against Tabletop Admiral (date). */
   Object.assign(OPEN_LISTS, { <list_name>: '<CODE>' });
   Object.assign(UNITS, {
     some_unit: { name: '…', side: 'evil', hero: 0, pts: 0, base: 0, kw: ['…'], stats: [/* as the other units */], mwf: [0, 0, 0], /* gear and flags */ },
   });
   Object.assign(ARMY, {
     '<CODE>': { naam: '<Army name>', side: 'evil', heroes: { some_unit: 'minor' }, warriors: ['…'], regels: [['Title', 'Rule text']] },
   });
   ```
   - Copy a unit of the same kind and change its values. Take the numbers from Tabletop Admiral, not from memory.
   - One entry that puts several models on the table: `group: ['uid', …]` on a Hero (the King's Champion Group; he brings them himself and they count as his followers) or `team: ['uid', 'uid']` on a warrior (the Vault Warden Team; one purchase, two models). See `js/data-khazad-dum.js`. A team that also brings a Heavy Object it carries and may blow up: `charge: 'uid'` (the Demolition Team in `js/data-assault-upon-helms-deep.js`); its models know it by `m.demo`, and the one with the flag `torch` may light it.
   - A War Beast under its Commander: `warBeast: 'uid'` on the Hero (Troll Brute), or on one of his options when he may also fight on foot (Bofur's `brute`).
   - A Siege Engine: `siege: { engine, unit, crew }` on its Siege Veteran (`windlance` in `js/data-dale.js`), or `siegeUnit: 'uid'` on an option of a Hero who is its only crew (Girion), with the flag `windlanceTrained` when he has that rule.
   - Army rules that more lists share are switches in the `ARMY` entry: `familyTies`, `rallying` and `toTheKing` (js/game/04-army-specials.js).
   - `LISTS` (in `data.js`) already names every list, locked or open. Make sure the name there matches the key in `OPEN_LISTS`: the key is the list's id, lowercased with underscores.
   - Add `<script>freshFile('js/data-<army>.js')</script>` to `index.html` after the last data file.
2. **Builder preset.** In `js/builder.js`, add `<CODE>: [ { hero: '…', opts: [], f: [['unit', 'option', count]] }, … ]` to `PRESETS`. This is the army that the builder starts with.
3. **Composition rules.** Put them in the army's `regels` text and, where the builder must enforce them, in the builder's check (search for `check` in `js/builder.js`). Use the existing armies as examples.
4. **Special rules in the engine.** A unit flag in `UNITS` (for example `flags: { someRule: 1 }`) is read with `flag(m, 'someRule')`. Add the behaviour where that flag is used in `js/game/` (search for an existing similar flag). Do not invent a rule that is not in the Rules Manual or Tabletop Admiral.
5. **Look.** Give the army a colour (`c`), an emblem (`e`, from `EMBLEMS`) and a heading (`g`, from `ARMY_GROUPS`) in `ARMY_LOOK` in `js/look.js`. The heading is where its card stands on the army page, and the emblem is also on the 6 of its dice. Without an entry it gets the emblem of its side and stands under "Other armies". For figure looks, add to `STYLES` in `js/models.js` (helmet, shield, banner, cloth colour), or use sculpted files (see below).
6. **NPC.** If the army has new powers, give them a value in `js/ai.js` (search for the power's key). Without a value the NPC uses the default.
7. **Tests.** Copy `tests/lastalliance.spec.js` to `tests/<army>.spec.js` and change it to the new army. At minimum: the army builds with its preset, its points match the list, and an NPC game plays to the end on one map.
8. **Run.** `npm ci`, `npx playwright install --with-deps chromium`, then `npx playwright test tests/<army>.spec.js --trace off`, and finally `npm test`.

## Adding a sculpted model

The table shows a sculpted GLB file for a unit when one exists; otherwise the code-made figure from `js/models.js` is used.

1. **Files.** Put one GLB file per figure in `models/<army>/` and use it for `far` and `close`. The original models are many tens of MB and stay outside the repository; `tools/base/` has the scripts that cut and shrink them. If another unit already uses the same sculpt, name that file instead of adding a copy.
   **Last step: pack it.** `node tools/pack_models.mjs models/<army>/<name>.glb` halves a file without a visible difference (the top of the script says how to install what it needs). Do this after the Python tools, because they cannot read a packed file; `--unpack` makes a plain copy if you must change one later. A packed file is usually 0.3 to 1 MB. All files together must stay under the 1 GB of GitHub Pages: `tests/model-files.spec.js` fails on a file that is not packed, not used or there twice.
2. **Register.** In the army's file in `js/figs/` (for example `js/figs/lothlorien.js`), add the unit to `FigFiles.add({...})`:
   ```js
   FigFiles.add({
     some_unit: { archer: { far: 'models/<army>/<name>.glb', close: 'models/<army>/<name>.glb' } },
   });
   ```
   The kinds are `archer`, `spear`, `sword`, `hero` (a named Hero on foot), `mounted`, `mountedSh`, `banner` and `mirror`. A kind with no files stays code-made.
3. **Check.** Open the game, put the unit on the table and look at it from close and far. The base is measured from the file, so do not type a size.
4. **Tests.** Run `npm test -- --shard=1/4` (or the file that covers that army), for Elf figures also `tests/elf-bases.spec.js`, which checks the bases of the sculpted figures.

## Checklist before a pull request
- [ ] No official rule, profile or point was changed without a source (Tabletop Admiral or the Rules Manual), and the PR says which.
- [ ] `npm test` passes, or the failing tests are named in the PR.
- [ ] New files are listed in `index.html` in the right order.
- [ ] New model files went through `tools/pack_models.mjs`; no raw model files were added to `models/`.
