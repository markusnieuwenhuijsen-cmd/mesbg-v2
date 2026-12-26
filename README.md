# War Table

A 3D table for the Middle-earth Strategy Battle Game, made for personal use.

- Build two armies from the army lists (Men of the West, Lothlórien, The Last Alliance, Army of the White Hand, Lurtz’s Scouts, Uglúk’s Scouts, The Beornings, Rivendell, Lindon, Depths of Moria, Moria, Dragons of the North and Desolator of the North are playable; the other lists are shown with a lock).
- Play To the Death! against a friend on one screen, or against an NPC that learns from every battle.
- Learn to play: five short lessons on the table teach the game and the app at the same time, from looking around to Heroes and Victory Points.
- Choose the battlefield: The Watchtower Ruins, Eaves of the Old Forest (woods and a brook), The Ruined City (roofless halls and rubble), The High Pass (snow and impassable crags) or The Dead Marshes (pools and dead trees), or let the game pick one. The maps are in `js/maps.js`; woods, water, marsh and rubble are Difficult Terrain.
- Profiles, points and options are checked against Tabletop Admiral (game data 2026.12.18), Legacy models included. The Last Alliance was checked against MESBG Army Tracker and mesbgarmybook.com, because Tabletop Admiral could not be reached when it was added.

Open `index.html` through GitHub Pages; no build step is needed. The NPC keeps what it learns in this browser's local storage.

Unofficial fan project. Middle-earth names belong to their owners; rule texts in the game are short summaries of our own.

## For developers

- [CLAUDE.md](CLAUDE.md): how to run and test, and the rules work that must not change.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): what each file does, the turn sequence, combat, online play and the NPC.
- [docs/HOW-TO-ADD.md](docs/HOW-TO-ADD.md): adding an army list or a sculpted model.
- [docs/SPLIT-PLAN.md](docs/SPLIT-PLAN.md): how the rules engine was split into `js/game/`, and how to bring an older branch along.

## Tests

The rules engine has automated tests in `tests/`: a smoke test that loads the page and plays NPC games for every playable army pair and scenario, and rule checks for movement, shooting and In The Way, combat and scenario scoring, and the battlefields (terrain rules, fair set-up and NPC games on each map). The dice are fixed per test (`window.WT_TEST_DICE`), so every result is exact.

```
npm install
npx playwright install chromium
npm test
```

The tests also run on GitHub for every pull request. The app itself still needs no build: `package.json` only holds the test tools.
