/* War Table – Assault on Lothlórien (ASL), a Legacy list. Profiles, points, tiers and rules from Tabletop Admiral (game data 2026.12.28), compared unit by unit.
   Its Orcs are in data-mordor.js and its Moria Goblins in data.js; new here are the Wild Warg Chieftain, the Bat Swarm, the two Mirkwood Spiders,
   the Fell Warg and the Isengard Warg.
   The army rules are in js/game: Cover of Darkness (05, night, tooDark and nightMod; Fighting at Night, Rules Manual p.137) and Ruthless Savagery (12).
   Spider Webs are in 11 (webHit), Silent Hunters in 05 (los), Blinding Swarm in 12 (topF), Packlord in 09 (heroicFor), Swarm in 05 (setProne) and 12. */
Object.assign(MISSILES, { webs: { naam: 'Spider webs', r: 8, s: 0, thrown: 1, web: 1 } });
Object.assign(UNITS, {
  wild_warg_chieftain: {
    name: 'Wild Warg Chieftain', side: 'evil', hero: 1, pts: 80, base: 40,
    kw: ['Warg', 'Angmar', 'Infantry', 'Beast'], stats: [10, 5, 5, 6, 5, 3, 3, 6, 7], mwf: [2, 2, 1],
    melee: { type: 'hand' }, gear: 'Claws and teeth (hand weapon)',
    heroics: ['Heroic March', 'Heroic Strength'], rules: ['Packlord', 'Terror'], flags: { packlord: 1, terror: 1, beast: 1 },
    opts: [], look: { kind: 'wildWarg', height: 1.95 }
  },
  bat_swarm: {
    name: 'Bat Swarm', side: 'evil', pts: 35, base: 40,
    kw: ['Bat', 'Moria', 'Infantry', 'Beast', 'Swarm'], stats: [12, 1, 6, 3, 3, 2, 4, 8, 9], mwf: null,
    melee: { type: 'hand' }, gear: 'Claws and teeth (hand weapon)',
    heroics: [], rules: ['Cave Dweller', 'Fly', 'Blinding Swarm', 'Swarm'], flags: { caveDweller: 1, fly: 1, blindingSwarm: 1, beast: 1 },
    opts: [], look: { kind: 'crebain', height: 1.3 }
  },
  giant_spider: {
    name: 'Mirkwood Giant Spider', side: 'evil', pts: 20, base: 60,
    kw: ['Spider', 'Dol Guldur', 'Infantry', 'Beast'], stats: [10, 2, 5, 5, 3, 2, 2, 7, 8], mwf: null,
    melee: { type: 'hand' }, missile: 'webs', gear: 'Fangs (hand weapon), spider webs',
    heroics: [], rules: ['Poisoned Attacks (Fangs)', 'Swift Movement', 'Terror', 'Spider Webs'], flags: { poisoned: 'all', swift: 1, terror: 1, beast: 1 },
    opts: [], look: { kind: 'mirkwoodSpider', height: 1.3 }
  },
  hunting_spider: {
    name: 'Mirkwood Hunting Spider', side: 'evil', pts: 20, base: 40,
    kw: ['Spider', 'Dol Guldur', 'Infantry', 'Beast'], stats: [10, 3, 6, 5, 3, 2, 2, 8, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Fangs (hand weapon)',
    heroics: [], rules: ['Poisoned Attacks (Fangs)', 'Stalk Unseen', 'Swift Movement', 'Terror', 'Silent Hunters'],
    flags: { poisoned: 'all', stalk: 1, swift: 1, terror: 1, silentHunters: 1, beast: 1 },
    opts: [{ id: 'venom', naam: 'Venom-back', pts: 2, withHero: 'ashrak', onlyIn: ['ASL'],
      up: { rules: ['Poisoned Attacks (Fangs)', 'Stalk Unseen', 'Swift Movement', 'Terror', 'Silent Hunters', 'Venom'], flags: { venom: 1 } } }],
    look: { kind: 'mirkwoodSpider', height: 1 }
  },
  /* the Wargs without a rider */
  fell_warg: {
    name: 'Fell Warg', side: 'evil', pts: 8, base: 40,
    kw: ['Warg', 'Gundabad', 'Infantry', 'Beast'], stats: [10, 3, 6, 4, 4, 1, 1, 8, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Claws and teeth (hand weapon)',
    heroics: [], rules: ['Fell Sight'], flags: { fellSight: 1, beast: 1 },
    opts: [], look: { kind: 'loneWarg', height: 1.2 }
  },
  isengard_warg: {
    name: 'Isengard Warg', side: 'evil', pts: 7, base: 40,
    kw: ['Warg', 'Isengard', 'Infantry', 'Beast'], stats: [10, 3, 6, 4, 4, 1, 1, 8, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Teeth and claws (hand weapon)',
    heroics: [], rules: [], flags: { beast: 1 },
    opts: [], look: { kind: 'loneWarg', height: 1.2 }
  }
});
Object.assign(RULE_TEXT, {
  'Packlord': ['Friendly models may only benefit from this Hero’s Heroic Actions and Stand Fast! if they have the Warg keyword.', 1],
  'Blinding Swarm': ['Enemy models Engaged in Combat with a Bat Swarm halve their Fight Value.', 1],
  'Swarm': ['Can never become Prone or be Trapped.', 1],
  'Poisoned Attacks (Fangs)': ['This model re-rolls To Wound rolls of a natural 1 when it makes Strikes.', 1],
  'Spider Webs': ['Shoots webs as throwing weapons with a range of 8″. A model that is hit is not Wounded but Paralysed, rider and Mount together. A Hero may spend a Fate Point to avoid it.', 1],
  'Silent Hunters': ['Within woodland, or partly hidden by woodland, this model cannot be seen by enemies more than 6″ away.', 1]
});
/* Beast Warriors that only one Hero may bring (unitLegal in js/builder.js): Drúzhag in Moria, Razgush (The Beasts of Mirkwood) in Army of the Great Eye.
   The Isengard Warg may join Drúzhag in every list he is in. */
ARMY.MO.warriors.push('bat_swarm', 'hunting_spider', 'fell_warg', 'isengard_warg');
ARMY.AGE.warriors.push('bat_swarm', 'giant_spider', 'hunting_spider', 'fell_warg');
Object.assign(OPEN_LISTS, { assault_on_lothlo_rien: 'ASL' });
Object.assign(ARMY, {
  ASL: {
    naam: 'Assault on Lothlórien', side: 'evil', night: 1,
    heroes: { muzgur: 'valour', druzhag: 'valour', ashrak: 'valour', mordor_cap: 'fortitude', mordor_shaman: 'fortitude', gob_cap: 'fortitude', gob_shaman: 'fortitude', wild_warg_chieftain: 'fortitude' },
    warriors: ['mordor_orc', 'mordor_warg', 'orc_tracker', 'gob_w', 'prowler', 'warg_marauder', 'bat_swarm', 'giant_spider', 'hunting_spider', 'isengard_warg'],
    regels: [
      ['Cover of Darkness', 'A battle with this army is fought at night, for both sides. Models can only see 12″ and cannot target an enemy further away with shooting, Magical Powers or special abilities. Every shot gains +1 To Wound against a model in the dark. A Siege Engine may shoot further than 12″, but then only hits on a 6. Cave Dwellers see as if it were day, and shots at them do not gain the +1. Models within 6″ of a caster of Blinding Light or of a Dwarven Mirror stand in the light.'],
      ['Ruthless Savagery', 'Friendly Orc and Goblin models gain +1 To Wound with their Strikes against an enemy that is outnumbered in the Combat. Models that only Support do not count for the numbers.'],
      ['Composition', 'Muzgûr must be included and is always the General. At least one unique Goblin Hero (Drúzhag or Ashrak) must be included. Spiders may only join the warband of Drúzhag or Ashrak, and Isengard Wargs only that of Drúzhag. The army may not include more Goblin models than Orc models.']
    ]
  }
});
