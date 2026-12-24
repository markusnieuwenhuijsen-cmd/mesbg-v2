/* War Table – Kingdom of Rohan (data only, step 1). Profiles, points, options, Heroic tiers and special-rule names
   from Tabletop Admiral (game data 2026.12.23.00, faction "Kingdom of Rohan"). Rule texts are TTA's own definitions.
   Not yet registered in UNITS or OPEN_LISTS: the army stays closed until its rules are built and tested.
   Stats are [Move, Fight, Shoot, Strength, Defence, Attacks, Wounds, Courage, Intelligence]; mwf = [Might, Will, Fate]. */

const ROHAN_UNITS = {
  erkenbrand: { name: 'Erkenbrand, Captain of Rohan', side: 'good', hero: 1, unique: 1, pts: 90, base: 25, legacy: 1, pending: 'Volgt nog: TTA geeft geen tekst voor Horn of the Hammerhand (Erkenbrand)',
    kw: ['Man', 'Hero', 'Cavalry', 'Unique'], stats: [6, 5, 4, 4, 7, 2, 2, 6, 6], mwf: [2, 2, 2],
    gear: 'Heavy armour, hand weapon, shield, horse, Horn of the Hammerhand',
    heroicTier: 'Hero of Fortitude', heroics: ['Heroic March', 'Heroic Strength'],
    rules: ['Expert Rider', 'Horse Lord', 'Horn of the Hammerhand (Erkenbrand)'], opts: [] },
  king_huntsman: { name: "King's Huntsman", side: 'good', hero: 1, unique: 0, pts: 55, base: 25, legacy: 1,
    kw: ['Man', 'Hero', 'Infantry'], stats: [6, 3, 3, 4, 5, 1, 2, 6, 6], mwf: [2, 1, 1],
    gear: 'Armour, hand weapon, longbow', heroicTier: 'Minor Hero', heroics: ['Heroic Accuracy'],
    rules: ['Sharpshooter', 'Master Archer'], opts: [] },
  grimbold: { name: 'Grimbold of Grimslade', side: 'good', hero: 1, unique: 1, pts: 65, base: 25, legacy: 1,
    kw: ['Man', 'Hero', 'Infantry', 'Unique'], stats: [6, 5, 4, 4, 5, 2, 2, 6, 6], mwf: [2, 2, 1],
    gear: 'Armour, two-handed weapon', heroicTier: 'Hero of Fortitude', heroics: ['Heroic Strength'],
    rules: ['Mighty Blow'], opts: [] },
  deorwine: { name: "Déorwine, Chief of the King's Knights", side: 'good', hero: 1, unique: 1, pts: 70, base: 25,
    kw: ['Man', 'Hero', 'Infantry', 'Unique'], stats: [6, 5, 4, 4, 7, 2, 2, 6, 6], mwf: [2, 2, 2],
    gear: 'Heavy armour, shield, hand weapon', heroicTier: 'Hero of Fortitude', heroics: ['Heroic March', 'Heroic Strike'],
    rules: ['Expert Rider', 'Horse Lord', 'Leader (Rohan Royal Guard)', 'Sworn Protector (Théoden)', 'For Théoden!'],
    opts: [{ name: 'Horse', pts: 20 }] },
  elfhelm: { name: 'Elfhelm, Captain of Rohan', side: 'good', hero: 1, unique: 1, pts: 60, base: 25,
    kw: ['Man', 'Hero', 'Infantry', 'Unique'], stats: [6, 4, 3, 4, 6, 3, 2, 6, 6], mwf: [2, 1, 2],
    gear: 'Armour, shield, hand weapon, throwing spears', heroicTier: 'Hero of Fortitude', heroics: ['Heroic Accuracy', 'Heroic Defence', 'Heroic March'],
    rules: ['Expert Rider', 'Horse Lord', 'Pinpoint Accuracy'], opts: [{ name: 'Horse', pts: 20 }] },
  theoden: { name: 'Théoden, King of Rohan', side: 'good', hero: 1, unique: 1, pts: 75, base: 25,
    kw: ['Man', 'Hero', 'Infantry', 'Unique'], stats: [6, 5, 4, 4, 5, 2, 2, 5, 5], mwf: [3, 3, 1],
    gear: 'Armour, Herugrim', heroicTier: 'Hero of Legend', heroics: ['Heroic Challenge', 'Heroic March', 'Heroic Strike'],
    rules: ['Expert Rider', 'Horse Lord', 'Leader (Rohan Royal Guard)', 'Forth, and Fear no Darkness', 'The will of men is easily corrupted'],
    opts: [
      { name: 'Snowmane with Armour', pts: 25, choose: 'a', availableIn: ['Kingdom of Rohan'] },
      { name: 'Snowmane', pts: 20, choose: 'a', availableIn: ['Kingdom of Rohan'] },
      { name: 'Exchange armour for heavy armour', pts: 5, availableIn: ['Kingdom of Rohan'] },
      { name: 'Shield', pts: 5, availableIn: ['Kingdom of Rohan'] }
    ] },
  theodred: { name: 'Théodred, Prince of Rohan', side: 'good', hero: 1, unique: 1, pts: 85, base: 25,
    kw: ['Man', 'Hero', 'Infantry', 'Unique'], stats: [6, 6, 4, 4, 6, 3, 2, 5, 6], mwf: [3, 3, 1],
    gear: 'Heavy armour, hand weapon', heroicTier: 'Hero of Valour', heroics: ['Heroic Strike', 'Heroic Challenge'],
    rules: ['Expert Rider', 'Horse Lord', 'Leader (Rohan Royal Guard)', 'Reckless Charge'],
    opts: [{ name: 'Brego', pts: 20 }, { name: 'Shield', pts: 5, availableIn: ['Kingdom of Rohan'] }] },
  eomer: { name: 'Éomer, Marshal of the Riddermark', side: 'good', hero: 1, unique: 1, pts: 110, base: 25,
    kw: ['Man', 'Hero', 'Infantry', 'Unique'], stats: [6, 6, 4, 4, 6, 3, 3, 4, 5], mwf: [3, 3, 3],
    gear: 'Heavy armour, Guthwine', heroicTier: 'Hero of Valour', heroics: ['Heroic Strength', 'Heroic Strike'],
    rules: ['Expert Rider', 'Horse Lord', 'Leader (Rohan Royal Guard)', 'The Price of Grief'],
    opts: [{ name: 'Firefoot with armour', pts: 25, choose: 'a' }, { name: 'Firefoot', pts: 20, choose: 'a', availableIn: ['Kingdom of Rohan'] },
           { name: 'Shield', pts: 5 }, { name: 'Throwing spears', pts: 5 }] },
  eowyn: { name: 'Éowyn, Shieldmaiden of Rohan', side: 'good', hero: 1, unique: 1, pts: 60, base: 25, pending: 'Volgt nog: TTA geeft geen tekst voor I shall kill you if you touch him',
    kw: ['Man', 'Hero', 'Infantry', 'Unique'], stats: [6, 5, 4, 4, 4, 2, 2, 4, 5], mwf: [2, 2, 3],
    gear: 'Hand weapon', heroicTier: 'Minor Hero', heroics: ['Heroic Defence', 'Heroic Resolve', 'Heroic Strike'],
    rules: ['Expert Rider', 'Horse Lord', 'I shall kill you if you touch him'],
    opts: [{ name: 'Horse', pts: 20 }, { name: 'Armour', pts: 5 }, { name: 'Shield', pts: 5 }, { name: 'Throwing spears', pts: 5 }] },
  gamling: { name: 'Gamling, Captain of Rohan', side: 'good', hero: 1, unique: 1, pts: 55, base: 25,
    kw: ['Man', 'Hero', 'Infantry', 'Unique'], stats: [6, 5, 4, 4, 6, 2, 2, 6, 5], mwf: [2, 1, 1],
    gear: 'Heavy armour, hand weapon', heroicTier: 'Hero of Fortitude', heroics: ['Heroic Defence', 'Heroic March'],
    rules: ['Expert Rider', 'Horse Lord', 'Leader (Rohan Royal Guard)', 'Sworn Protector (Theoden)'],
    opts: [{ name: 'Royal Standard of Rohan', pts: 40 }, { name: 'Horse', pts: 20 }] },
  hama: { name: 'Hama, Captain of Rohan', side: 'good', hero: 1, unique: 1, pts: 60, base: 25,
    kw: ['Man', 'Hero', 'Infantry', 'Unique'], stats: [6, 5, 4, 4, 6, 2, 2, 6, 6], mwf: [2, 1, 1],
    gear: 'Heavy armour, hand weapon', heroicTier: 'Hero of Fortitude', heroics: ['Heroic Defence'],
    rules: ['Leader (Rohan Royal Guard)', 'Sworn Protector (Theoden)', 'Doorward of Meduseld'], opts: [] },
  captain_rohan: { name: 'Captain of Rohan', side: 'good', hero: 1, pts: 45, base: 25,
    kw: ['Man', 'Hero', 'Infantry'], stats: [6, 4, 4, 4, 5, 2, 2, 6, 6], mwf: [2, 1, 1],
    gear: 'Armour, hand weapon', heroicTier: 'Hero of Fortitude', heroics: ['Heroic March'],
    rules: ['Expert Rider', 'Horse Lord'],
    opts: [{ name: 'Horse', pts: 20 }, { name: 'Exchange armour for heavy armour', pts: 5 }, { name: 'Shield', pts: 5 }] }
};

const ROHAN_WARRIORS = {
  rohan_outrider: { name: 'Rohan Outrider', side: 'good', pts: 8, base: 25, legacy: 1,
    kw: ['Man', 'Warrior', 'Infantry'], stats: [6, 3, 3, 3, 4, 1, 1, 7, 6],
    gear: 'Armour, hand weapon, bow', rules: ['Expert Rider', 'Vanguard'], opts: [{ name: 'Horse', pts: 5 }] },
  warrior_rohan: { name: 'Warrior of Rohan', side: 'good', pts: 6, base: 25,
    kw: ['Man', 'Warrior', 'Infantry'], stats: [6, 3, 4, 3, 4, 1, 1, 7, 6],
    gear: 'Armour, hand weapon', rules: ['Spear Mastery'],
    opts: [{ name: 'War horn, shield, and throwing spears', pts: 28, choose: 'a' }, { name: 'Banner', pts: 25, choose: 'a' },
           { name: 'Shield and throwing spears', pts: 3, choose: 'a' }, { name: 'Bow', pts: 1, choose: 'a' }, { name: 'Shield', pts: 1, choose: 'a' }] },
  rider_rohan: { name: 'Rider of Rohan', side: 'good', pts: 14, base: 25,
    kw: ['Man', 'Warrior', 'Cavalry'], stats: [6, 3, 4, 3, 5, 1, 1, 7, 6],
    gear: 'Armour, shield, hand weapon, bow, horse', rules: ['Expert Rider', 'Spear Mastery', 'Arise, Riders of Rohan!'],
    opts: [{ name: 'Banner', pts: 25, choose: 'a' }, { name: 'Throwing spears', pts: 2, choose: 'a' }] }
};

/* Registration (not open yet: OPEN_LISTS has no KR, so the builder does not offer the army).
   Only units that already have a figure are registered here: Éomer, Captain of Rohan and Warrior of Rohan (Men of the West
   units, reused). The other Rohan heroes and the Rider and Outrider warriors wait for their models (see ROHAN_UNITS). */
Object.assign(ARMY, {
  KR: {
    naam: 'Kingdom of Rohan', side: 'good',
    heroes: { eomer: 'valour', cap_rohan: 'fortitude' },
    warriors: ['w_rohan'],
    regels: [
      ['“Ride for ruin and the world’s ending”', 'Friendly Rohan Cavalry gain +1 Strength on a turn in which they Charge. (Not built yet.)'],
      ['Home of the Horse Lords', 'When rolling for their Horse Lord special rule, friendly models pass on a natural 5+ rather than a 6. (Not built yet.)'],
      ['Composition', 'Riders of Rohan do not count towards the Bow Limit. (Not built yet.)']
    ]
  }
});
