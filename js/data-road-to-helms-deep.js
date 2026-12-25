/* War Table – Road to Helm's Deep (army list). Units, options, Heroic tiers and army rules from Tabletop Admiral (faction "Road to Helm's Deep").
   The units are those of the Kingdom of Rohan (js/data-rohan.js, js/data.js) and The Fellowship (js/data-fellowship.js): the same profiles and figures. */
Object.assign(ARMY, {
  RH: {
    naam: 'Road to Helm’s Deep', side: 'good',
    heroes: { theoden: 'legend', aragorn_strider: 'valour', legolas: 'valour', gimli: 'valour', gamling: 'fortitude', hama: 'fortitude', cap_rohan: 'fortitude' },
    warriors: ['rohan_outrider', 'rider_rohan', 'rohan_guard'],
    regels: [
      ['“Ride for ruin and the world’s ending”', 'Friendly Rohan Cavalry gain +1 Strength on a turn in which they Charge.'],
      ['Legolas & Gimli', 'If your army contains both, Gimli starts the game as a Passenger on Legolas’ horse. While he rides, Legolas has 3 Attacks and may use Gimli’s Might, Will and Fate, though not his Might to improve To Hit, To Wound or In The Way Tests of a shot. If Gimli gets down during Legolas’ Move, he may Activate as normal once Legolas has finished.'],
      ['Back on your horses', 'At the end of the Move of a friendly Infantry Hero (not Gimli), a friendly Cavalry Warrior in base contact who is not Engaged in Combat may give him his horse. They change places; the Hero counts as riding a standard horse.'],
      ['Composition', 'Théoden is compulsory and always the General; he rides Snowmane. Aragorn has a bow and Brego; Legolas, Gamling, Captains of Rohan, Rohan Outriders and the Rohan Royal Guard are mounted. The Royal Guard only join Théoden, Gamling or Háma. Riders of Rohan do not count towards the Bow Limit.']
    ]
  }
});
/* compulsory wargear in this list, and the options that belong to other lists */
const mustRH = (uid, ids) => { UNITS[uid].mustMount = Object.assign({}, UNITS[uid].mustMount, { RH: ids }); };
mustRH('theoden', ['snow2']); mustRH('aragorn_strider', ['bow', 'brego']); mustRH('legolas', ['horse']); mustRH('gamling', ['horse']); mustRH('cap_rohan', ['horse']);
ROYAL_GUARD_HEROES.RH = ['theoden', 'gamling', 'hama'];
UNITS.rohan_guard.mustIn = UNITS.rohan_guard.mustIn.concat('RH'); UNITS.rohan_outrider.mustIn = ['RH'];
UNITS.theoden.opts.find(o => o.id === 'snow2').onlyIn = ['KR', 'RH'];
for (const id of ['snow', 'heavy', 'sh']) UNITS.theoden.opts.find(o => o.id === id).onlyIn = ['KR', 'RT'];
UNITS.gamling.opts.find(o => o.id === 'standard').onlyIn = ['KR', 'RT'];
