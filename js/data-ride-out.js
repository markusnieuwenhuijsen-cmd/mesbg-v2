/* War Table – Ride Out (army list). Units, options, Heroic tiers and army rules from Tabletop Admiral (faction "Ride Out").
   The units are those of the Kingdom of Rohan (js/data-rohan.js, js/data.js) and The Fellowship (js/data-fellowship.js): the same profiles and figures. */
Object.assign(ARMY, {
  RO: {
    naam: 'Ride Out', side: 'good',
    heroes: { theoden: 'legend', aragorn_strider: 'valour', legolas: 'valour', gamling: 'fortitude', cap_rohan: 'fortitude' },
    warriors: ['rider_rohan', 'rohan_guard'],
    regels: [
      ['“Now for wrath, now for ruin, and the red dawn”', 'When a friendly Cavalry model Moves, it must Charge if able. On a turn in which it Charges, it gains +1 Strength and may re-roll any 1s of its Duel Roll.'],
      ['“The horn of Helm Hammerhand shall sound in the deep; one last time”', 'Once per game, at the start of any Move Phase: until the end of the turn, friendly Cavalry gain Terror.'],
      ['“For Death and Glory”', 'Friendly models are Fearless.'],
      ['Composition', 'Théoden is compulsory and always the General. He has heavy armour, a shield and Snowmane with armour. Aragorn has armour and Brego, Legolas armour and a horse; everyone else is mounted too. The Rohan Royal Guard only join Théoden or Gamling. Riders of Rohan do not count towards the Bow Limit.']
    ]
  }
});
/* compulsory wargear in this list, and the options that belong to other lists */
const mustRO = (uid, ids) => { UNITS[uid].mustMount = Object.assign({}, UNITS[uid].mustMount, { RO: ids }); };
mustRO('theoden', ['snow', 'heavy', 'sh']); mustRO('aragorn_strider', ['arm', 'brego']); mustRO('legolas', ['arm', 'horse']); mustRO('gamling', ['horse']); mustRO('cap_rohan', ['horse']);
ROYAL_GUARD_HEROES.RO = ['theoden', 'gamling'];
UNITS.rohan_guard.mustIn = UNITS.rohan_guard.mustIn.concat('RO');
for (const id of ['snow', 'heavy', 'sh']) UNITS.theoden.opts.find(o => o.id === id).onlyIn = ['KR', 'RT', 'RO'];
UNITS.gamling.opts.find(o => o.id === 'standard').onlyIn = ['KR', 'RT', 'RO'];
