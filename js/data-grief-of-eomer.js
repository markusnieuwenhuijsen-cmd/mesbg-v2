/* War Table – The Grief of Éomer (army list). Units, options, Heroic tiers and army rules from Tabletop Admiral (faction "The Grief of Eomer").
   Every unit is shared with other lists (Kingdom of Rohan, Men of the West, Minas Tirith): the same profiles and figures. New are the
   armoured horses of Dol Amroth, which Tabletop Admiral allows in this list and not in Men of the West. */
Object.assign(ARMY, {
  GE: {
    naam: 'The Grief of Éomer', side: 'good',
    heroes: { eomer: 'legend', imrahil: 'legend', hurin: 'valour', cap_da: 'fortitude', cap_mt: 'fortitude', cap_rohan: 'fortitude' },
    warriors: ['rider_rohan', 'w_rohan', 'knight_da', 'maa_da', 'knight_mt', 'w_mt'],
    regels: [
      ['Éomer’s Wrath', 'Éomer always has the effects of The Price of Grief: he re-rolls failed To Wound rolls in Strikes and must Charge an enemy, if possible, when he Moves. He has +1 Fight on a turn in which he Charges.'],
      ['Fear no enemy', 'Éomer is Fearless. Friendly Rohan models that can see him pass every Courage Test.'],
      ['Ride of Dol Amroth', 'Friendly Gondor models re-roll To Wound rolls of a natural 1 in Strikes on a turn in which they Charge.'],
      ['Composition', 'Éomer is compulsory and always the General. Rohan Warriors only join a Rohan Hero, Gondor Warriors only a Gondor Hero.']
    ]
  }
});
UNITS.cap_rohan.opts.find(o => o.id === 'horse').onlyIn.push('GE');
const DA_HORSE = { id: 'ahorse', naam: 'Armoured horse and lance', pts: 30, mount: 'armouredHorse', lance: 1, onlyIn: ['GE'] };
UNITS.imrahil.opts.push(Object.assign({}, DA_HORSE));
UNITS.cap_da.opts.push(Object.assign({}, DA_HORSE));
UNITS.knight_da.opts.push(Object.assign({}, DA_HORSE, { pts: 9 }),
  { id: 'ahorsebanner', naam: 'Armoured horse and banner', pts: 33, mount: 'armouredHorse', banner: 1, onlyIn: ['GE'] },
  { id: 'ahorsehorn', naam: 'Armoured horse and war horn', pts: 33, mount: 'armouredHorse', horn: 1, onlyIn: ['GE'] });
