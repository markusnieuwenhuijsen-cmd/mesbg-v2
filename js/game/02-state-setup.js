/* War Table – rules engine, part 2 of 16: the state of the battle and setting up the armies. The parts share their names and load in this order (index.html). */
/* ================= State ================= */
let G = null;
let sel = null, hov = null, tool = null, meas = { a: null, b: null }, busy = false, undo = [];
let NET = null, actor = null, rsel = null, askOwner = 'any', netOverShown = false;
let logHist = [], rollHist = [];
const rgroup = new Set();
const objs = {}, hitMeshes = [];
/* A model whose options change its profile (a Dragon's Fly, Tough Hide, Wyrm Magic...) reads a merged copy of its unit */
const UXC = new Map();
function unitWith(uid, ids) {
  const key = uid + ':' + ids.join(','); if (UXC.has(key)) return UXC.get(key);
  const b = UNITS[uid], u = Object.assign({}, b, { stats: b.stats.slice(), flags: Object.assign({}, b.flags), rules: b.rules.slice(), powers: b.powers ? b.powers.slice() : null });
  for (const id of ids) {
    const up = (b.opts.find(o => o.id === id) || {}).up; if (!up) continue;
    if (up.flags) Object.assign(u.flags, up.flags);
    if (up.rules) for (const r of up.rules) if (!u.rules.includes(r)) u.rules.push(r);
    if (up.powers) u.powers = (u.powers || []).concat(up.powers);
    if (up.mv) u.stats[0] = up.mv; if (up.d) u.stats[4] = up.d; if (up.w) u.stats[6] = up.w;
    // a whole new profile (the Mahud Beastmaster Chieftain in place of the Haradrim Commander, Twin Blades)
    if (up.stats) u.stats = up.stats.slice(); for (const k of ['name', 'mwf', 'look', 'gear', 'melee']) if (up[k]) u[k] = up[k]; if (up.spear === 0) u.spear = 0;
  }
  UXC.set(key, u); return u;
}
const U = m => m.ux && m.ux.length ? unitWith(m.uid, m.ux) : UNITS[m.uid];
window.WT_U = U;   // the upgraded profile of a model, for the figures (models.js)
const alive = s => G.models.filter(m => m.alive && (!s || m.side === s));
/* models still in the fight, counting the Watcher waiting below */
/* models on the table, and those of Warbands that are still to arrive (Hold Ground, Reconnoitre): for what happens before the first turn */
const mustered = s => G.models.filter(m => (m.alive || m.wait) && (!s || m.side === s));
const standing = s => G.models.filter(m => armySide(m) === s && !m.engine && (m.alive || m.reserve)).length;
/* models that are, or can still come, on the table: one that left with the treasure (Spoils of War) is no casualty, but it does not come back */
const fielded = s => G.models.some(m => armySide(m) === s && !m.engine && (m.alive || (m.reserve && !m.leftWith)));
const isDM = s => G && G.sides && G.sides[s] && G.sides[s].key === 'DM';
/* Drums in the Deep (army bonus): declared once per game at the start of a Move Phase, it lasts until that turn's End Phase */
/* Stoic Defence (Army of Dale), declared at the start of a Move Phase and lasting the turn. stoicStand: in that Move Phase nobody of the army Moves in his Activation */
const stoic = s => G.sides[s].stoic === G.turn;
const stoicStand = m => G.phase === 'move' && stoic(m.side);
const STOIC_WHY = 'Stoic Defence: your models cannot Move in this Move Phase.';
/* The Army of Gundabad: The Horn of Gorgoroth (this turn) and the banner raised on the signal tower (until the End Phase) */
const gundabadHorn = s => !!(G.sides[s] && G.sides[s].key === 'GUN' && G.sides[s].hornG === G.turn);
/* the songs of the Goblin King: does song k count for this model? Another friendly Goblin within 6" of him, until the end of the turn */
const singing = (m, k) => { const sg = G.sides[m.side] && G.sides[m.side].song; return !!(sg && sg.turn === G.turn && sg.k === k && kwHas(m, 'Goblin') && m.uid !== 'goblin_king' && alive(m.side).some(o => o.uid === 'goblin_king' && !hiddenM(o) && edge(o, m) <= 6 + 1e-6)); };
const raisedBanner = (s, k) => !!(G.sides[s] && G.sides[s].key === 'GUN' && G.sides[s].raised && G.sides[s].raised.turn === G.turn && G.sides[s].raised.k === k && G.phase !== 'end');
const drumsDeep = s => isDM(s) && G.sides[s].drumsDeep === G.turn;
const balrogOf = s => G.models.find(m => m.side === s && flag(m, 'goblinMastery'));
const mGoblin = m => kwHas(m, 'Moria Goblin');
const cdist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const edge = (a, b) => cdist(a, b) - a.r - b.r;
const touching = (a, b) => (edge(a, b) <= .06 || !!(G && G.links && G.links.length)) && a.on == null && b.on == null && !a.engine && !b.engine && !kin(a, b) && !atPeace(a, b) && ((edge(a, b) <= .06 && sameLevel(a, b)) || linked(a, b));   // nor is a Siege Engine (it is never Engaged)   // a model riding a War Beast is never in base contact
/* A Traitor Within (Gríma): while m.traitor is set the enemy treats him as a friend and he ignores them in turn. kin: such a pair */
const kin = (a, b) => a.side !== b.side && !!(a.traitor || b.traitor);
/* Broken Mind (Denethor): for one turn the opponent controls him. m.mad is that opponent. While he acts for the enemy m.side changes and m.lent
   holds the army he belongs to. armySide says whose army a model counts for: casualties, army rules and "friendly" for his own army. */
const armySide = m => m.lent || m.side;
const ownFriend = (side, m) => !!m.lent && m.lent === side;   // to his own army he is still a friend, though the enemy moves him
/* he does not fight the friends he happens to touch: only once he has Charged is he Engaged with them */
const atPeace = (a, b) => a.side !== b.side && !!((a.lent === b.side && !a.st.charged) || (b.lent === a.side && !b.st.charged));
const foesOf = side => alive(other(side)).filter(o => !o.traitor && !ownFriend(side, o));   // the enemies an army may pick a fight with
function unmask(m, why) {
  if (!m || !m.traitor) return;
  m.traitor = 0; G.ver++;
  log(`${nm(m)} ${why}: the enemy no longer treats him as a friend.`, m.side); flash(`${nm(m)} is unmasked!`);
}
const sameLevel = (a, b) => !LEDGES.length || Math.abs(levelAt(a.x, a.z) - levelAt(b.x, b.z)) < .3;
/* Defended positions: an attacker who charged over a Barrier (or up at a ledge) counts as being in base contact with the defender.
   G.links holds { a: attacker, d: defender, ax, az, dx, dz } and a link lasts for as long as both stand where they stood;
   with door: 1 he stands in a Doorway: the two touch as usual, and the link says from which side he was charged. */
const linkOn = L => { const a = G.models[L.a], d = G.models[L.d]; return a.alive && d.alive && a.x === L.ax && a.z === L.az && d.x === L.dx && d.z === L.dz; };
const linked = (a, b) => !!(G && G.links && G.links.length && G.links.some(L => !L.door && ((L.a === a.id && L.d === b.id) || (L.a === b.id && L.d === a.id)) && linkOn(L)));
const engaged = m => m.alive && G.models.some(o => o.alive && o.side !== m.side && touching(m, o));
const hasCZ = m => m.alive && !m.traitor && !(m.lent && !m.st.charged) && !m.prone && !engaged(m) && !m.ringOn && m.on == null && !m.engine;
const selM = () => sel == null ? null : G.models[sel];
const nm = m => U(m).name;
const isHero = m => !!U(m).hero;
const isCav = m => !!(m.mount && m.mount.alive);
const footBase = m => isCav(m) ? MOUNTS[m.mount.key].base : U(m).base;   // the size on the table: a mounted rider stands on his Mount's base (40 mm), a rider on foot on his own (25 mm)
const isMonster = m => !!(U(m).flags.monster || (isCav(m) && MOUNTS[m.mount.key].monster));
const armyOf = m => G && G.sides && G.sides[m.side] ? G.sides[armySide(m)].key : null;
const flag = (m, f) => (f === 'mightyHero' && m.uid === 'bolg' && (m.deathN || 0) >= 8) ? 1   // The Bringer of Death: Mighty Hero after eight kills
  : (f === 'masterBattle' && armyOf(m) === 'GUN' && m.general && (m.uid === 'azog' || m.uid === 'bolg')) ? 5   // Commander of Legions (Army of Gundabad): a General who is Azog or Bolg has Master of Battle (5+)
  : (f === 'terror' && m.uid === 'bolg' && (m.deathN || 0) >= 2) ? 1   // The Bringer of Death: Terror after two kills in Combat
  : (f === 'harbinger' && m.uid === 'bolg' && (m.deathN || 0) >= 5) ? 12   // The Bringer of Death: Harbinger of Evil (12") after five kills
  : f === 'poisoned' && ['HAR', 'SH'].includes(armyOf(m)) && U(m).flags.poisoned === 'bow' ? 'all'   // The Scorpion's Sting (Harad, The Serpent Horde): Poisoned Attacks (bow) become Poisoned Attacks on all weapons
  : f === 'harbinger' && armyOf(m) === 'HAR' && (m.uid === 'mumak' || m.uid === 'royal_mumak') ? 12   // War Beasts from the South (Harad): friendly Mûmakil are Harbingers of Evil (12")  : U(m).flags[f] || (isCav(m) && MOUNTS[m.mount.key].flags && MOUNTS[m.mount.key].flags[f]) || (f === 'resistMagic' && armyOf(m) && armyResist(m) ? 1
  : U(m).flags[f] || (isCav(m) && MOUNTS[m.mount.key].flags && MOUNTS[m.mount.key].flags[f]) || (f === 'resistMagic' && armyOf(m) && armyResist(m) ? 1
  : f === 'blades' && armyOf(m) === 'MM' && (m.uid === 'mordor_cap' || m.uid === 'mordor_orc') ? 1   // The Dead City (Minas Morgul)
  : f === 'resistMagic' && passOn(m) && m.pass.uid !== 'gimli' ? 1   // Pippin or Merry rides along
  : f === 'fearless' && armyOf(m) === 'RO' ? 1   // "For Death and Glory" (Ride Out)
  : f === 'terror' && armyOf(m) === 'RO' && isCav(m) && G.sides[m.side].deepHorn === G.turn ? 1   // the horn of Helm Hammerhand (Ride Out): Cavalry, until the end of the turn
  : f === 'fearless' && m.greatTroll ? 1   // Greatest of the Trolls (The Black Gate)
  : f === 'woodland' && scoutMarch(m) ? 1
  : f === 'backstab' && armyOf(m) === 'COR' && kwHas(m, 'Corsair') ? 1   // The Last Stroke of Doom (Corsair Fleets): friendly Corsairs have Backstabbers
  : (f === 'fearless' || f === 'sharpshooter') && armyOf(m) === 'COR' && m.general && m.uid === 'corsair_captain' ? 1   // The Fleetmaster: the General Captain is Fearless and Sharpshooter
  : f === 'fearless' && (armyOf(m) === 'FP' || (armyOf(m) === 'BF' && kwHas(m, 'Fellowship'))) && frodoAlive(m.side) ? 1   // You have my sword: friendly Fellowship models are Fearless while Frodo lives
  : f === 'woodland' && m.uid === 'boromir' && armyOf(m) === 'BF' ? 1   // the golden belt (Gifts of Galadriel)
  : f === 'fearless' && U(m).flags.touchHim && slainTheoden(m.side) ? 1   // I shall kill you if you touch him (Éowyn)
  : f === 'fearless' && m.uid === 'boromir' && hobbitNear(m) ? 1   // Protect the little ones!: Fearless within 3" of a friendly Fellowship Hobbit
  : (f === 'woodland' || f === 'mountain') && armyOf(m) === 'FP' ? 1   // Traverse the Wilderness: Woodland Creature and Mountain Dweller
  : f === 'generalHunter' && m.uid === 'lurtz' && armyOf(m) === 'LS' ? 1
  : f === 'generalHunter' && m.general && (U(m).flags.tribalKing || (armyOf(m) === 'NUM' && U(m).unique)) ? 1   // The Line of Kings (Numenor): the Unique General gains General Hunter
  : f === 'mountain' && armyOf(m) === 'IH' ? 1   // Long March from the Iron Hills: friendly models are Mountain Dwellers
  : f === 'fearless' && m.uid === 'girion' && armyOf(m) === 'GD' ? 1   // Girion's Last Stand (Garrison of Dale)
  : f === 'masterBattle' && armyOf(m) === 'IH' && m.uid === 'dain' ? 5   // "I've always found Thorin the more reasonable of the two..."
  : f === 'bannerRange' && armyOf(m) === 'DE' && ROYAL_BLOOD.includes(m.uid) ? 3   // Royal Bloodlines (Defenders of Erebor): friendly models treat each of the four as a banner
  : (f === 'mightyHero' || f === 'fearless') && m.uid === 'bard' && armyOf(m) === 'SL' ? 1   // Heir of Dale (Survivors of Lake-town)
  : f === 'knifeFighter' && m.uid === 'legolas_mw' && armyOf(m) === 'RMW' ? 1   // The Prince of Mirkwood (Rangers of Mirkwood)
  : f === 'knifeShield' && armyOf(m) === 'RMW' && kwHas(m, 'Elf') ? 1   // Knife Mastery (Rangers of Mirkwood): Elves may use Shielding
  : f === 'standard' && armyOf(m) === 'DUN' && m.gear.banner ? 6   // Dunlending Pride (Army of Dunland): banners reach 6"
  : f === 'bannerRange' && armyOf(m) === 'AR' && m.uid === 'thorin_king' ? 6   // The Line of Durin (Assault on Ravenhill)
  : f === 'bannerRange' && armyOf(m) === 'WPA' && m.general && m.lost > 0 ? 6   // Protect the Alpha (Wolf Pack of Angmar)
  : f === 'resistMagic' && U(m).flags.campTroll && fireFor(m) ? 1   // The Campfire (The Three Trolls)
  : f === 'caveDweller' && trollHas(m, 'dark') ? 1   // Cover of Darkness (A Troll's Hoard)
  : f === 'agility' && trollHas(m, 'cunning') && !m.prone ? 1   // Troll Cunning: never Trapped while he stands
  : f === 'terror' && U(m).flags.dragonFire && m.st && m.st.dragonFire ? 1   // Do not talk to me of Dragon fire (Thranduil)
  : f === 'terror' && U(m).flags.fearsomeCharge && m.st && m.st.charged ? 1   // Fearsome Charge (Dáin)
  : f === 'fearless' && m.st && m.st.called ? 1   // Call ‘the Beast’ (the Snow Troll of Shank and Wrot)
  : f === 'fearless' && m.st && m.st.counsel === 4 ? 1   // Dubious Counsel (Alfrid)
  : f === 'burly' && m.gear.burly ? 1   // Hearthguard (Khazad-dûm)
  : f === 'fearless' && m.uid === 'dwarf_king' && factionOf(m) === 'Iron Hills' ? 1   // Dwarven Lords
  : f === 'ancientEnemies' && m.uid === 'dwarf_king' && factionOf(m) === 'Erebor' ? 'Orc'   // Dwarven Lords
  : f === 'fearless' && armyOf(m) === 'EAS' && isHero(m) && kwHas(m, 'Easterling') && (G.sides[other(m.side)].broken || brokenNow(other(m.side))) ? 1   // Press the advantage (The Easterlings)
  : f === 'sworn' && armyOf(m) === 'SH' && kwHas(m, 'Elite') && alive(armySide(m)).some(o => o.uid === 'suladan' && will(o) > 0) ? 'suladan'   // Suladân's Bodyguard (The Serpent Horde)
  : f === 'baneKings' && armyOf(m) === 'SH' && kwHas(m, 'Harad') && G.sides[armySide(m)].toxins === G.turn ? 1   // Lethal Toxins (The Serpent Horde)
  : f === 'stalk' && armyOf(m) === 'UMB' ? 1   // Shadows of Umbar (Umbar)
  : f === 'ancientEnemies' && armyOf(m) === 'EAS' ? 'Gondor'   // Raze the White City (The Easterlings)
  : (f === 'woodland' || f === 'mountain') && armyOf(m) === 'AH' ? 1   // Relentless Hunters (Azog's Hunters)
  : f === 'terror' && U(m).flags.torturer && (m.deathN || 0) >= 3 ? 1   // Torturer (the Keeper of the Dungeons)
  : f === 'burly' && U(m).flags.slayerOfMen && G.models.some(o => o !== m && o.alive && o.uid === m.uid && o.side === m.side && edge(o, m) <= 1) ? 1   // Angmar Arise (Slayer of Men)
  : f === 'fearless' && m.st && m.st.spirit ? 1   // Shattered Spirit (Thráin), passed on a double
  : f === 'resistMagic' && m.on != null && G.models[m.on] && sigilsOn(G.models[m.on]) ? 1 : undefined);
const ROYAL_BLOOD = ['dain_king', 'thorin3', 'brand', 'bard2'];
const eaglesComing = m => ['EG', 'RA'].includes(armyOf(m));   // the armies with "The Eagles are Coming!"
/* Gifts of Galadriel (Breaking of the Fellowship): is this one of the named members, in that army? */
const gifted = (m, ...uids) => uids.includes(m.uid) && armyOf(m) === 'BF';
const nearLorien = m => alive(m.side).some(o => o !== m && kwHas(o, 'Lothlórien') && edge(o, m) <= 3);
/* an Elven weapon in hand: his own, Sting, the Daggers of the Noldorin, or Aragorn's Elven dagger when he does not fight two-handed */
const elvenArms = (m, twoHanded) => !!(U(m).melee.elven || m.gear.sting || m.gear.orcrist || gifted(m, 'merry_fp', 'pippin_fp') || (gifted(m, 'aragorn_strider') && !twoHanded));
/* the race that suffers D3 Wounds from his Strikes, if any (Elfbane; Uruk-haibane on Aragorn's Elven dagger) */
const baneOf = (m, twoHanded) => U(m).flags.bane || (gifted(m, 'aragorn_strider') && !twoHanded ? 'Uruk-hai' : null);
/* the Bane that counts against this target: his own, or Orcrist's (Orcbane, Goblinbane and Uruk-haibane) */
const ORCRIST = ['Orc', 'Goblin', 'Uruk-hai'];
const baneVs = (m, t, twoHanded) => { const b = baneOf(m, twoHanded); return b && kwHas(t, b) ? b : m.gear.orcrist && ORCRIST.find(k => kwHas(t, k)) || null; };
/* Resistant to Magic from the army or a friend: Lothlórien models in their own army, models within 6" of Gil-galad in Lindon
   (The Power of the Noldor) and Rivendell models within 3" of Lindir (Songs of Elbereth) */
function armyResist(m) {
  const key = armyOf(m), near = (o, r) => o.alive && o !== m && o.side === m.side && edge(o, m) <= r;
  if (key === 'LL' && U(m).kw.includes('Lothlórien')) return true;
  if (key === 'BE' || key === 'PDG' || key === 'RN') return true; // Natural Resistance (The Beornings), Magical Void (Pits of Dol Guldur), Power of the Necromancer
  if (U(m).kw.includes('Eagle') && G.models.some(o => U(o).flags.masterOfBirds && near(o, 12))) return true;   // Master of Birds (Radagast)
  // Blood of Numenor (Numenor): Numenor models within 6" of a friendly Unique Numenor Hero have Resistant to Magic
  if (key === 'NUM' && kwHas(m, 'Númenor') && alive(m.side).some(o => o !== m && U(o).unique && kwHas(o, 'Númenor') && edge(o, m) <= 6)) return true;
  if (key === 'LIN' && G.models.some(o => o.uid === 'gilgalad' && near(o, 6))) return true;
  return U(m).kw.includes('Rivendell') && G.models.some(o => U(o).flags.songs && near(o, 3));
}
/* Relentless March (Lurtz's Scouts: every model) and "Their pace has quickened" (Uglúk's Scouts: Uruk-hai): Move 8" and Woodland Creature */
const scoutMarch = m => armyOf(m) === 'LS' || (armyOf(m) === 'US' && U(m).kw.includes('Uruk-hai'));
/* factionIn: a unit whose Faction depends on the army it is in (Dwarven Lords: the Dwarf King) */
const factionOf = m => (U(m).factionIn || {})[armyOf(m)];
/* Defenders of Erebor: every model with the Iron Hills keyword has Erebor in its place */
const ironToErebor = m => armyOf(m) === 'DE' && U(m).kw.includes('Iron Hills');
const kwHas = (m, k) => (k === 'Iron Hills' || k === 'Erebor') && ironToErebor(m) ? k === 'Erebor' : U(m).kw.includes(k) || (!!U(m).factionIn && factionOf(m) === k)
  || (k === 'Erebor' && armyOf(m) === 'AE' && U(m).kw.includes('Dwarf'));   // Army of Erebor: friendly Dwarves gain the Erebor keyword

/* outnumbered in its Combat (Rules Manual: Supporting models never count) */
const slainTheoden = side => G && G.models ? G.models.find(o => o.side === side && o.uid === 'theoden' && !o.alive && o.slain) : null;
function outnumbered(m) {
  if (!G || G.phase !== 'fight' || !G.fights) return false;
  const mine = x => x[m.side] && x[m.side].includes(m.id), f = G.fights.find(x => !x.done && mine(x)) || G.fights.find(mine); if (!f) return false;   // after a Heroic Combat he may be in a second one
  const n = side => f[side].filter(i => G.models[i].alive).length;
  return n(other(m.side)) > n(m.side);
}
/* Hatred (X): +1 To Wound in Strikes against X. The Age of Men is Over: Mordor Orcs within 3" of Gothmog have Hatred (Man).
   The Destruction of Men (Army of Gothmog) makes that 12", and The time of the Orc has come reaches the whole battlefield instead of 12" */
const ageOfMenRange = g => armyOf(g) === 'AOG' ? 12 : 3, orcTimeRange = g => armyOf(g) === 'AOG' ? Infinity : 12;
function hatredOf(w, t) {
  if (U(w).flags.hatred && [].concat(U(w).flags.hatred).some(k => kwHas(t, k))) return 1;   // one people or several (Kalazâl, Múrin's blade)
  if (armyOf(w) === 'UMB' && kwHas(t, 'Gondor')) return 1;   // Death to Gondor (Umbar)
  if (armyOf(w) === 'RMW' && kwHas(t, 'Spider')) return 1;   // Clear the Nests (Rangers of Mirkwood)
  if (armyOf(w) === 'MI' && kwHas(w, 'Uruk-hai') && kwHas(t, 'Man')) return 1;   // “There will be no dawn for Men” (Muster of Isengard)
  if (armyOf(w) === 'EE' && kwHas(t, 'Easterling')) return 1;   // Campaign in Rhûn (Expedition to the East)
  if (armyOf(w) === 'DUN' && kwHas(w, 'Dunland') && kwHas(t, 'Rohan')) return 1;   // "Death to the Forgoil!" (Army of Dunland)
  if (kwHas(t, 'Man') && kwHas(w, 'Mordor Orc') && alive(w.side).some(g => flag(g, 'ageOfMen') && edge(g, w) <= ageOfMenRange(g))) return 1;
  return 0;
}
/* The time of the Orc has come: until the end of the turn, friendly Mordor Orcs within 12" of Gothmog re-roll failed To Wound rolls in Strikes */
const orcTime = w => kwHas(w, 'Mordor Orc') && G.sides[w.side] && G.sides[w.side].orcTime === G.turn && alive(w.side).some(g => flag(g, 'timeOfOrc') && edge(g, w) <= orcTimeRange(g));
/* Dunlending War Cry: until the end of the turn, friendly Dunland models within 12" of Thrydan have +1 To Wound in Strikes */
const warCry = w => armyOf(w) === 'DUN' && kwHas(w, 'Dunland') && G.sides[w.side].warCry === G.turn && alive(w.side).some(t => flag(t, 'warCry') && !hiddenM(t) && edge(t, w) <= flag(t, 'warCry')) ? 1 : 0;
function S(m) {
  const u = U(m); let [mv, f, sh, s, d, a, w, c, i] = u.stats;
  if (m.slowed) { f = Math.max(1, f - 1); a = Math.min(a, Math.max(1, a - 1)); }   // Slow-acting Venom (War Drake of Rhûn)
  if (armyOf(m) === 'AR') { if (m.uid === 'legolas_mw') { f = 7; a = 3; } if (m.uid === 'kili_ch' || m.uid === 'fili_ch') a = 3; }   // Heroes of Mirkwood, The Line of Durin (Assault on Ravenhill)
  if (kiliLost(m)) { s = 5; d = 4; }   // Vengeful Fury (Tauriel)
  if (m.fx && m.fx.smoked) f = Math.ceil(f / 2);   // Smoke Bombs: Fight halved until the End Phase (rounded up, as for the invisible halving in topF)
  if (isCold(m)) f = Math.ceil(f / 2);   // Lingering Cold (Tom the Troll), rounded up too
  if (armyOf(m) === 'COR' && m.general && m.uid === 'corsair_captain') { a = 3; w = 3; }   // The Fleetmaster (Corsair Fleets): Attacks and Wounds 3
  if (armyOf(m) === 'AUH' && m.general && m.uid === 'uruk_captain') { a = 3; w = 3; }   // Commander of the Uruk-hai (Assault Upon Helm's Deep)
  if (passOn(m) && m.pass.uid !== 'pippin') a = 3;   // Éowyn while Merry rides with her, Legolas while Gimli rides with him
  if (['GD', 'AOD'].includes(armyOf(m)) && u.kw.includes('Dale')) sh = Math.min(sh, 3);   // "Girion, lord of the city, rallied his bowmen" (Garrison of Dale); Skilled Bowmen (Army of Dale)
  if (m.withered) s -= m.withered;   // Wither
  if (m.drained) c += m.drained;     // Drain Courage
  if (u.flags.endRace && G && G.models && G.models.some(o => o.alive && o.side !== m.side && touching(o, m) && kwHas(o, 'Man'))) f += 1;   // End the Race of Men
  // a shield gives +1 Defence, but not to a model that also carries a bow, crossbow, two-handed weapon or pike (Rules Manual p.111)
  const wpMis = MISSILES[m.gear.missile || m.gear.missileKeep];
  if (u.flags.pavise && !engaged(m)) d += 3;   // Pavise (Tabletop Admiral): +3 Defence rather than +1, not while Engaged in Combat; the shield rule below is unchanged
  // Expert Rider: a mounted model with a bow and a shield keeps that +1
  const bowOnly = wpMis && wpMis.bow && !(u.flags.expertRider && isCav(m));
  if (u.flags.shieldBow && bowOnly) d -= 1;   // the Rider of Rohan on foot: his Defence of 5 counts the shield
  if ((m.gear.shield || m.gear.shieldThrown) && !u.shieldBase && !bowOnly && !m.gear.twoH && !m.gear.pike) d += 1;
  else if ((m.gear.shield || m.gear.shieldThrown) && flag(m, 'shieldThrow')) d += 1;   // Lurtz: the Shield Throw text says he keeps the +1 Defence of his shield (data.js)
  if (u.shieldBase && m.noShield) d -= 1;
  if (m.gear.armour) d += m.gear.armour;
  if (u.flags.heraldsDuty && G && G.models) d += G.models.filter(o => o !== m && o.alive && o.side === m.side && o.wb === m.wb && flag(o, 'heraldsDuty') && baseTouch(o, m)).length;   // The Herald's Duty (King's Champion Group)
  if (u.flags.pride && G.models.some(o => o.alive && o.uid === 'imrahil' && o.side === m.side && edge(o, m) <= 3)) f += 1;
  if (u.flags.ridersOfEorl && G.models.some(o => o.alive && o.uid === 'eorl' && o.side === m.side && edge(o, m) <= 6)) f += 1;   // Riders of Eorl
  if (u.flags.theKingsGuard && kingNear(m, 3)) f += 1;   // The King's Guard (Palace Guard)
  if (u.flags.kingsKnights && isCav(m) && kingNear(m, 6)) { f += 1; d += 1; }   // King's Knights (Mirkwood Elf Knight)
  if (saviourOf(m)) f += 1;   // Saviour of Lake-town
  if (m.uid === 'eomer' && m.st && m.st.charged && armyOf(m) === 'GE') f += 1;   // Éomer's Wrath (The Grief of Éomer)
  if (u.flags.twin && G.models.some(o => o.uid === u.flags.twin && o.side === m.side && !o.alive)) s += 1;
  if (m.fx.enrage) { f += 2; s += 2; a += 2; }
  // Kingdom of Rohan: Arise, Riders of Rohan! (+1 Fight on a turn it Charges, within 12" of the army's General) and "Ride for ruin and the world's ending" (+1 Strength for Rohan Cavalry that Charge)
  if (m.st && m.st.charged && flag(m, 'arise') && isCav(m) && G && G.sides && G.sides[m.side] && G.sides[m.side].general != null) { const gen = G.models[G.sides[m.side].general]; if (gen && gen.alive && edge(gen, m) <= 12) f += 1; }
  if (m.st && m.st.charged && isCav(m) && (armyOf(m) === 'RO' || (['KR', 'RE', 'RT', 'RH'].includes(armyOf(m)) && kwHas(m, 'Rohan')))) s += 1;
  if (m.st && m.st.charged && eaglesComing(m) && u.kw.includes('Eagle')) s += 1;   // The Eagles are Coming!
  if (m.st && m.st.charged && m.st.farCharge && isCav(m)) f += 1;   // Faramir's Charge (Minas Tirith)
  if (u.kw.includes('Moria Goblin') && G && G.sides && isDM(m.side) && G.models.some(b => b.alive && b.side === m.side && u !== U(b) && U(b).flags.goblinMastery && edge(b, m) <= 6)) f += 1;
  if (u.flags.manyTentacles && m.w <= 3) a = Math.min(a, 3);
  if (G && G.fx && G.fx.durburz === m.side && u.kw.includes('Moria Goblin')) mv += 2;
  if (G && G.models && u.kw.includes('Beast')) { const dz = G.models.find(o => o.alive && o.side === m.side && o !== m && U(o).flags.darkWild && edge(o, m) <= 12); if (dz) { c = Math.min(c, U(dz).stats[7]); i = Math.min(i, U(dz).stats[8]); } }
  if (scoutMarch(m)) mv = Math.max(mv, 8);
  if (isCav(m)) { const mk = MOUNTS[m.mount.key]; mv = mk.mv; f = Math.max(f, mk.f); s = Math.max(s, mk.s - (m.mount.withered || 0) + (mk.eagle && m.st && m.st.charged && eaglesComing(m) ? 1 : 0)); a = Math.max(a, mk.a); }
  if (m.gob && isCav(m)) { if (m.gob.sh) d += 1; if (!m.st.shot) a += Math.max(0, m.gob.sh + m.gob.bows - 1); }
  if (m.fx.forFrodo) f += 1;
  if (m.st && m.st.spirit) { a = Math.max(a, 3); s = Math.max(s, 4); }   // Shattered Spirit (Thráin), passed on a double
  if (m.gear.kingsGuard) f = Math.max(f, 6);
  if (m.gear.grasper) a += 1;   // Grasper & Keeper (Dwalin); taken off again in a Combat he fights two-handed (grasperOff)
  if (m.gear.scythe) a += 1;   // Scythe Gauntlets (Gundabad Troll): 4 Attacks
  // Army of the Great Eye heroes
  if (u.flags.darkLord && G && G.models && G.models.some(o => o.alive && o.side === m.side && kwHas(o, 'Ringwraith'))) c = Math.min(c, 4);   // "For the Dark Lord!"
  if (G && G.sides && G.sides[m.side] && G.sides[m.side].toArms === G.turn && kwHas(m, 'Erebor') && G.models.some(o => o.alive && o.side === m.side && U(o).flags.toArms && (o === m || edge(o, m) <= 3))) s += 1;   // To Arms! (young Thorin)
  if (m.st.furyLow) f = Math.max(1, f - m.st.furyLow);   // Dwarven Fury: he rolled a 1
  if (m.st.axeLow) d = Math.max(1, d - m.st.axeLow);   // The King's Axemen: Dwalin lost the Duel
  if (m.st.reckless) { d -= 1; s += 1; }   // Reckless Fighter
  if (m.fx.mimic) { f = Math.max(f, m.fx.mimic.f); a = Math.max(a, m.fx.mimic.a); s = Math.max(s, m.fx.mimic.s); }   // Combat Mimicry
  if (m.fx.essence) { if (m.fx.essence === 'f') f += 1; if (m.fx.essence === 's') s += 1; if (m.fx.essence === 'a') a += 1; }   // Essence Leech
  if (u.flags.savageHunters && m.st && m.st.charged) a += 1;   // Savage Hunters (Azog's Hunters)
  if (u.flags.huntMaster && isCav(m) && m.st && m.st.charged) f += 1;   // Hunt Master (Fimbul)
  if (u.flags.hornedCharge && m.st && m.st.charged) { a += 1; f += 1; }   // Horned Charge (Snow Troll)
  f += hillFight(m);   // Dunlending Heritage (Freca), Edoras Shall Fall (Lord Thorne)
  if (u.flags.packFury && isCav(m) && m.st && m.st.charged) { f = Math.max(f, 5); a = Math.max(a, 3); }   // Fury of the Pack (Sharkû)
  if (m.st && m.st.charged && trollHas(m, 'momentum')) a = Math.max(a, 4);   // Rumbling Momentum (The Three Trolls)
  if (howling(m.side)) f = Math.min(10, f + 1);   // Howl of the Wolf Pack
  if (u.flags.brawler && outnumbered(m)) a = Math.max(a, 3);   // Orcish Brawler
  if (u.flags.axeMastery && outnumbered(m)) a = Math.max(a, 4);   // Axe Mastery (Gloin)
  a += moreBlades(m);   // Blade Mistress (Tauriel), Knife Fighter (Mirkwood Rangers)
  if (goodSort(m)) a = Math.max(a, 3);   // A Good Sort (Dori)
  if (u.flags.sweeterMeats && G && G.models && G.models.some(o => o.alive && o.side !== m.side && touching(o, m) && ['Man', 'Elf', 'Dwarf', 'Hobbit'].some(k => kwHas(o, k)))) a += 1;
  // Legions of Mordor
  if (u.flags.tribalKing && m.general) a = Math.max(a, 3);   // Tribal King
  if (u.flags.cultWarrior && G && G.models && G.models.some(o => o.alive && o.side === m.side && o !== m && isHero(o) && kwHas(o, 'Black Dragon') && edge(o, m) <= 3)) f += 1;   // Warrior of the Dragon Cult
  if (u.flags.serpentWeapon && G && G.sides && G.sides[m.side] && G.sides[m.side].razaT != null) { const t = G.models[G.sides[m.side].razaT]; if (t && t.alive && touching(t, m)) f += 2; }   // The Serpent's Weapon
  if (u.flags.downHere && downHere(m)) f += 1;   // Da! Down Here! (Bard)
  if (m.st.counsel === 5) f += 1;   // Dubious Counsel (Alfrid)
  if (m.st.moneybags != null) f += 1;   // Moneybags (the Master of Lake-town)
  if (u.flags.familyBond && nearSisters(m)) a = Math.max(a, 2);   // Family Bond (Bain)
  if (m.fx.hstrike) f = Math.min(10, f + m.fx.hstrike);   // Heroic Strike section: applied after every other effect on Fight Value, max 10
  if (u.flags.corrupted && corrupted(m)) f = Math.min(f, 3);   // The will of men is easily corrupted (Théoden)
  if (m.gear.flail && m.st && m.st.flail) f = Math.min(f, 6);   // Stone Flail (Azog): Fight 6 for the Combat, even after a Heroic Strike
  if (m.bup) { if (m.bup.gnarled) d = Math.max(d, 8); if (m.bup.foul) a = Math.max(a, 4); }   // War Mûmak upgrades: Gnarled Hide, Foul Temperament
  if (G.fx.gale === m.side) mv = Math.ceil(mv / 2);
  return { mv, f, sh, s, d, a, w, c, i };
}
/* Hero Mounts (Rules Manual, Might, Will and Fate): the rider spends the Might and Fate of a Mount that has its own, while he rides it */
const mountPts = (m, k) => isCav(m) ? m.mount[k] || 0 : 0;
const might = m => (m.M || 0) + (m.freeM || 0) + familyPts(m, 'M') + mountPts(m, 'M');   // Family Ties (Thorin's Company)
const mightTxt = m => `${m.M || 0} Might${m.freeM ? ` + ${m.freeM} free this turn` : ''}${familyPts(m, 'M') ? ` + ${familyPts(m, 'M')} of his family` : ''}${mountPts(m, 'M') ? ` + ${mountPts(m, 'M')} of his Mount` : ''}`;
/* The will of men is easily corrupted (Théoden): within 6" of Gríma his Fight is 3, he declares no Heroic Actions and spends no Will */
const corrupted = m => !!(U(m).flags.corrupted && G && G.models && G.models.some(g => g.alive && !g.undeployed && g.uid === 'grima' && edge(g, m) <= 6));
const will = m => corrupted(m) ? 0 : (m.W || 0) + (m.freeW || 0) + familyPts(m, 'W');
function spendMight(m, n) {
  while (n-- > 0) {
    const p = familyPayer(m, 'M'); if (p !== m) { if (p.freeM > 0) p.freeM--; else p.M--; familyLog(m, p, 'M'); continue; }
    if (m.freeM > 0) { m.freeM--; continue; }
    if (mountPts(m, 'M')) { m.mount.M--; log(`${nm(m)} spends a Might Point of ${MOUNTS[m.mount.key].naam}.`, m.side); continue; }   // the Mount's first: they are lost with it
    // Royal Standard of Rohan (Gamling): a Might Point of a friendly Rohan Hero within 6" is free on a natural 6
    if (isHero(m) && kwHas(m, 'Rohan') && alive(m.side).some(b => b.gear.banner && flag(b, 'standard') && edge(b, m) <= 6)) {
      const r = d6(); log(`Royal Standard of Rohan: ${nm(m)} rolls ${r}${r === 6 ? '; the Might point is free' : ''}.`, m.side); if (r === 6) continue;
    }
    // Legendary Hero (Eorl): the first Might Point he spends each turn is free on a 4+
    if (flag(m, 'legendaryHero') && m.legend !== G.turn) { m.legend = G.turn; const r = d6(); log(`Legendary Hero: ${nm(m)} rolls ${r}${r >= 4 ? '; the Might point is free' : ''}.`, m.side); if (r >= 4) continue; }
    // Great Prosperity (Erebor & Dale): a Might Point of a friendly Hero is free on a natural 6
    if (armyOf(m) === 'ED' && isHero(m)) { const r = d6(); log(`Great Prosperity: ${nm(m)} rolls ${r}${r === 6 ? '; the Might point is free' : ''}.`, m.side); if (r === 6) continue; }
    m.M--;
    // Superior Intellect: each Might point spent comes back on a 4+
    if (flag(m, 'intellect')) { const r = d6(); if (r >= 4) { m.M++; log(`Superior Intellect: ${nm(m)} rolls ${r} and keeps the Might point.`, m.side); } else log(`Superior Intellect: ${nm(m)} rolls ${r}; the Might point is spent.`, m.side); }
  }
}
function spendWill(m, n) { while (n-- > 0) { const p = familyPayer(m, 'W'); if (p.freeW > 0) p.freeW--; else p.W--; familyLog(m, p, 'W'); } checkExhaust(m); if (m.W <= 0) banishWill(m); }
/* Will of Evil: a Ringwraith reduced to 0 Will points is banished */
function banishWill(m) { if (m.alive && flag(m, 'willOfEvil') && m.W <= 0) kill(m, 'is banished: its Will is spent (Will of Evil)'); }
/* Will of Evil: a Ringwraith cannot use its last Will point to cast; this is the Will it may spend on a power */
const castWill = m => Math.max(0, will(m) - (flag(m, 'willOfEvil') ? 1 : 0));

/* ================= Setup ================= */
/* the wargear a model of unit uid carries with the chosen options */
function kitOf(uid, gearOpts, extra = {}) {
  const u = UNITS[uid], gear = {};
  let mount = null;
  for (const o of gearOpts) {
    if (o.mount) mount = { key: o.mount, w: MOUNTS[o.mount].w, alive: 1, M: (MOUNTS[o.mount].mwf || [0, 0, 0])[0], W: (MOUNTS[o.mount].mwf || [0, 0, 0])[1], F: (MOUNTS[o.mount].mwf || [0, 0, 0])[2] };
    for (const k of ['shield', 'lightShield', 'spear', 'banner', 'horn', 'twoH', 'brand', 'cloak', 'pippin', 'merry', 'redshield', 'drum', 'woodSpear', 'lorienGuard', 'mirror', 'trollSpear', 'hammer', 'lance', 'ring', 'kingsGuard', 'sting', 'mithril', 'morgulBlade', 'pike', 'halberd', 'flail', 'club', 'scythe', 'mattock', 'oakenshield', 'grasper', 'ringDurin', 'orcrist', 'burly', 'glaive']) if (o[k]) gear[k] = 1;
    if (o.pike) gear.spear = 1;   // an Easterling halberd is a pike (it Supports as a spear) or a two-handed weapon
    if (o.armour) gear.armour = o.armour;
    if (o.noPike) gear.noPike = 1;
    if (o.noHah) gear.noHah = 1;
    if (o.hadhafang) gear.hadhafang = 1;   // Arwen's option: Hadhafang, an Elven hand-and-a-half weapon
    if (o.hahGear) gear.hahGear = 1;
    if (o.noShield) extra.noShield = 1;
    if (o.missile) gear.missile = o.missile;
    if (o.missile2) gear.missile2 = o.missile2;
  }
  if (u.missile && !gear.missile && !gearOpts.some(o => o && o.noMissile)) gear.missile = u.missile;
  if (u.spear && !gearOpts.some(o => o && o.noSpear)) gear.spear = 1;
  if (u.missile2 && !gear.missile2) gear.missile2 = u.missile2;   // a second missile weapon to choose from (the Hasharin: blowpipe or throwing weapons)
  if (u.lance && !gearOpts.some(o => o.noLance)) gear.lance = 1;
  if (u.drum) gear.drum = 1;
  if (u.horn) gear.horn = 1;   // the Horn of Gondor
  if (u.ring) gear.ring = 1;   // Frodo carries the One Ring as his own wargear
  if (u.banner) gear.banner = 1;   // the Golden Throne, the Serpent Banner
  if (u.pike && !gear.noPike) { gear.spear = 1; gear.pike = 1; }
  if (u.cloak) gear.cloak = 1;
  for (const k of ['oakenshield', 'grasper', 'ringDurin', 'sting', 'mithril', 'glaive', 'morgulBlade']) if (u[k]) gear[k] = 1;   // wargear a Hero always carries
  if (u.cavalry) mount = { key: u.cavalry, w: 1, alive: 1, F: 0 };
  return { gear, mount };
}
function makeModel(side, uid, wb, gearOpts, extra = {}) {
  const u = UNITS[uid], id = G.models.length, { gear, mount } = kitOf(uid, gearOpts, extra);
  const ux = gearOpts.filter(o => o && o.up).map(o => o.id);
  const uu = ux.length ? unitWith(uid, ux) : u, w = uu.stats[6];
  const m = Object.assign({
    id, side, uid, wb, x: 0, z: 0, rot: side === 'good' ? Math.PI : 0, alive: 1, prone: 0,
    w, wMax: w, M: uu.mwf ? uu.mwf[0] : 0, W: uu.mwf ? uu.mwf[1] : 0, F: uu.mwf ? uu.mwf[2] : 0,
    freeM: 0, freeW: 0, gear, mount, staff: u.flags.staffOfPower || (uid === 'gandalf_white' && G.sides && G.sides[side] && G.sides[side].key !== 'MOTW') ? 1 : 0, kills: 0, lost: 0, st: {}, fx: {}
  }, extra);
  if (ux.length) m.ux = ux;
  if (u.missileIn && u.missileIn[armyOf(m)]) gear.missile = u.missileIn[armyOf(m)];   // Throwing Stones (Bilbo, Assault on Ravenhill)
  if (gearOpts.some(o => o && o.noStaff)) m.staff = 0;
  if (u.hero && armyOf(m) === 'BF') { gear.cloak = 1; if (uid === 'gimli') m.locks = 3; }   // Shielded from Unfriendly Eyes; Galadriel's locks: three re-rolls
  if (u.flags.marauder) { m.w = m.wMax = 3; m.gob = { sh: 1, bows: 2 }; }
  const pk = gear.pippin ? 'pippin' : gear.merry ? 'merry' : null;
  if (pk) { const [M, W, F] = UNITS[pk].mwf; m.pass = { uid: pk, w: UNITS[pk].stats[6], M, W, F, own: { M: m.M, W: m.W, F: m.F } }; m.M += M; m.W += W; m.F += F; }   // a Passenger: the rider may spend his points
  m.F0 = m.F;
  const car = gearOpts.find(o => o && o.chariot);
  if (car) boardChariot(m, car.chariot);
  sizeModel(m); G.models.push(m); return m;
}
/* A Hero upgraded to ride a Chariot (Rules Manual p.101) is one model with it: he takes the profile that joins the two (uid) and m.foot keeps his own Wounds and
   wargear, for when the Chariot is wrecked (chariotWrecked) */
function boardChariot(m, uid) {
  m.foot = { uid: m.uid, w: m.w, wMax: m.wMax, gear: m.gear };
  m.uid = uid; m.w = m.wMax = UNITS[uid].stats[6]; m.gear = kitOf(uid, []).gear;
}
function sizeModel(m) {
  const u = U(m);
  if (isCav(m)) { const mk = MOUNTS[m.mount.key]; m.r = mk.base / 50; m.height = mk.height ? mk.height : mk.look === 'warg' ? 1.95 : mk.look === 'fellbeast' ? 2.9 : mk.look === 'eagle' ? 2.6 : 2.35; }
  else { m.r = u.base / 50; m.height = u.look ? u.look.height : 1.3; }   // a unit with no model yet stands at the infantry height
}
/* the War Beast a Hero rides: his whole entry (Troll Brute, Great Beast), or one of his options (Bofur) */
const beastOf = (u, opts) => u.warBeast || (opts.find(o => o && o.warBeast) || {}).warBeast;
function buildArmies(roster) {
  // 'random' picks one of the battlefields; an unknown or missing map is the original table
  setMap(roster.map === 'random' ? MAP_ORDER[Math.floor(Math.random() * MAP_ORDER.length)] : roster.map);
  G = { v: 3, map: MAP.id, turn: 0, phase: 'deploy', priority: null, chooser: null, active: 'good', roster, scen: roster.scenario, ctrl: Object.assign({ good: 'human', evil: 'human' }, roster.ctrl),
    maxTurns: roster.maxTurns || 0, guide: 1, models: [], sides: {}, fights: [], mv: null, cur: null, standFast: [], powers: [], fx: {}, log: [], over: null, passed: {}, dec: {}, ver: 1 };
  for (const side of ['good', 'evil']) {
    const r = roster.sides[side], A = ARMY[r.key];
    const sd = G.sides[side] = { key: r.key, naam: A.naam, start: 0, broken: 0, general: null, lastStand: 0, palantir: 0, forFrodo: 0, voice: { lightning: 0, gale: 0, thunder: 0 }, deceit: null };
    r.warbands.forEach((w, i) => {
      const u = UNITS[w.hero], opts = w.opts.map(id => u.opts.find(o => o.id === id));
      const cap = makeModel(side, w.hero, i, opts, { captain: 1, tier: A.heroes[w.hero] });
      // a War Beast: its Commander (the Hero of the entry) rides it; the Beast is a model of its own, outside the warband count
      const beast = beastOf(u, opts);
      if (beast) { const bu = UNITS[beast], b = makeModel(side, beast, i, [], { cmd: cap.id }); cap.on = b.id; cap.seat = 0; if (bu.howdah) b.howdah = Object.assign({ wMax: bu.howdah.w }, bu.howdah); if (bu.flags.orcArchers) b.gear.missile = 'orcbow'; const up = opts.filter(o => o && o.beastUp); if (up.length) b.bup = Object.fromEntries(up.map(o => [o.beastUp, 1])); }
      // a Siege Engine: the engine (a model that never Activates) and its crew; the Siege Veteran is the warband's Captain
      if (u.siege) {
        const e = makeModel(side, u.siege.unit, i, [], { engine: 1, vet: cap.id }); cap.siegeOf = e.id;
        e.ammo = { flame: opts.some(o => o && o.ammo === 'flame'), heads: opts.some(o => o && o.ammo === 'heads') }; if (opts.some(o => o && o.ammo === 'swift')) e.ammo.swift = true;
        const drum = opts.some(o => o && o.crewDrum);
        for (const [cu, n] of u.siege.crew) for (let k = 0; k < n; k++) makeModel(side, cu, i, cu === 'catapult_troll' && drum ? [{ id: 'drum', drum: 1 }] : [], { siegeOf: e.id });
      }
      // a Siege Engine that a Hero brings as an option (Girion's Windlance): he is its only crew, and still leads his own warband
      const gun = opts.find(o => o && o.siegeUnit); if (gun) cap.gunOf = makeModel(side, gun.siegeUnit, i, [], { engine: 1, vet: cap.id, gun: gun.pts }).id;
      if (u.companion) makeModel(side, u.companion, i, opts.filter(o => o && o.both), { tier: A.heroes[w.hero] });
      for (const id of u.group || []) makeModel(side, id, i, [], { tier: A.heroes[w.hero] });   // an entry that brings more models (the King's Champion Group)
      for (const f of w.f) for (let k = 0; k < f.n; k++) {
        const fu = UNITS[f.uid];
        if (fu.crew) {
          const drum = { id: 200 + G.models.length, kind: 'drum', drumKind: fu.drumKind, owner: side, x: 0, z: 0, r: fu.drumKind === 'blackshield' ? .3 : .55, w: 3, d: 10, carried: fu.drumKind === 'blackshield' ? 1 : 0 };
          for (let c = 0; c < fu.crew[1]; c++) { const cm = makeModel(side, fu.crew[0], i, [], { drumOf: drum.id, crewRole: c ? 'bearer' : 'drummer' }); if (!c) cm.drumHolder = drum; }
        } else if (fu.team) {   // one choice, more models (the Vault Warden Team, Bard's Family); a Demolition Team also brings its Charge (demo: its id)
          const own = fu.charge ? { demo: makeModel(side, fu.charge, i, [], { engine: 1 }).id } : {};
          for (const id of fu.team) makeModel(side, id, i, [], UNITS[id].hero ? { tier: (A.tiers || {})[id] || 'independent' } : Object.assign({}, own));
        }
        else makeModel(side, f.uid, i, f.opt ? [UNITS[f.uid].opts.find(o => o.id === f.opt)] : [], A.tiers && A.tiers[f.uid] ? { tier: A.tiers[f.uid] } : {});
      }
      // the crew of a War Mûmak's Howdah: up to 12 Haradrim Warriors ride in it (the Mûmak War Leader's other followers deploy outside)
      if (u.warBeast && u.howdahCrew) G.models.filter(m => m.side === side && m.wb === i && u.howdahCrew.includes(m.uid)).slice(0, 12).forEach((m, k) => { m.on = cap.on; m.seat = k + 1; });
      if (u.name === r.gen && sd.general == null) {
        cap.general = 1; sd.general = cap.id;
        if (r.key === 'GE' && w.hero === 'eomer') cap.priceGrief = 1;   // Éomer's Wrath: always under The Price of Grief
        // The Fleetmaster (Corsair Fleets): the General Captain has 3 Wounds (his 3 Attacks are in S())
        if (r.key === 'COR' && w.hero === 'corsair_captain') cap.w = cap.wMax = 3;
        if (r.key === 'AUH' && w.hero === 'uruk_captain') cap.w = cap.wMax = 3;   // Commander of the Uruk-hai: the same
        // Greatest of the Trolls (The Black Gate): a Mordor Troll Chieftain General is a Hero of Valour, Fearless, +1 Might, Will and Fate
        if (r.key === 'WPA') { cap.M++; cap.W++; cap.F++; cap.F0 = cap.F; }   // Leader of the Pack (Wolf Pack of Angmar)
        if (r.key === 'BG' && w.hero === 'troll_chief') { cap.greatTroll = 1; cap.tier = 'valour'; cap.M++; cap.W++; cap.F++; cap.F0 = cap.F; }
      }
    });
    // A Troll's Hoard (The Three Trolls): what was bought on Bill counts for all three, and outlives him
    if (r.key === 'TT') {
      sd.hoard = r.warbands.flatMap(w => w.hero === 'bill_troll' ? w.opts : []);
      for (const m of G.models.filter(m => m.side === side && U(m).flags.campTroll)) {
        if (sd.hoard.includes('bellies')) { m.M = m.W = m.F = m.F0 = 3; }   // Full Bellies
        if (sd.hoard.includes('bowl')) m.gear.missile = 'trollthrow';   // Bowl them over
      }
    }
    // "The Fellowship is always deployed as a single Warband" (TTA): everyone joins the General's warband and he is its only Captain
    if (r.key === 'FP') {
      const own = G.models.filter(m => m.side === side), cap = G.models[sd.general] || own.find(m => m.captain);
      for (const m of own) { m.wb = cap.wb; if (m !== cap) m.captain = 0; }
    }
    // "Legolas & Gimli" (Road to Helm's Deep): with both in the army Gimli starts as a Passenger on Legolas' horse
    if (r.key === 'RH') { const [l, g] = ['legolas', 'gimli'].map(u => G.models.find(m => m.side === side && m.uid === u)); if (l && g && isCav(l)) seatPassenger(l, g); }
    if (A.toTheKing && G.models.every(m => m.side !== side || (isHero(m) && kwHas(m, 'Infantry') && !isCav(m)))) sd.onlyHeroes = 1;
    sd.start = G.models.filter(m => m.side === side && !m.engine).length + G.models.filter(m => m.side === side && m.pass && m.pass.mid == null).length;
  }
  setupObjectives();
  deployAuto();
  G.props = []; placeMirror(); placeDrums(); placeNests(); placeGreatEye();
  for (const m of G.models.filter(m => flag(m, 'fromTheDeep'))) { m.alive = 0; m.reserve = 1; }
}
function deployAuto() {
  for (const side of ['good', 'evil']) {
    const wbs = [...new Set(G.models.filter(m => m.side === side).map(m => m.wb))];
    if (G.camp) for (const m of G.models) if (m.side === side) { m.rot = faceOf(side); m.x = 1000 + m.id * 3; m.z = 1000; }
    wbs.forEach(wb => deployWarband(side, wb));
  }
}
/* A War Beast only moves straight ahead and nothing makes a tree step aside: it starts where it has the longest open way towards the enemy,
   as near to its warband's share of the zone as that allows */
function beastSpot(b, side, cx, reach = 40, by = null) {   // by: the model it has to stay near, no further than reach
  const sg = edgeSg(side), was = [b.x, b.z]; let best = null;
  const over = flag(b, 'chariot') ? driveField(b, (x, z) => G.camp ? inCamp(other(side), x, z, 0) : z * sg < zoneDepth() - HALF) : null;   // a Chariot: how far it drives to the enemy's zone
  for (let row = 0; row < (G.camp || scenOf().middle ? 11 : flag(b, 'chariot') ? 5 : 3); row++) for (let x = -20; x <= 20; x += 1) {
    const z = sg * (HALF - zoneDepth() + b.r + .3 + row * 1.5);
    if ((by ? Math.hypot(x - by.x, z - by.z) : Math.abs(x - cx)) > reach || !inZone(side, x, z, b.r) || blockedAt(x, z, b, 1)) continue;
    b.x = x; b.z = z; let way = 0;
    for (const t of [0, .2, -.2, .4, -.4, .6, -.6]) way = Math.max(way, tramplePath(b, faceOf(side) + t, 16).dist * Math.cos(t));
    const far = over ? over(x, z) : 0, v = way - Math.abs(x - cx) * .15 - row * .5 - (over ? (far >= 0 ? far * .3 : 60) : 0); if (!best || v > best.v) best = { x, z, v, open: !over || far >= 0 };
  }
  [b.x, b.z] = was; return best;
}
/* the default spot of one warband: its share of the zone's width, the Captain first and his warband round him */
function deployWarband(side, wb) {
    const sg = edgeSg(side), wbs = [...new Set(G.models.filter(m => m.side === side).map(m => m.wb))], i = wbs.indexOf(wb);
    {
      const ms = G.models.filter(m => m.side === side && m.wb === wb && m.on == null);
      let cx = Math.max(-19, Math.min(19, -24 + (i + .5) * 48 / wbs.length)), cz = sg * (tooFarBack(side, sg * (HALF - 1), 1) ? 7 : HALF - zoneDepth() / 2 - 1);
      if (scenOf().middle) {   // a half circle round the middle of the edge: close together, and in two rows when there are many
        cx = -8 + (i + .5) * 16 / wbs.length; cz = sg * (HALF - (wbs.length < 4 ? 5.5 : i % 2 ? 3 : 7.5));
      }
      if (G.camp) {   // a camp in a corner: the first Warbands in an arc at the front, the others behind them
        const front = Math.min(3, wbs.length), back = Math.max(1, wbs.length - 3), a = (i < 3 ? (i + .5) / front : (i - 2.5) / back) * Math.PI / 2, R = i < 3 ? 12 : 6;
        cx = G.camp[side][0] * (HALF - Math.sin(a) * R); cz = G.camp[side][1] * (HALF - Math.cos(a) * R);
      }
      const eng = ms.find(m => m.engine && !isCharge(m)), gunner = eng && ms.find(m => m.gunOf === eng.id);   // gunner: a Hero with a Siege Engine of his own (Windlance Trained)
      const cap = eng || ms.find(m => m.captain) || ms.find(m => m.cmd != null);   // a War Beast stands in for its Commander, a Siege Engine for its crew
      // A Captain on a big base (the Balrog) stands at the front of the zone with its warband behind it:
      // in the middle of a ring of its own warriors it would be boxed in and could not move at all.
      const big = cap.r >= 1 || !!eng;
      let ccx = cx, ccz = cz;
      const atGun = new Set();   // who has his place already
      // a Chariot takes its place first: it needs the most room, and the others find theirs around it, the Captain within 6" of every Chariot of his
      const cars = ms.filter(m => flag(m, 'chariot')).sort((a, b) => (b === cap) - (a === cap)), carGap = m => Math.max(0, ...cars.map(c => Math.hypot(c.x - m.x, c.z - m.z) - c.r - cap.r));
      cars.forEach((c, n) => {   // near the warband's own share of the zone if it can, but rather further off than where it cannot get out
        let p = null;
        for (const reach of n ? [9, 12] : [4, 7, 12, 40]) { const q = beastSpot(c, side, n ? cars[0].x : cx, reach, n ? cars[0] : null); if (q && (!p || q.open)) p = q; if (p && p.open) break; }
        if (!p) p = beastSpot(c, side, cx);
        if (p) { place(c, p.x, p.z); atGun.add(c); }
      });
      // a Siege Engine is deployed wholly within 6" of its table edge, facing the enemy, with room behind it for its crew
      if (eng && G.camp) { cap.rot = faceOf(side); const p = campSpot(cap, side, { x: cx, z: cz }); if (p) { ccx = p.x; ccz = p.z; } }
      else if (eng) { cap.rot = sg > 0 ? Math.PI : 0; for (let t = 0; t < 40; t++) { const x = cx + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * .8, z = sg * (HALF - eng.r - 1.3); if (inZone(side, x, z, eng.r) && !blockedAt(x, z, eng, 1)) { ccx = x; ccz = z; break; } } }
      else if (atGun.has(cap)) { ccx = cap.x; ccz = cap.z; }
      else if (atGun.size) {   // the nearest clear spot beside the Chariots
        const mx = cars.reduce((n, c) => n + c.x, 0) / cars.length, mz = cars.reduce((n, c) => n + c.z, 0) / cars.length;
        for (let t = 1; t < 700; t++) { const rr = .45 * Math.sqrt(t), a = t * 2.39996, x = mx + Math.cos(a) * rr, z = mz + Math.sin(a) * rr; if (inZone(side, x, z, cap.r) && !blockedAt(x, z, cap, 1) && carGap({ x, z }) <= 5.9) { ccx = x; ccz = z; break; } }
      }
      else if (flag(cap, 'warBeast')) { const p = beastSpot(cap, side, cx); if (p) { ccx = p.x; ccz = p.z; } }
      else if (big) search: for (let row = 0; row < 4; row++) for (let t = 0; t < 15; t++) {
        // the front edge first, straight ahead of the warband's spot, then a little to either side or further back, clear of terrain
        const x = cx + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * .8, z = sg * (HALF - zoneDepth() + cap.r + .3 + row * 1.5);
        if (inZone(side, x, z, cap.r) && !blockedAt(x, z, cap, 1)) { ccx = x; ccz = z; break search; }
      }
      // a Captain whose spot is taken by a tree, rock or wall stands at the nearest clear spot instead (a big one too, when the front row had no room)
      if (!eng && !atGun.has(cap) && (!inZone(side, ccx, ccz, cap.r) || blockedAt(ccx, ccz, cap, 1))) for (let t = 1; t < 400; t++) {
        const rr = .45 * Math.sqrt(t), a = t * 2.39996, x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
        if (inZone(side, x, z, cap.r) && !blockedAt(x, z, cap, 1)) { ccx = x; ccz = z; break; }
      }
      place(cap, ccx, ccz);
      // the crew of a Siege Engine stand in base contact with it, beside it and behind it, ready to fire
      if (eng) for (const m of ms.filter(m => m.siegeOf === eng.id || m === gunner)) for (const deg of [90, -90, 135, -135, 180, 60, -60, 110, -110, 155, -155]) {
        const a = eng.rot + deg * Math.PI / 180, x = ccx + Math.sin(a) * (eng.r + m.r + .02), z = ccz + Math.cos(a) * (eng.r + m.r + .02);
        if (inZone(side, x, z, m.r) && !blockedAt(x, z, m, 1)) { place(m, x, z); atGun.add(m); break; }
      }
      // the Heralds of a King's Champion start touching him (The Herald's Duty)
      for (const m of ms.filter(m => m !== cap && flag(m, 'heraldsDuty') && flag(cap, 'heraldsDuty'))) for (const deg of [90, -90, 135, -135, 45, -45, 180, 0]) {
        const a = deg * Math.PI / 180, x = cap.x + Math.sin(a) * (cap.r + m.r + .02), z = cap.z + Math.cos(a) * (cap.r + m.r + .02);
        if (inZone(side, x, z, m.r) && !blockedAt(x, z, m, 1)) { place(m, x, z); atGun.add(m); break; }
      }
      // the Demolition Team stands round its Charge, ready to carry it
      const teamRound = c => { for (const m of ms.filter(m => m.demo === c.id)) for (let n = 0; n < 12; n++) {
        const a = [3, 9, 0, 6, 2, 10, 4, 8, 1, 11, 5, 7][n] * Math.PI / 6 + (sg > 0 ? 0 : Math.PI), x = c.x + Math.sin(a) * (c.r + m.r + .02), z = c.z + Math.cos(a) * (c.r + m.r + .02);
        if (inZone(side, x, z, m.r) && !blockedAt(x, z, m, 1)) { place(m, x, z); atGun.add(m); break; }
      } };
      let k = 0;
      if (gunner) { ccx = gunner.x; ccz = gunner.z; }   // his warband stands round him, out of the line of fire
      // a Troll takes his place before the others: once they stand round the Captain there may be no gap left for his base
      for (const m of ms.slice().sort((a, b) => (b.r >= 1) - (a.r >= 1))) if (m !== cap && !atGun.has(m)) for (let t = 0; t < (gunner ? 600 : 200); t++, k++) {
        const ring = Math.floor(Math.sqrt(k / 2)) + 1, ang = k * 2.39996, rr = gunner ? Math.min(5.8, .9 + ring * .8) : big ? Math.min(cap.r + (cars.length ? 6.4 : 4.5), cap.r + .3 + ring * (cars.length ? .7 : 1.05)) : Math.min(cars.length ? 6.4 : 5.2, .9 + ring * (cars.length ? .7 : 1.05));
        const x = ccx + Math.cos(ang) * rr, z = ccz + Math.sin(ang) * rr * (big ? 1 : .8);
        if (gunner && inArc(eng, { x, z, r: m.r })) continue;
        if (inZone(side, x, z, m.r) && !blockedAt(x, z, m, 1)) { place(m, x, z); k++; if (isCharge(m)) teamRound(m); break; }
      }
      // a warband of many big bases (Giant Spiders, bats) does not fit in those rings: whoever is left takes the free spot nearest to the Captain, within 6" of him
      if (!eng) for (const m of ms) if (m !== cap && !atGun.has(m) && !inZone(side, m.x, m.z, m.r)) {
        let best = null; const far = 6 + cap.r + m.r - .05;
        for (let dx = -far; dx <= far; dx += .3) for (let dz = -far; dz <= far; dz += .3) { const d = Math.hypot(dx, dz), x = cap.x + dx, z = cap.z + dz; if (d <= far && (!best || d < best.d) && inZone(side, x, z, m.r) && !blockedAt(x, z, m, 1)) best = { x, z, d }; }
        if (best) place(m, best.x, best.z);
      }
      if (G.camp) for (const m of ms) if (m.alive && !inZone(side, m.x, m.z, m.r)) { const p = campSpot(m, side, cap); if (p) place(m, p.x, p.z); }   // no need to stay near the Captain here
    }
}
