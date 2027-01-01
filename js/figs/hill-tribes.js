/* Usurpers of Edoras and Besiegers of the Hornburg: sculpted GLB files in models/hill-tribes/ (sources in SOURCES.md there).
   See figmodel.js for the kinds. */
(function () {
  const at = p => ({ far: p, close: p }), one = f => at('models/hill-tribes/' + f + '.glb');
  FigFiles.add({
    freca: { hero: one('freca') },
    wulf: { hero: one('wulf'), mounted: one('wulf_horse') },
    targg: { hero: one('targg'), mounted: one('targg_horse') },
    thorne: { hero: one('thorne') },
    // the pack has no Hill Tribes Chieftain: he borrows the Wild Man Chieftain, who has the same profile
    hill_chieftain: { hero: at('models/wh/chieftain_hero.glb') },
    // a banner or a War Horn has no sculpt of its own: it is added to the figure
    hill_tribesman: { own: ['banner', 'horn'], sword: one('tribesman'), shield: one('tribesman_ls'), brand: one('tribesman_fb'), shieldBrand: one('tribesman_lsfb'), spear: one('tribesman_spear'), archer: one('tribesman_bow'), twohand: one('tribesman_2h'),
      pick: m => m.gear.brand ? (m.gear.lightShield ? 'shieldBrand' : 'brand') : m.gear.lightShield ? 'shield' : null },
    rohirrim_traitor: { own: ['sculptBanner', 'horn'], banner: one('traitor_banner'), hornblower: one('traitor_horn'), archer: one('traitor_bow'), sword: one('traitor_shts'), shield: one('traitor_shts'),
      pick: m => m.gear.horn ? 'hornblower' : m.gear.banner ? 'banner' : null },
    shank: { hero: one('shank') },
    wrot: { hero: one('wrot') },
    snow_troll: { sword: one('snow_troll') }
  });
})();
