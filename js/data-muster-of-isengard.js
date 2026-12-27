/* War Table – Muster of Isengard (MI): only a list. The armoured Uruk-hai are in js/data-isengard.js, the other units in js/data.js.
   Checked against Tabletop Admiral (game data 2026.12.23). The army rules: breakAt (js/game/07, brokenNow), Isengard Unleashed (js/game/04, unleashed and
   captainStrike), "There will be no dawn for Men" (js/game/02, hatredOf). Saruman's Voice and Serve the White Wizard belong to the White Hand, not to this list. */
Object.assign(OPEN_LISTS, { muster_of_isengard: 'MI' });
Object.assign(ARMY, {
  MI: {
    naam: 'Muster of Isengard', side: 'evil', breakAt: .66,
    heroes: { saruman: 'legend', uruk_captain: 'fortitude', scout_cap: 'fortitude', vrasku: 'fortitude', uruk_shaman: 'minor', uruk_drummer: 'independent', grima: 'independent' },
    warriors: ['uruk_warrior', 'uruk_berserker', 'uruk_scout', 'feral', 'troll'],
    regels: [
      ['“You do not know pain, you do not know fear”', 'The Break Point of this army is 66% rather than 50%.'],
      ['Isengard Unleashed', 'During the first turn of the game each friendly Uruk-hai Hero may declare a Heroic March for free. Uruk-hai Captains gain Heroic Strike.'],
      ['“There will be no dawn for Men”', 'Friendly Uruk-hai models gain Hatred (Man): +1 To Wound when making Strikes against Man models.'],
      ['Composition', 'The army must include Saruman, who is always its General.']
    ]
  }
});
