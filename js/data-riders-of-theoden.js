/* War Table – Riders of Théoden (army list). Units, options, Heroic tiers and army rules from Tabletop Admiral (faction "Riders of Theoden").
   The units are those of the Kingdom of Rohan (js/data-rohan.js, js/data.js): the same profiles and figures. */
Object.assign(ARMY, {
  RT: {
    naam: 'Riders of Théoden', side: 'good',
    heroes: { theoden: 'legend', eomer: 'valour', eowyn: 'fortitude', deorwine: 'fortitude', elfhelm: 'fortitude', gamling: 'fortitude', cap_rohan: 'fortitude' },
    warriors: ['rider_rohan', 'rohan_guard'],
    regels: [
      ['“Ride for ruin and the world’s ending”', 'Friendly Rohan Cavalry gain +1 Strength on a turn in which they Charge.'],
      ['“Death!”', 'Once per game, at the start of a Fight Phase, while Théoden is alive and on the battlefield: each friendly Rohan Hero within 12" of Théoden may declare a free Heroic Combat or a free Heroic Strike (if able).'],
      ['“Forth Eorlingas!”', 'Friendly Cavalry Warriors within 3" of Théoden or Éomer gain Dominant (2).'],
      ['Composition', 'Théoden is compulsory and always the General. He has heavy armour, a shield and Snowmane with armour; Éomer has a shield and Firefoot with armour; Éowyn has armour, a horse and Merry; Gamling and Captains of Rohan ride a horse. The Rohan Royal Guard are always mounted and only join Théoden, Éomer, Déorwine or Gamling. Riders of Rohan do not count towards the Bow Limit.']
    ]
  }
});
/* Merry rides with Éowyn as a Passenger (game.js, Passengers) */
UNITS.eowyn.opts.push({ id: 'merry', naam: 'Merry', pts: 25, merry: 1, needs: 'horse', onlyIn: ['RT'] });
/* compulsory wargear in this list, and the options that belong to other lists */
const mustRT = (uid, ids) => { UNITS[uid].mustMount = Object.assign({}, UNITS[uid].mustMount, { RT: ids }); };
mustRT('theoden', ['snow', 'heavy', 'sh']); mustRT('eomer', ['ffa', 'sh']); mustRT('eowyn', ['horse', 'arm', 'merry']); mustRT('gamling', ['horse']); mustRT('cap_rohan', ['horse']);
ROYAL_GUARD_HEROES.RT = ['theoden', 'eomer', 'deorwine', 'gamling'];
UNITS.rohan_guard.mustIn = ['RT'];   // always mounted here
UNITS.rohan_guard.opts.find(o => o.id === 'ts').onlyIn = ['KR', 'FI'];
UNITS.theoden.opts.find(o => o.id === 'snow2').onlyIn = ['KR'];
Object.assign(RULE_TEXT, { 'Merry': ['Merry rides as a Passenger on Éowyn’s horse. While he does, Éowyn is Resistant to Magic, has 3 Attacks and may spend his Might, Will and Fate. He counts as a model of his own.', 1] });
