/* War Table – Defenders of Erebor (DE). List, Heroic tiers and army rules from Tabletop Admiral (game data 2026.12.18). It has no unit of its own: the Men of
   Dale are in data-dale.js, the Lords of Erebor and the Iron Hills in data-dwarves.js, the Champions of Erebor in data-champions.js.
   The army rules are in js/game: ironToErebor and Royal Bloodlines (02), royalBonds and longstanding (12). */
Object.assign(OPEN_LISTS, { defenders_of_erebor: 'DE' });
Object.assign(ARMY, {
  DE: {
    naam: 'Defenders of Erebor', side: 'good',
    heroes: { dain_king: 'legend', brand: 'legend', thorin3: 'valour', bard2: 'valour', dwalin_ch: 'valour', gloin_ch: 'fortitude', nori_ch: 'fortitude', dori_ch: 'fortitude',
      bifur_ch: 'fortitude', bofur_ch: 'fortitude', iron_hills_captain: 'fortitude', dale_captain: 'fortitude' },
    warriors: ['iron_hills_warrior', 'iron_hills_goat_rider', 'dale_warrior', 'dale_knight'],
    regels: [
      ['Long-standing Alliance', 'Friendly Dale models within 1″ of a friendly Erebor model, and friendly Erebor models within 1″ of a friendly Dale model, may re-roll To Wound rolls of a natural 1 when making Strikes.'],
      ['A Bond Forged in War', 'At the start of the Fight Phase, if Dáin or Brand would be Trapped, the other may declare a Heroic Combat for free, unless they are in the same Combat. If it succeeds he must Move to join the other’s Combat, or as close to him as possible.'],
      ['The Heirs to the Kingdoms', 'The same for Thorin and Bard.'],
      ['Royal Bloodlines', 'Friendly models treat each of Dáin, Thorin, Brand and Bard as a banner.'],
      ['Composition', 'At least one Unique Erebor Hero and one Unique Dale Hero. Erebor Warriors join the warband of an Erebor Hero, Dale Warriors that of a Dale Hero. Models of the Iron Hills count as Erebor.']
    ]
  }
});
