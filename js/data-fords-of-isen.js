/* War Table – Fords of Isen (army list). Units, options, Heroic tiers and army rules from Tabletop Admiral (faction "Fords of Isen").
   The units are those of the Kingdom of Rohan (js/data-rohan.js, js/data.js): the same profiles and figures. */
Object.assign(ARMY, {
  FI: {
    naam: 'Fords of Isen', side: 'good',
    heroes: { theodred: 'valour', elfhelm: 'fortitude', grimbold: 'fortitude', cap_rohan: 'fortitude', king_huntsman: 'minor' },
    warriors: ['w_rohan', 'rider_rohan', 'rohan_outrider', 'rohan_guard'],
    regels: [
      ['Protect the Prince', 'Friendly models gain Sworn Protector (Théodred): while Théodred is alive and on the battlefield, they pass every Courage Test.'],
      ['Resolute Rohirrim', 'If your Army is Broken, friendly models gain Dominant (2).'],
      ['The Courage of Elfhelm', 'If Théodred is Engaged in Combat within 6" of Elfhelm, enemy models may not make Strikes against Théodred if there is another model they could make Strikes against instead.'],
      ['Composition', 'Théodred is compulsory and always the General. He always has his shield. Up to half of the warriors may carry throwing spears. The Rohan Royal Guard only join Théodred’s warband.']
    ]
  }
});
ROYAL_GUARD_HEROES.FI = ['theodred'];
UNITS.theodred.mustMount = { FI: ['sh'] };   // compulsory wargear in this list
