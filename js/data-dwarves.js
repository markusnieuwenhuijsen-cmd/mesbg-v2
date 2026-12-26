/* War Table – Dwarf units that several army lists share. Profiles, points and rules from Tabletop Admiral (game data 2026.12.18).
   A list opens a unit by naming it in its own ARMY entry. */
Object.assign(UNITS, {
  /* Dwarven Lords: his Faction is that of most Dwarves in his army. factionIn gives it per list (read in kwHas); what each Faction adds is in flag(),
     both in js/game/02-state-setup.js. For Khazad-dûm it is the compulsory option with the throwing weapons. */
  dwarf_king: {
    name: 'Dwarf King', side: 'good', hero: 1, pts: 85, base: 25,
    kw: ['Dwarf', 'Infantry'], factionIn: { IH: 'Iron Hills', KD: 'Khazad-dûm', RM: 'Khazad-dûm', AT: 'Erebor', AE: 'Erebor' }, stats: [5, 6, 4, 4, 8, 2, 2, 4, 4], mwf: [2, 2, 2],
    melee: { type: 'hah' }, gear: 'Heavy Dwarf armour, hand-and-a-half weapon',
    heroics: ['Heroic March', 'Heroic Resolve'], rules: ['Dwarven Lords'], flags: {},
    mustMount: { KD: ['tw'], RM: ['tw'] },
    opts: [{ id: 'tw', naam: 'Throwing weapons', pts: 0, missile: 'tweapon', onlyIn: ['KD', 'RM'] }],
    look: { kind: 'dwarf', height: 1.0 }
  },
  /* ===== the Iron Hills units that the Erebor lists use too ===== */
  dain: {
    name: 'Dáin Ironfoot, Lord of the Iron Hills', side: 'good', hero: 1, unique: 1, pts: 160, base: 25,
    kw: ['Dwarf', 'Iron Hills', 'Infantry'], stats: [5, 7, 4, 5, 8, 3, 3, 3, 5], mwf: [3, 3, 3],
    melee: { type: '2h' }, gear: 'Heavy Dwarf armour, two-handed weapon',
    heroics: ['Heroic Challenge', 'Heroic March', 'Heroic Strength', 'Heroic Strike'],
    rules: ['Burly', 'Fearless', 'Lord of the Iron Hills', 'Fiery Temper', 'Fearsome Charge', 'Headbutt'],
    flags: { burly: 1, fearless: 1, lordIronHills: 12, fieryTemper: 1, fearsomeCharge: 1, headbutt: 1 },
    opts: [{ id: 'boar', naam: 'War boar', pts: 25, mount: 'warBoar', onlyIn: ['IH', 'BFA'] }],
    look: { kind: 'dwarf', height: 1.05 }
  },
  iron_hills_captain: {
    name: 'Iron Hills Captain', side: 'good', hero: 1, pts: 80, base: 25, shieldBase: 1, spear: 1,
    kw: ['Dwarf', 'Iron Hills', 'Infantry'], stats: [5, 5, 4, 4, 8, 2, 2, 5, 5], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, shield, spear, hand weapon',
    heroics: ['Heroic March'], rules: ['Master of Battle (5+)', 'Shieldwall'], flags: { masterBattle: 5, shieldwall: 1 },
    opts: [{ id: 'chariot', naam: 'Iron Hills Chariot', pts: 170, chariot: 'iron_hills_captain_chariot', onlyIn: ['IH'] },
           { id: 'mattock', naam: 'Mattock instead of shield and spear', pts: 0, twoH: 1, mattock: 1, noShield: 1, noSpear: 1 }],
    look: { kind: 'dwarf', height: 1.0 }
  },
  iron_hills_warrior: {
    name: 'Iron Hills Warrior', side: 'good', pts: 10, base: 25, must: 1,
    kw: ['Dwarf', 'Iron Hills', 'Infantry'], stats: [5, 4, 4, 4, 6, 1, 1, 6, 6], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon',
    heroics: [], rules: ['Shieldwall'], flags: { shieldwall: 1 },
    opts: [{ id: 'shsp', naam: 'Shield and spear', pts: 2, shield: 1, spear: 1 },
           { id: 'mattock', naam: 'Mattock', pts: 1, twoH: 1, mattock: 1 },
           { id: 'xbow', naam: 'Crossbow', pts: 2, missile: 'crossbow' },
           { id: 'bsh', naam: 'Banner and shield', pts: 26, banner: 1, shield: 1 },
           { id: 'banner', naam: 'Banner', pts: 25, banner: 1 }],
    look: { kind: 'dwarf', height: 1.0 }
  },
  /* a war spear is a lance while he rides and a spear on foot */
  iron_hills_goat_rider: {
    name: 'Iron Hills Goat Rider', side: 'good', pts: 20, base: 25, cavalry: 'warGoat', spear: 1, lance: 1,
    kw: ['Dwarf', 'Iron Hills', 'Cavalry'], stats: [5, 4, 4, 4, 6, 1, 1, 6, 6], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, war spear, sword, War goat',
    heroics: [], rules: ['Devastating Charge (War goat)'], flags: {},
    opts: [{ id: 'mattock', naam: 'Mattock instead of war spear', pts: 0, twoH: 1, mattock: 1, noSpear: 1, noLance: 1 }],
    look: { kind: 'dwarf', height: 1.0 }
  },
  /* ===== the later Kings of Erebor: Army of Erebor and Defenders of Erebor ===== */
  dain_king: {
    name: 'Dáin Ironfoot, King Under the Mountain', side: 'good', hero: 1, unique: 1, pts: 130, base: 25,
    kw: ['Dwarf', 'Erebor', 'Infantry'], stats: [5, 6, 4, 4, 8, 3, 3, 3, 4], mwf: [3, 3, 1],
    melee: { type: '2h', masterForged: 1 }, gear: 'Heavy Dwarf armour, Barazantathûl (a Master-forged two-handed weapon)',
    heroics: ['Heroic Challenge', 'Heroic Resolve', 'Heroic Strength', 'Heroic Strike'],
    rules: ['Fearless', 'Venerable', 'King Under the Mountain (Dáin)'], flags: { fearless: 1, venerable: 1, standFast: 99, standFastKw: 'Erebor' },
    opts: [], look: { kind: 'dwarf', height: 1.0 }
  },
  thorin3: {
    name: 'Thorin III Stonehelm', side: 'good', hero: 1, unique: 1, pts: 110, base: 25, shieldBase: 1,
    kw: ['Dwarf', 'Erebor', 'Infantry'], stats: [5, 6, 4, 4, 9, 3, 2, 4, 5], mwf: [3, 3, 3],
    melee: { type: 'hand' }, gear: 'Heavy Dwarf armour, shield, hand weapon',
    heroics: ['Heroic Defence', 'Heroic Strength', 'Heroic Strike'],
    rules: ['Cool-headed'], flags: { coolHeaded: 5 },
    opts: [], look: { kind: 'dwarf', height: 1.0 }
  }
});
Object.assign(MOUNTS, {
  warGoat: { naam: 'War goat', mv: 8, f: 2, s: 4, d: 5, a: 0, w: 1, c: 7, base: 40, look: 'horse', height: 1.9, flags: { mountain: 1, devastating: 1 } },
  warBoar: { naam: 'War boar', mv: 8, f: 4, s: 4, d: 6, a: 0, w: 2, c: 7, base: 40, look: 'horse', height: 1.9 }
});
Object.assign(RULE_TEXT, {
  'Master of Battle (5+)': ['When an enemy Hero within 6" declares a Heroic Action, roll a D6: on a 5+ he may declare one of the same kind for free, even without Might or the action itself. If it fails he may still declare one he could anyway, paying the Might.', 1],
  'Lord of the Iron Hills': ['Friendly Iron Hills models within 12″ of him pass every Courage Test automatically.', 1],
  'Fiery Temper': ['Once he has killed an enemy, he must Charge an enemy, if possible, whenever he Moves.', 1],
  'Fearsome Charge': ['If he Charges, he has Terror until the end of the turn.', 1],
  'Headbutt': ['When he wins a Duel but does not slay every enemy in the Combat, he picks one on a 25 mm base: on a 5+ it is knocked Prone.', 1],
  'Devastating Charge (War goat)': ['When it Charges, roll a D6 for every enemy of the size of a Man or smaller that it touches: on a 5+ it is Knocked to the Ground. A War goat is also a Mountain Dweller.', 1],
  'Venerable': ['For a Jump, Climb or Leap Test he rolls two D6 and the lowest counts.', 1],
  'King Under the Mountain (Dáin)': ['Dáin’s Stand Fast covers the whole battlefield, and friendly Erebor Dwarf Heroes benefit from it too.', 1],
  'Cool-headed': ['Whenever Thorin declares a Heroic Action, roll a D6: on a 5+ it is free. If an enemy declares a Heroic Action after him, he may change his own into another one.', 1],
  'Dwarven Lords': ['He has the Faction of most Dwarves in his army, and a rule with it: Erebor – Ancient Enemies (Orc), he re-rolls 1s To Wound in Combat against Orcs; Iron Hills – Fearless; Khazad-dûm – throwing weapons.', 1]
});
