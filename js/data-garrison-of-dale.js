/* War Table – Garrison of Dale (GD). List, Heroic tiers and army rules from Tabletop Admiral (game data 2026.12.18), compared unit by unit. It has no unit of
   its own: Girion, the Men of Dale and the Windlance are in data-dale.js.
   The army rules are in js/game: Shoot 3+ (02, S), Fearless (02, flag), +1 Courage (06, courageBonus), defendsDale and dragonBane (06), and for the Windlance doSiegeShot (08). */
Object.assign(OPEN_LISTS, { garrison_of_dale: 'GD' });
Object.assign(ARMY, {
  GD: {
    naam: 'Garrison of Dale', side: 'good',
    heroes: { girion: 'legend', dale_captain: 'fortitude', windlance: 'minor' },
    warriors: ['dale_warrior', 'dale_knight'],
    regels: [
      ['“Girion, lord of the city, rallied his bowmen to fire upon the beast”', 'Friendly Dale models have a Shoot Value of 3+.'],
      ['Bring down the Dragon', 'Friendly Dale models apply Hatred (Dragon) to their shooting too: +1 To Wound against Dragons. They may re-roll failed To Hit rolls when they shoot at a Monster.'],
      ['Girion’s Last Stand', 'Girion is Fearless. Friendly Dale models that can see Girion have +1 on their Courage Tests.'],
      ['Defenders of Dale', 'Friendly Dale models in their own deployment zone, or within 6″ of a friendly Windlance, have +1 To Wound when making Strikes.'],
      ['Composition', 'Must include Girion, who is always the General.']
    ]
  }
});
