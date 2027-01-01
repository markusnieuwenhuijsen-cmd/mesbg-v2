/* War Table – The Black Riders (BR) and Wraiths on Wings (WOW). Lists, Heroic tiers, points and army rules from Tabletop Admiral (game data 2026.12.28), compared
   unit by unit. They have no unit of their own: the Ringwraiths are in data-mordor.js, the 120 point Witch-king (witchking_b) in data-barad-dur.js.
   The army rules are in js/game: Terror in the Night (06, courageBonus), Screech of the Nazgûl, Full Force Charge and Strafing Attack (04, Nazgûl), The Will of Sauron
   (07, willOfEvilEnd), Hunt the Ringbearer (12, huntRingbearer). */
{
  const opt = (uid, id) => UNITS[uid].opts.find(o => o.id === id), must = (uid, key, ids) => { UNITS[uid].mustMount = Object.assign({}, UNITS[uid].mustMount, { [key]: ids }); };
  // The Witch-king: a Horse in The Black Riders, a Fell Beast (armoured for 20 points more) in Wraiths on Wings, where he may also wear the Crown
  opt('witchking_b', 'horse').onlyIn = ['BD', 'BR'];
  UNITS.witchking_b.opts.unshift(...['afb', 'fb'].map(id => Object.assign({}, opt('witchking', id), { onlyIn: ['WOW'] })));
  UNITS.witchking_b.opts.push(Object.assign({}, opt('witchking', 'crown'), { onlyIn: ['WOW'] }));
  must('witchking_b', 'BR', ['horse']); must('witchking_b', 'WOW', ['fb|afb']);
  // A Ringwraith pays 15 points for his Horse in The Black Riders, 20 in the other lists
  opt('wraith_b', 'horse').notIn = ['BR'];
  UNITS.wraith_b.opts.push({ id: 'horse15', naam: 'Horse', pts: 15, mount: 'horse', group: 'a', onlyIn: ['BR'] });
  must('wraith_b', 'BR', ['horse15']);
  for (const id of ['afb', 'fb', 'mblade']) opt('wraith_c', id).onlyIn.push('WOW');
  opt('wraith_c', '2h').notIn = ['WOW'];
  must('wraith_c', 'WOW', ['fb|afb']);
}
Object.assign(OPEN_LISTS, { the_black_riders: 'BR', wraiths_on_wings: 'WOW' });
Object.assign(ARMY, {
  BR: {
    naam: 'The Black Riders', side: 'evil', heroes: { witchking_b: 'legend', wraith_b: 'fortitude' }, warriors: [],
    regels: [
      ['Terror in the Night', 'An enemy model within range of the Harbinger of Evil of two or more friendly Ringwraiths suffers -2 on its Courage Tests instead of -1.'],
      ['Screech of the Nazgûl', 'At the start of his Activation a Ringwraith may choose an enemy within 12" and Line of Sight: it is Transfixed as if the power was Cast on a 6, and may Resist as normal. He then Casts no power in this Activation. One Ringwraith each turn, and each Ringwraith once per game.'],
      ['The Will of Sauron', 'Friendly Ringwraiths do not lose a Will Point for being Engaged in Combat (Will of Evil).'],
      ['Hunt the Ringbearer', 'At the start of the Fight Phase, before other Heroic Actions, one Ringwraith may declare a Heroic Combat for free if he could Charge the Ringbearer should it succeed. It is fought before every other Heroic Combat, and if it succeeds he must Charge the Ringbearer.'],
      ['Composition', 'The Witch-king of Angmar must be included and is always the General. At most nine models: the Witch-king and eight Ringwraiths, all on Horses.']
    ]
  },
  WOW: {
    naam: 'Wraiths on Wings', side: 'evil', heroes: { witchking_b: 'valour', wraith_c: 'fortitude' }, warriors: [],
    regels: [
      ['Full Force Charge', 'The first time a friendly Monster Charges in its Activation, it may inflict one Strength 5 hit on each model it Charged (Cavalry: on rider and Mount). If it is then no longer Engaged, it may go on with its Activation and even Charge again, without this effect.'],
      ['Strafing Attack', 'At the end of a friendly Monster’s Move, if it is not Engaged, it may choose one enemy that is not Engaged and lies in the direct path between where it began and finished its Move: a Strength 5 hit (Cavalry: on rider and Mount), and if it survives it is knocked Prone.'],
      ['Composition', 'At most nine models: the Witch-king of Angmar and eight Ringwraiths, all on Fell Beasts.']
    ]
  }
});
