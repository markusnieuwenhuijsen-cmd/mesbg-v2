/* War Table – Army of Dunland (DUN), a Legacy list. List, Heroic tiers, profiles and army rules from Tabletop Admiral (game data 2026.12.23), compared unit by unit.
   Its own unit is the Dunlending Huscarl, who also serves in the Army of the White Hand. The other nine are in data.js.
   The rules are in js/game: "Death to the Forgoil!" (02, hatredOf), Dunlending Pride (02, flag 'standard'), Dunlending War Cry (09, dunlendingWarCry; warCry in 02),
   Favour of the War Chief (12, warChiefFavour), Bodyguard (06, guardedHero). Who may lead Huscarls is unitLegal in js/builder.js. */
Object.assign(OPEN_LISTS, { army_of_dunland: 'DUN' });
Object.assign(UNITS, {
  dun_huscarl: {
    name: 'Dunlending Huscarl', side: 'evil', pts: 11, base: 25, legacy: 1, spear: 1,
    kw: ['Man', 'Dunland', 'Infantry', 'Elite'], stats: [6, 3, 4, 4, 5, 1, 1, 7, 7], mwf: null,
    melee: { type: 'hah' }, gear: 'Heavy armour, hand weapon, Dunlending War Axe', rules: ['Bodyguard', 'Favour of the War Chief', 'Dunlending War Axe'],
    flags: { bodyguard: 1, warChiefFavour: 1 },
    opts: [], look: { kind: 'man', style: 'dunlending', height: 1.3 }
  }
});
for (const uid of ['thrydan', 'frida', 'gorulf']) UNITS[uid].flags.leaderHuscarl = 1;
UNITS.thrydan.flags.warCry = 12;
ARMY.WH.warriors.splice(ARMY.WH.warriors.indexOf('dun_war'), 0, 'dun_huscarl');
Object.assign(ARMY, {
  DUN: {
    naam: 'Army of Dunland', side: 'evil',
    heroes: { thrydan: 'valour', oathmaker: 'fortitude', dun_chief: 'fortitude', frida: 'fortitude', gorulf: 'fortitude' },
    warriors: ['dun_huscarl', 'dun_war', 'dun_horse', 'wildman', 'crebain'],
    regels: [
      ['“Death to the Forgoil!”', 'Friendly Dunland models have Hatred (Rohan): +1 To Wound when making Strikes against Rohan models.'],
      ['Dunlending Pride', 'Friendly banners have a range of 6" rather than 3".'],
      ['Dunlending War Cry', 'Once per game, at the start of a Fight Phase, while Thrydan is alive and on the battlefield: until the end of the turn, friendly Dunland models within 12" of him gain +1 To Wound when making Strikes.'],
      ['Composition', 'Thrydan Wolfsbane must be included and is always the General. Dunlending Huscarls only join the warband of Thrydan, Frída or Gorûlf.']
    ]
  }
});
Object.assign(RULE_TEXT, {
  'Leader (Dunlending Huscarl)': ['May include Dunlending Huscarls in his or her Warband.', 1],
  'Favour of the War Chief': ['While Supporting a Combat within 3" of a friendly Dunland Hero: +1 Fight for that Combat.', 1],
  'Dunlending War Axe': ['Used as a spear or as a two-handed weapon.', 1]
});
