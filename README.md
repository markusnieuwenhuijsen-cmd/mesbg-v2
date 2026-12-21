# War Table

A 3D table for the Middle-earth Strategy Battle Game, made for personal use.

- Build two armies from the army lists (Men of the West, Lothlórien, The Last Alliance, Army of the White Hand, Lurtz’s Scouts, Uglúk’s Scouts, The Beornings, Rivendell, Lindon, Depths of Moria, Moria, Dragons of the North and Desolator of the North are playable; the other lists are shown with a lock).
- Play To the Death! against a friend on one screen, or against an NPC that learns from every battle.
- Choose the battlefield: The Watchtower Ruins, Eaves of the Old Forest (woods and a brook), The Ruined City (roofless halls and rubble), The High Pass (snow and impassable crags) or The Dead Marshes (pools and dead trees), or let the game pick one. The maps are in `js/maps.js`; woods, water, marsh and rubble are Difficult Terrain.
- Profiles, points and options are checked against Tabletop Admiral (game data 2026.12.10), Legacy models included. The Last Alliance was checked against MESBG Army Tracker and mesbgarmybook.com, because Tabletop Admiral could not be reached when it was added.

Open `index.html` through GitHub Pages; no build step is needed. The NPC keeps what it learns in this browser's local storage.

Unofficial fan project. Middle-earth names belong to their owners; rule texts in the game are short summaries of our own.

## Tests

The rules engine has automated tests in `tests/`: a smoke test that loads the page and plays NPC games for every playable army pair and scenario, and rule checks for movement, shooting and In The Way, combat and scenario scoring, and the battlefields (terrain rules, fair set-up and NPC games on each map). The dice are fixed per test (`window.WT_TEST_DICE`), so every result is exact.

```
npm install
npx playwright install chromium
npm test
```

The tests also run on GitHub for every pull request. The app itself still needs no build: `package.json` only holds the test tools.
