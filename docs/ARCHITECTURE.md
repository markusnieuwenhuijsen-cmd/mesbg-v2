# Architecture

How War Table is put together, file by file. Everything here was checked against the code at commit `9c5f4a2` (main, 2026-12-24). Line numbers drift; search for the function name when they do not match.

## Shape of the app
- A static site: `index.html`, `css/style.css`, `js/*.js`, `models/*.glb`, `img/`. No build, no modules. Scripts are loaded in the order of `index.html`.
- Two kinds of script:
  - **Data**: `js/data.js`, `js/data-mordor.js`, `js/data-harad.js`, `js/maps.js`, `js/look.js`. Plain objects and arrays.
  - **Code**: everything else. Most code files are one `{ … }` block, so their top-level names are private. They talk to each other through `window.*` objects (see below).
- Screens (`index.html`): `scrMenu`, `scrArmies`, `scrBuild`, `scrOnline`, `scrNpc`, `scrRecord`, `scrHow`, `scrLearn`, `scrRules`, plus the 3D table with its HUD (`#hud`, `#modal`, `#box`, `#logList`). `showScreen` in `js/builder.js` switches between them.

## Files

| File | What it does |
|---|---|
| `index.html` | Markup of all screens, the HUD and the modal; loads three.js and the scripts. |
| `css/style.css` | The dark and gold look, the HUD layout and the phone layout. |
| `js/data.js` | Rules data. `BOOKS`, `LISTS` (every army list, playable or locked), `OPEN_LISTS` (playable list key → army code), `SCENARIOS`, `TIERS` (Hero tiers), `MISSILES`, `MOUNTS`, `UNITS` (profiles by unit id), `ARMY` (per army code: name, side, Heroes with their tier, warrior units, rule texts), `RULE_TEXT`, `POWERS` (spell and power texts), `STATUS`. |
| `js/data-mordor.js` | Adds to the same objects: Minas Morgul (`MM`), The Black Gate (`BG`), Army of the Great Eye (`AGE`), the Nazgûl and the Mordor units. |
| `js/data-khazad-dum.js` | Adds the Kingdom of Khazad-dûm (`KD`) and its Dwarf units. |
| `js/data-dale.js` | The Men of Dale, shared by the lists that have them. |
| `js/data-defenders-of-erebor.js` | Adds Defenders of Erebor (`DE`). |
| `js/data-erebor-and-dale.js` | Adds Erebor & Dale (`ED`): only a list. Thrór's people are in `js/data-army-of-thror.js`, Girion and the Men of Dale in `js/data-dale.js`. |
| `js/data-army-of-dale.js` | Adds the Army of Dale (`AOD`): only a list. Its units are in `js/data-dale.js`. |
| `js/data-garrison-of-dale.js` | Adds Garrison of Dale (`GD`): only a list. Girion, the Men of Dale and the Windlance are in `js/data-dale.js`. |
| `js/data-champions.js` | Thorin, King Under the Mountain (`thorin_king`), and the twelve Champions of Erebor (`balin_ch` … `gloin_ch`), shared by the Erebor lists. A list opens one by naming it in its own `ARMY` entry. |
| `js/data-erebor-reclaimed.js` | Adds Erebor Reclaimed (`ER`), which uses those Champions and the Iron Hills Dwarves of `js/data-dwarves.js`. |
| `js/data-army-of-erebor.js` | Adds the Army of Erebor (`AE`): only a list. Dáin (`dain_king`) and Thorin III (`thorin3`) are in `js/data-dwarves.js`, the Champions in `js/data-champions.js`. |
| `js/data-reclamation-of-moria.js` | Adds Reclamation of Moria (`RM`): Balin, King of Moria and Flói Stonehand; the other Dwarves are shared. |
| `js/data-expedition-to-the-east.js` | Adds Expedition to the East (`EE`): the Ranger of Gondor (`ranger_gondor`); the other units are shared. |
| `js/data-assault-on-ravenhill.js` | Adds Assault on Ravenhill (`AR`), with Legolas, Prince of Mirkwood (`legolas_mw`), Tauriel (`tauriel`) and Bilbo, Master Burglar (`bilbo_mb`) for the other lists that have them. |
| `js/data-survivors-of-lake-town.js` | Adds Survivors of Lake-town (`SL`), with the Lake-town Militia (`lake_militia`), their Captain, Percy and Hilda-Bianca, and the Horse options of Bard and Gandalf the Grey. |
| `js/data-battle-of-five-armies.js` | Adds The Battle of Five Armies (`BFA`): only a list. Its Dwarves, Elves, people of Lake-town, Wizards, Eagles and Beorn are shared units. |
| `js/data-army-of-dunland.js` | Adds the Army of Dunland (`DUN`) and the Dunlending Huscarl (`dun_huscarl`), who also joins the Army of the White Hand; the other units are in `js/data.js`. |
| `js/data-lake-town.js` | Bard the Bowman (`bard`), Bard's Family (`bards_family`: `bain`, `sigrid`, `tilda`) and Alfrid (`alfrid`), shared by the Lake-town lists. |
| `js/data-army-of-lake-town.js` | Adds the Army of Lake-town (`ALT`): the Master (`master_laketown`), Braga, the Guard Captain and the Lake-town Guard. |
| `js/data-mirkwood.js` | The Elves of Mirkwood, shared by the lists that have them: Thranduil (`thranduil`) with the Great Elk, the Mirkwood Elf Captain, Warrior and Knight, the Mirkwood Ranger and the Palace Guard with their Captains; also the options of Legolas and Tauriel in those lists. |
| `js/data-isengard.js` | The armoured Uruk-hai (Captain, Warrior, Berserker) that Muster of Isengard and Assault Upon Helm's Deep share: only units. |
| `js/data-muster-of-isengard.js` | Adds Muster of Isengard (`MI`): only a list. |
| `js/data-assault-upon-helms-deep.js` | Adds Assault Upon Helm's Deep (`AUH`), with the Isengard Assault Ballista (`isengard_ballista`, `uruk_ballista`, `uruk_siege_crew`) and the Demolition Team (`demo_team`: `demo_warrior`, `demo_berserker` and the Charge, `demo_charge`). |
| `js/data-halls-of-thranduil.js` | Adds Halls of Thranduil (`HT`): only a list. |
| `js/data-rangers-of-mirkwood.js` | Adds Rangers of Mirkwood (`RMW`): only a list. Legolas and Tauriel are in `js/data-assault-on-ravenhill.js`, the Rangers in `js/data-mirkwood.js`, the Dwarves and Bilbo in `js/data-thorins-company.js`. |
| `js/data-assault-on-lothlorien.js` | Adds Assault on Lothlórien (`ASL`), which is fought at night (`night` in `js/game/05-movement.js`), with the Wild Warg Chieftain (`wild_warg_chieftain`), the Bat Swarm (`bat_swarm`) and the Mirkwood Spiders (`giant_spider`, `hunting_spider`). Also has the Wargs without a rider (`fell_warg`, `isengard_warg`), and adds the Beasts to Moria (`MO`), for Drúzhag, and to Army of the Great Eye (`AGE`), for Razgush. |
| `js/data-barad-dur.js` | Adds Barad-dûr (`BD`) with the Dark Lord Sauron (`dark_lord_sauron`) and his Witch-king (`witchking_b`). |
| `js/data-easterlings.js` | Adds The Easterlings (`EAS`) with the Dragon Cult Acolyte (`dragon_acolyte`) and the War Drake (`war_drake`). |
| `js/data-azogs-hunters.js` | Adds Azog's Hunters (`AH`): the White Warg (a Mount and `white_warg`), Yazneg, Narzug, Fimbul and the Hunter Orcs (`hunter_orc_*`). |
| `js/data-goblin-town.js` | Adds Goblin-town (`GT`): the Goblin King, Grinnah, the Goblin Scribe, Gollum and the Goblins of Goblin-town (`goblin_captain`, `goblin_warrior`; the Goblins of Moria are other units). |
| `js/data-nazgul.js` | Adds The Black Riders (`BR`) and Wraiths on Wings (`WOW`): only lists. The Witch-king is in `js/data-barad-dur.js`, the Ringwraiths are in `js/data-mordor.js`. |
| `js/data-wolves-of-isengard.js` | Adds the Wolves of Isengard (`WI`) with Sharkû. Warg Scouts, who move before the first turn, are in `js/game/04b-arrivals.js`. |
| `js/data-three-trolls.js` | Adds The Three Trolls (`TT`): Bill, Bert and Tom, and the twelve upgrades of A Troll's Hoard (options on Bill that count for all three). |
| `js/data-wolf-pack-of-angmar.js` | Adds the Wolf Pack of Angmar (`WPA`) with the Wild Warg and the Werewolf. |
| `js/data-dol-guldur.js` | Adds Pits of Dol Guldur (`PDG`) and Rise of the Necromancer (`RN`): Thráin the Broken, the Keeper of the Dungeons, the Castellan, the Necromancer and the Nazgûl of Dol Guldur (`dg_*`). |
| `js/data-hill-tribes.js` | Adds Usurpers of Edoras (`UE`) and Besiegers of the Hornburg (`BH`): Freca, Wulf, General Targg, Lord Thorne, Shank & Wrot with their Snow Troll, the Hill Tribes (`hill_*`) and the Rohirrim Traitor. Their rules are mostly at the end of `js/game/04-army-specials.js`. |
| `js/data-cirith-ungol.js` | Adds Cirith Ungol (`CU`): only a list. Its units are in `js/data-mordor.js`. |
| `js/data-harad.js` | Adds Legions of Mordor (`LOM`) and the Harad units. |
| `js/data-serpent-horde.js` | Adds The Serpent Horde (`SH`) with the Serpent Guard (`serpent_guard`) and the Serpent Rider (`serpent_rider`). |
| `js/data-umbar.js` | Adds Umbar (`UMB`): only a list. Its units are in `js/data-corsair.js`, `js/data-harad.js` and `js/data-mordor.js`. |
| `js/data-army-of-gothmog.js` | Adds the Army of Gothmog (`AOG`): only a list. Its units are in `js/data-mordor.js`. |
| `js/maps.js` | The five battlefields: `MAPS`, `MAP_ORDER` (`classic`, `forest`, `ruins`, `pass`, `marsh`). Plain data: `name`, `theme`, `hills`, `walls`, `lowWalls`, `areas` (woods, water, marsh, rubble), `trees`, `rocks`, `doors`. |
| `js/sound.js` | Sound and music (`window.WTSND`): the music per side (`TRACKS`), the effects (`FX`), the switch and the volume (kept in `localStorage`, `wartable-sound`). The engine calls `tray`, `shot`, `fire`, `ride` and `fall`; `look`, at every `refresh`, hears horns, magic and the end of the battle in the log and in `G`. Silent in fast and training games; the tests set `WT_TEST_SOUND = 'off'`. |
| `js/audio/` | The MP3 files of `js/sound.js`. `CREDITS.txt` names the makers and the licence (GPL 2 or later); add every new file there. Under `js/` so that the installed apps fetch it. |
| `js/scenery.js` | How the scenery looks: leaves, stones, logs, rocks, grass, water, and the sky and hills round the table (`LANDS`, picked by `theme.cover`). Only dressing: sight and movement use the plain shapes in `js/game/01-terrain-scene.js`, which are in the scene but not drawn. `window.SCENERY`. |
| `js/look.js` | Emblem, colour and heading for each army card in the menus (`ARMY_LOOK`); the emblem is also on the 6 of the army's dice. |
| `js/models.js` | Builds the code-made 3D figures: bodies, helmets, shields, banners, horses, and `STYLES` per unit look. `buildFigure(m)` draws one model. Also sets `MATS`/textures. |
| `js/figmodel.js` | Loads the sculpted GLB figures from `models/`. `FigFiles` lists which files a unit set uses. The files are packed; the meshopt decoder that `index.html` loads next to three.js unpacks them. `FigModel.load(ids)` loads only the units in the battle. Until a file has loaded, the code-made figure from `models.js` is used. |
| `js/figs/serpent-horde.js` | The sculpted files of the Serpent Guard and the Serpent Rider (`models/serpent-horde/`). |
| `js/figs/lake-town.js` | The sculpted files of the people of Lake-town (`models/lake-town/`). |
| `js/figs/khazad-dum.js` | The sculpted files of the Kingdom of Khazad-dûm (`models/kd/`). |
| `js/figs/champions.js` | The sculpted files of the Champions of Erebor (`models/champions/`). |
| `js/figs/mirkwood.js` | The sculpted files of the Elves of Mirkwood, with Legolas, Prince of Mirkwood, and Tauriel (`models/mirkwood/`). |
| `js/figs/survivors-of-lake-town.js` | The sculpted files of the Militia, their Captain, Percy, Hilda-Bianca, and Bard and Gandalf the Grey on horseback (`models/lake-town/`). |
| `js/figs/assault-on-lothlorien.js` | The sculpted files of the Wild Warg Chieftain, the Bat Swarm and the Mirkwood Spiders (`models/assault-on-lothlorien/`). |
| `js/figs/evil-hordes.js` | The sculpted files of Barad-dûr, The Easterlings, Azog's Hunters, Goblin-town and the Wolves of Isengard (`models/evil-hordes/`). |
| `js/figs/trolls-and-wolves.js` | The sculpted files of The Three Trolls, their Campfire and the Werewolf (`models/trolls-and-wolves/`). |
| `js/figs/dol-guldur.js` | The sculpted files of both Dol Guldur lists (`models/dol-guldur/`). |
| `js/figs/hill-tribes.js` | The sculpted files of Usurpers of Edoras and Besiegers of the Hornburg (`models/hill-tribes/`). |
| `js/figs/lothlorien.js`, `js/figs/rivendell.js` | Declare which sculpted files belong to the Lothlórien/Galadhrim and Rivendell/Lindon units (`SETS`, `BLUE_SETS`). |
| `js/models-mordor.js`, `js/models-eye.js`, `js/models-harad.js` | Figure builders for the Mordor, Great Eye and Harad units. They share helpers through `window.MORDOR3D`. |
| `js/game/01-…` to `16-…` | The rules engine and the table, in twenty parts that share their names (see below). |
| `js/ai.js` | The NPC. `window.AI`: scores moves, shots, charges, priority and heroics with the real rule odds, weighted by a "temperament" (`GENES`) that it learns (see below). |
| `js/builder.js` | Menus and the army builder: `PRESETS` (a starting army per list), army and option choice, the NPC journal, training games. Exposes `window.WTB`. |
| `js/back.js` | The Back button of the browser and of the Android app: one screen back instead of out of the game. `showScreen` tells `window.WTBACK` which screen is open; the Android app calls `WTBACK.press()`. |
| `js/tutorial.js` | Learn to play: `LESSONS`, five guided lessons on the real table. Each step has a text, what to light up and a `done()` that looks at `G`; a check every 150 ms moves the lesson on. Adds `MAPS.lesson` (the practice field, not in `MAP_ORDER`). Finished lessons are kept in `localStorage` (`wartable-lessons`). |
| `js/net.js` | Online play (PeerJS). `window.WTNET`: lobby, seats, sending and receiving messages. |
| `js/armies.js` | The armies a player saved under a name, kept in `localStorage` (`window.WTARMIES`). The bar and the cards for them are in `js/builder.js`. |
| `js/record.js` | The Book of Battles: finished battles kept in `localStorage` (`window.WTREC`). |
| `js/account.js` | Accounts (`window.WTACC`): signing in with Google or Discord through Supabase, and keeping the saved battle, the Book of Battles, the saved armies, the army setup, the lessons and the NPC brain the same on every device (see "Accounts" below). |
| `docs/supabase.sql` | The table of the accounts and its access rules. Run by hand in the SQL Editor of the Supabase project. |
| `privacy.html` | What an account keeps; linked from the account screen. |
| `js/usage.js` | Anonymous usage counts. Sent only from the public `github.io` site. `window.WTUSE`. |
| `tests/*.spec.js` | Playwright tests, one file per topic. `tests/helpers.js` has `openApp` and `startSmall`. |
| `playwright.config.js`, `package.json` | Test setup. `npm test` runs Playwright. The app itself needs nothing from npm. |
| `.github/workflows/tests.yml` | CI: ten test shards per pull request and on `main`. |
| `tools/base/` | One-off Python and Node scripts that prepared the GLB models (cutting, decimating, recolouring). Not used by the app. Needs `trimesh`, `numpy`, `Pillow`, and `@gltf-transform/*` for the `.cjs` script. |
| `models/` | The sculpted figures the app loads (packed with `tools/pack_models.mjs`). |
| `docs/maps/`, `docs/ui-redesign/` | Screenshots of the battlefields and of the redesigned screens. Not used by the app. |
| `img/` | `tree.png` and `vista.png` (used by the terrain). |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are. Keep it. |

## The parts of the rules engine
They were one file, `js/game.js`. Where a comment or the text below says game.js, it means these parts.

| File | Content |
|---|---|
| `js/game/01-terrain-scene.js` | Helpers, the dice, the battlefield and the Three.js scene. |
| `js/game/02-state-setup.js` | The state of the battle and setting up the armies. |
| `js/game/03-deployment-scenarios.js` | Deployment, objectives, supplies and scoring helpers. |
| `js/game/04-army-specials.js` | The Mirror, Moria, Gundabad, Enchanting Song, Dragons and the Desolator. |
| `js/game/04b-arrivals.js` | Armies that arrive during the battle (Maelstrom of Battle, Reconnoitre), leaving the table, and the scoring and end of Hold Ground, Reconnoitre and Lead from the Front. |
| `js/game/04c-scenarios.js` | The rules, scoring and table markings of Capture & Control, Lords of Battle, Command the Battlefield, Seize the Prizes, Storm the Camp, Stake a Claim, Treasure Hoard and Clash by Moonlight. `NEWVP` holds the scoring per scenario, `SCENBAR` the numbers in the top bar. |
| `js/game/04d-trolls-and-wolves.js` | The Campfire, Livestock and Stash Markers, A Troll's Hoard and the Trolls' own ways to end a Combat; Feral Charge and the Howl of the Wolf Pack. |
| `js/game/04d-dol-guldur.js` | The rules of both Dol Guldur lists: two Magical Powers a turn, Unholy Resurrection with its Markers, placing a model near a spot (`pickSpot`, `spotsNear`), Shattered Spirit and Surprise Attack. |
| `js/game/05-movement.js` | Back Away, Make Way, passengers, line of sight, path finding, defended positions. |
| `js/game/06-dice-courage-wounds.js` | The log, dialogs, Courage, wounds and animation. |
| `js/game/07-turn-sequence.js` | The turn, heroic actions and the start of each phase. |
| `js/game/08-engines-beasts-eye.js` | The Great Eye, Siege Engines, the Demolition Charge and War Beasts. |
| `js/game/09-hero-rules.js` | Special rules of Heroes, Activation, charging and dismounting. |
| `js/game/10-group-move-magic.js` | Moving a group, and magic. |
| `js/game/11-shooting.js` | The Shoot Phase and breath. |
| `js/game/12-fighting.js` | The Fight Phase, Strikes, Brutal Power Attacks and the end of the game. |
| `js/game/13-flow-display.js` | The step-by-step flow, the HUD, cards and markers. |
| `js/game/14-input-render.js` | Mouse, touch and keys, and the render loop. |
| `js/game/15-session.js` | Starting, saving and resuming a battle, and the full log. |
| `js/game/16-online.js` | Online play, window.WTGAME and window.ENGINE. |

## Window objects (the way files talk)
| Object | Set in | Used by |
|---|---|---|
| `window.ENGINE` | js/game/16-online.js (end of file) | ai.js (rules queries), the tests (many functions, see the comment in game.js) |
| `window.AI` | ai.js | game.js (`isAI(...)` branches), builder.js (levels, journal) |
| `window.startGame(roster, opts)`, `window.stopGame()` | game.js | builder.js, net.js, ai.js (training), tests |
| `window.WTSAVE` | game.js | builder.js (resume a saved battle) |
| `window.WTGAME` | game.js | net.js (host and guest messages) |
| `window.WTNET` | net.js | builder.js, game.js |
| `window.WTB` | builder.js | tests and the menu |
| `window.WTLEARN` | tutorial.js | builder.js (the list of lessons), game.js (`enemy(phase)` plays the enemy in a lesson), tests |
| `window.WTREC`, `window.WTUSE` | record.js, usage.js | game.js, builder.js, account.js |
| `window.WTBACK` | back.js | builder.js (`showScreen`), the Android app |
| `window.WTARMIES` | armies.js | builder.js, account.js |
| `window.WTACC` | account.js | game.js, builder.js, record.js (always asked for with `window.WTACC &&`, because it loads last) |
| `window.WT_SHELL` | the installed app, before the page loads: `{ redirect, open(url) }` | account.js (signs in through the real browser; the app calls `WTACC.finish(url)`) |
| `window.MAPS`, `window.MAP_ORDER` | maps.js | builder.js |
| `window.SCENERY` | scenery.js | game.js |
| `window.WTSND` | sound.js | js/game/ |
| `window.FigModel`, `window.FigFiles` | figmodel.js | game.js, figs/*.js |
| `window.WT_RENDERER`, `window.WT_U`, `window.WT_PORTRAIT`, `window.showScreen` | game.js, builder.js | tests, models.js, menus |
| `window.WT_TEST_DICE`, `WT_TEST_FATE`, `WT_TEST_BACKAWAY`, `WT_TEST_MAXMSG`, `WT_TEST_TRANSPORT` | set by tests | game.js, net.js |

## Main state in `js/game/`
The battle is one object, `G` (read it with `ENGINE.G` from tests or from the console). Its main fields:
- `G.models`: every figure. Each has `side`, `uid` (unit id in `UNITS`), `x`, `z`, `r` (base radius), `alive`, `prone`, `st` (per-turn state: `act`, `moved`, `shot`, `cast`…), `fx` (effects that last), `gear`, `M`/`W` (Might and Will), `ux` (upgrades), `mount`, `on` (the model it rides), `wb` (warband index).
- `G.sides[good|evil]`: army code `key`, name, `broken`, and flags for armies with special rules.
- `G.ctrl[side]`: `'human'` or `'ai'`.
- `G.phase`: `deploy`, `priority`, `move`, `shoot`, `fight`, `end`, `over`.
- `G.turn`, `G.priority` (who has Priority), `G.active` (who acts now), `G.chooser`.
- `G.dep`: deployment state (Matched Play Guide, see `depStart`).
- `G.mv`, `G.sh`: sub-state of the Move and Shoot phases (`sub`: `normal`, `heroic`…).
- `G.fights`: the fights of this turn. `G.duel`: the open combat dialog.
- `G.camp` (Storm the Camp: the corner of each side), `G.sides[side].hurt` (Lords of Battle: Wounds suffered), `G.sides[side].fort` (Stake a Claim: Fortification Points), and on an objective `own` (Capture & Control) or `found`, `carrier`, `gone`, `off` (Seize the Prizes and Treasure Hoard: an Artefact).
- `G.obj`, `G.props`, `G.links`, `G.chal`, `G.powers`: objectives and supplies, scenario props (Mirror, drums, nests, Great Eye), linked models (riding, doors), Challenges, active powers.
- `G.log`, `G.over`, `G.scen`, `G.zone`, `G.edge`, `G.obj`.
- `G.lesson`: the id of the lesson when this is a lesson and not a battle (not saved, not in the Book of Battles). `G.lessonDice`: the dice a lesson has laid ready; `d6` takes them first.

Two module-level variables sit outside `G`: `busy` (an action is running; input waits) and `aiBusy` (the NPC is acting).

## Terrain and movement
- `buildTerrain()` builds the 3D table from `MAP` (set by `setMap(key)`, line ~268). The same data drives the rules: `inWood`, `inDifficult`, `heightAt`, `levelAt`.
- How the ground looks: `paintGround` paints the cloth, `GROUND_LOOK` (picked by `theme.cover`: grass, city, snow or mud) holds its materials, and the shader on `groundMat` adds the fine grain and the steps on the hills. The steps follow the real height of the ground (`HILL_FOOT`, `HILL_STEP`). None of this changes a rule; anything that blocks sight must be in `losMeshes`.
- What is drawn on top comes from `js/scenery.js`. The shapes in `losMeshes` are mostly invisible (`undrawn`), and the dressing keeps to their outline. The dressing has its own random numbers: `terrRnd` decides the heights of walls and crowns, so an extra roll before the last tree changes sight lines (tests/scenery.spec.js).
- Shadows are drawn again only when something changes (`freshShadows` in js/game/14-input-render.js), at least twice a second.
- Blocking and line of sight: `blockedAt`, `los`, `canSee` (line ~1609–1648).
- Paths: `buildGrid` and `findPath` (line ~1783–1831) search a route over a 0.5″ grid. `costMul` gives the cost of Difficult Terrain and climbs; `crossings` finds the barriers and ledges a path crosses.
- Movement entry points: `doMove` (line ~3583), `doCharge` (~3695), `dismountSpot`, `throwStop`, `inTheWay` and the Back Away code (~1274–1430, "In The Way").

## Turn sequence
1. **Setup** (`window.startGame`): `buildArmies` (roster → models), `buildFigures`, `depStart` (Matched Play deployment, objectives first, then warbands in turn).
2. **`newTurn`** (line ~2321): turn counter up, per-turn state cleared, `freePoints` (Mighty Hero, Staff of Power…), the Serpent's Weapon target on turn 1, Broken checks.
3. **Priority** (`G.phase = 'priority'`): a roll-off (with the Mirror of Galadriel and Palantír options), the winner chooses who has Priority.
4. **Move** (`startMovePhase`, ~3350, which first calls `declareHeroics('move')`; `nextMove`, ~4163). Each model activates (`beginActivation`, ~3385), moves or charges, then `finishActivation`.
5. **Shoot** (`startShootPhase`, ~4481, which calls `declareHeroics('shoot')`; `nextShoot`, ~4709). `canShoot`, `shotInfo`, `shootNeed`, `doShoot` (~4594).
6. **Fight** (`startFightPhase`, ~4718, which calls `declareHeroics('fight')`; `nextFight`, ~5638). `pairCombats` (~4751) makes the fights; `openCombat` (~4876) opens one: the dice, the Might and Fate prompts, the strikes (`renderDuel`, `closeDuel`), and the Back Away and Make Way choices.
7. **End** (`endPhase`, ~5644): fire and burning supplies, drums, engines, Victory Points (`scoreVP`, ~5661). Then back to step 2.
8. **Game over**: `finishGame` (~5716) records the battle; `showOver` shows the result.

`advance()` (~5740) moves the battle one step forward. Human players drive it with clicks and prompts. For the NPC, `aiPump` → `aiStep` (~5752) runs: `AI.movePhase` or `AI.shootPhase` decides the side's actions, then `advance` is called; in the fight phase `openCombat` is opened for each unfinished fight.

## A combat, in short
`openCombat(f)` takes the models on both sides of a fight, works out their Fight values and Strength, asks the players for Might/Fate (or the NPC decides via `AI.might`), rolls the dice with `d6()`, and turns the result into wounds with `woundNeed` and `wound(t, part, src, groups)` (~2120). `kill` (~2243) removes a model; Broken and Courage checks run from `courageAuto`/`courageBonus`. The dialog stays open until every strike is shown (`closeDuel`).

## Online play
- `js/net.js` uses PeerJS only to introduce two browsers. After that the browsers talk directly.
- The **host** runs the rules and the dice. The **guest** sees the same table and sends clicks (`t: 'click'`, `'boxclick'`).
- Messages (`t`): `hello`, `lobby`, `army`, `ready`, `unready`, `start`, `ping`, `resync`, `full`, `bye`, `piece` (long messages are split into pieces), `snap`, `click`, `box`, `boxclick`, `card`, `modal`, `tray`, `flash`, `next`, `fight`, `undo`, `esc`. The host sends a full snapshot of `G` (`netJSON`) so the guest can resync.
- `NET.role` is `host` or `guest`; `NET.side` is the army that screen plays. `mine(side)` decides what a screen may click.

## Accounts
- Signing in is a choice. `CLOUD` at the top of `js/account.js` holds the address and the public key of the Supabase project; without them there is no Account button. Secret keys never go in this repository: the access rules in `docs/supabase.sql` protect the data, and every player reaches only his own rows.
- The Supabase library is loaded only when a player signs in or is signed in. When the service cannot be reached the game goes on in `localStorage`, and the next `sync` takes along what happened.
- `localStorage` stays the place the game works from. `sync` compares both sides with what they were when they were last the same (`wartable-sync`), not by the clock. A row is written only if nobody else wrote it first (`put`). When both sides changed, the player chooses between two battles (`choose`); the Book of Battles is joined.
- A battle from the account replaces the one in the browser only in the menu, or after the player chose it (`WTSAVE.take`).
- Saved armies are joined one by one (`WTARMIES.join`): of an army that is on both sides the one saved or deleted last stays. This is the one place where the clock decides.
- A new thing to keep with the account is one line in `DOCS`.

## The NPC (`js/ai.js`)
- Scores each option with rule-based odds: `duelWin`, `pW` (wound odds), `courageOdds`, `value`, `posValue`, `bestMove`, `bestCharge`, `combatOptions`.
- Its "temperament" is `brain.w`, a set of weights (`GENES`). After each game it changes the weights with an evolution step (`gauss`, `sigma`) and keeps what won. Training games (`training`) mirror the variations.
- The brain is saved in `localStorage` under `wartable-npc-v1` (`BRAIN_V` = 2 format).
- **Levels** (`LEVELS`: `orc` easy, `nazgul` medium, `sauron` hard, `morgoth` nightmare; the older names squire, veteran and warlord still load). A level changes only how well the NPC chooses: `noise` is the size of its mistakes, `slack` the share of its men that dawdle in a turn (`dawdles`), `cands` how many places it looks at, `rash` and `heed` make the Orc charge the nearest enemy and care little for the objectives, and the rest are skills that code asks for with `skill('…')`:
  - `goals`: a model is worth the Victory Points its loss gives in this battle (`goalValue`, `goals`): the general, the last men before the army is Broken, and so on.
  - `combat`: a Charge is worth what it adds to the whole Combat (`chargeWorth`, `combatWorth`, `strikesWorth`): friends, spears, Trapping, who can still come. `pickCharge` works out the routes only for the pairs that could still win.
  - `plan`: once a turn `plan(side)` gives some models a task (an objective, a marker, the table edge); `taskValue` and `taskCharge` keep them to it.
  - `might`: Might and Heroic Actions are weighed against what a point is worth (`duelMightWorth`, `fightHeroic`, `moveFirstWorth`).
  - `line`: keeps its flanks covered in the battle line. `order`: with Priority it picks the order of the Combats (`AI.nextFight`).
  - `drill`: starts from `DRILLED`, the weights that came out of hundreds of practice games, and learns only small steps away from them (`temper`).
- No level looks at hidden information, and dice, profiles and points are the same for all of them. Tests: `tests/npc-levels.spec.js`.

## Saving and the Book of Battles
- A battle survives a refresh: `saveBattle` writes `G`, the log, the rolls, the NPC brain and the online seat to `localStorage` under `wartable-battle`. `readSave` and `restoreBattle` load it. It is saved only while the battle is live (`live()`); `saveSoon` queues a save and `saveTry` retries while a save is not possible.
- `js/record.js` keeps finished battles under its own key (`WTREC`).

## Known gotchas
- An exception inside `openCombat` leaves `busy` set, and the fight phase freezes silently. Look for `pageerror` in tests.
- A file's `const` names are private to its block. Shared things go through `window.*`.
- Load order in `index.html` matters. `freshFile('js/x.js')` there adds the script with a new `?v=` on every page load, so a refresh never runs an old cached file.

## Performance and time limits (NPC games)
- Measured locally, a full NPC-vs-NPC game takes 50–75 s with 3 workers. The main cost is the NPC's charge choice: `chargeSpot` → `contactSpots` → `findPath` (about 2,200–6,500 calls per game, about 7 ms per A* search), and `buildGrid` (220–400 calls per game, about 60 ms each).
- The grid is cached for one entry only (`gridCache`, keyed by model id, mode and `G.ver`). A small multi-entry cache was tried and gave no clear gain, so it was reverted.
- The NPC test caps are 240 s per game (smoke, beornings, maps, mordor, save). Runners are about 5× slower than a local run, so the caps are per game and still hard bounds. Failure messages show phase, turn and whether a prompt is open.
- **Open point:** `contactSpots` is the heaviest part of the NPC's charge choice. Changing how it picks spots changes which charges the NPC makes, so it needs a rules-owner decision before any change. Until then it stays as it is.

## The Windows and Android apps
`app/` wraps this same website in an app for Windows (Electron) and Android (WebView), see [app/README.md](../app/README.md). The site does not load anything from it.
