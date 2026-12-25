/* War Table – Breaking of the Fellowship (army list). Units, options, Heroic tiers and army rules from Tabletop Admiral (faction "Breaking of the Fellowship").
   The units are those of The Fellowship (js/data-fellowship.js) and Lothlórien (js/data.js): the same profiles and figures. */
Object.assign(ARMY, {
  BF: {
    naam: 'Breaking of the Fellowship', side: 'good',
    heroes: { aragorn_strider: 'legend', haldir: 'valour' },
    // the other Heroes only join Aragorn's Warband; their Heroic tiers are those of The Fellowship
    tiers: { gimli: 'valour', legolas: 'valour', boromir: 'valour', frodo: 'fortitude', sam: 'fortitude', merry_fp: 'independent', pippin_fp: 'independent' },
    warriors: ['frodo', 'sam', 'merry_fp', 'pippin_fp', 'legolas', 'gimli', 'boromir', 'lor_w'],
    regels: [
      ['Gifts of Galadriel', 'Frodo has the Light of Eärendil: at the start of his Activation he rolls a D6, and on a 3+ he counts as having cast Blinding Light. Sam has an Elven rope: every Climb, Leap or Jump Test counts as a 6. Merry and Pippin have Daggers of the Noldorin: Elven hand weapons that re-roll failed To Wound rolls in Strikes. Aragorn has an Elven dagger: an Elven hand weapon with Uruk-haibane. Legolas has the Bow of the Galadhrim: within 3" of a friendly Lothlórien model he re-rolls failed To Hit rolls. Gimli has Galadriel’s locks: three times per game he may re-roll one dice of a Duel Roll. Boromir has the golden belt: Woodland Creature.'],
      ['“You have my sword”', 'So long as Frodo is alive and on the battlefield, friendly Fellowship models gain Fearless. This army can never be considered Broken whilst Frodo is alive.'],
      ['Blessing of Galadriel', 'Friendly models count as being under the effects of Fortify Spirit: one free dice in every Resist Test, even without Will Points.'],
      ['Shielded from Unfriendly Eyes', 'Friendly Hero models gain an Elven cloak for free.'],
      ['Composition', 'Aragorn is compulsory and always the General. All Fellowship models join his Warband. Lothlórien Warriors only join Haldir.']
    ]
  }
});
/* options in this list; a follower makes one equipment choice, so Frodo's two options together are a choice of their own */
UNITS.aragorn_strider.opts.find(o => o.id === 'bow').onlyIn.push('BF');
UNITS.frodo.opts.push({ id: 'stingmithril', naam: 'Sting and Mithril Coat', pts: 20, sting: 1, mithril: 1, armour: 3, onlyIn: ['BF'] });
UNITS.boromir.opts.find(o => o.id === 'horse').onlyIn = ['FP'];
for (const id of ['harm', 'cloak']) UNITS.haldir.opts.find(o => o.id === id).onlyIn = ['LL'];
