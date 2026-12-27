/* The armoured Uruk-hai of Isengard, which several lists share: sculpted GLB files in models/isengard/ (sources in models/isengard/SOURCES.md). See figmodel.js. */
(function () {
  const one = f => ({ far: 'models/isengard/' + f + '.glb', close: 'models/isengard/' + f + '.glb' });
  FigFiles.add({
    uruk_captain: { hero: one('uruk_captain') },
    // every Warrior must choose his wargear, so the kind without any only borrows the shield bearer
    uruk_warrior: { sword: one('uruk_warrior_shield'), shield: one('uruk_warrior_shield'), spear: one('uruk_warrior_pike'), archer: one('uruk_warrior_crossbow'), banner: one('uruk_warrior_banner') },
    uruk_berserker: { sword: one('uruk_berserker') }
  });
})();
