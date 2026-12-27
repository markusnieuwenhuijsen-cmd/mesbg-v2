/* The siege units of Assault Upon Helm's Deep: sculpted GLB files in models/helms-deep/ (sources in models/helms-deep/SOURCES.md). See figmodel.js. */
(function () {
  const one = f => ({ far: 'models/' + f + '.glb', close: 'models/' + f + '.glb' });
  FigFiles.add({
    isengard_ballista: { hero: one('helms-deep/uruk_siege_veteran') },
    uruk_ballista: { sword: one('helms-deep/ballista') },
    uruk_siege_crew: { sword: one('helms-deep/uruk_siege_crew') },
    demo_warrior: { sword: one('isengard/uruk_warrior_shield') },
    demo_berserker: { sword: one('helms-deep/berserker_torch') },
    demo_charge: { sword: one('helms-deep/demolition_charge') }
  });
})();
