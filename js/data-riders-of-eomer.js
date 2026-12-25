/* War Table – Riders of Éomer (army list). Units, options, Heroic tiers and army rules from Tabletop Admiral (faction "Riders of Eomer").
   The units are those of the Kingdom of Rohan (js/data-rohan.js, js/data.js) and Gandalf the White: the same profiles and figures. */
Object.assign(ARMY, {
  RE: {
    naam: 'Riders of Éomer', side: 'good',
    heroes: { eomer: 'legend', gandalf_white: 'valour', erkenbrand: 'fortitude', cap_rohan: 'fortitude' },
    warriors: ['rider_rohan'],
    regels: [
      ['Look to the Sun', 'Once per game, at the start of a friendly Activation Phase, while Gandalf is alive and on the battlefield: until the end of the turn, enemy models Engaged in Combat with friendly Cavalry that Charged that turn, or Supporting such a Combat, suffer -1 to their Duel Roll.'],
      ['“Ride for ruin and the world’s ending”', 'Friendly Rohan Cavalry gain +1 Strength on a turn in which they Charge.'],
      ['“To the King!”', 'Éomer may declare a Heroic Combat each turn for free.'],
      ['Composition', 'Éomer is compulsory and always the General. Éomer rides Firefoot with armour and has a shield, Gandalf rides Shadowfax and Captains of Rohan ride a horse. Riders of Rohan do not count towards the Bow Limit.']
    ]
  }
});
/* compulsory wargear in this list, and the options that belong to other lists */
UNITS.eomer.mustMount = { RE: ['ffa', 'sh'] };
UNITS.gandalf_white.mustMount = { RE: ['sfax'] };
UNITS.cap_rohan.mustMount = { RE: ['horse'] };
