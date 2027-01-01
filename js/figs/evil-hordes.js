/* Barad-dûr, The Easterlings, Azog's Hunters, Goblin-town and the Wolves of Isengard: sculpted GLB files in models/evil-hordes/ (sources in SOURCES.md there).
   See figmodel.js for the kinds. */
(function () {
  const at = p => ({ far: p, close: p }), one = f => at('models/evil-hordes/' + f + '.glb');
  FigFiles.add({
    // Barad-dûr. The Witch-king has the sculpts of Minas Morgul, also on his Fell Beast (Wraiths on Wings)
    dark_lord_sauron: { hero: one('dark_lord_sauron') },
    witchking_b: { hero: at('models/mm_witchking_foot.glb'), mounted: at('models/mm_witchking_horse.glb'), beast: at('models/mm_witchking_afb.glb') },
    // The Easterlings
    dragon_acolyte: { sword: one('dragon_acolyte') },
    war_drake: { sword: one('war_drake') },
    // Azog's Hunters. The pack gives the Hunter Orc Captain on foot the same sculpt as Yazneg
    azog: { mounted: one('azog_whitewarg') },
    white_warg: { sword: one('white_warg') },
    yazneg: { hero: one('yazneg'), mounted: one('yazneg_warg') },
    narzug: { hero: one('narzug') },
    fimbul: { hero: one('fimbul'), mounted: one('fimbul_warg') },
    hunter_orc_captain: { hero: one('yazneg'), mounted: one('hunter_captain_warg') },
    hunter_orc_warrior: { sword: one('hunter_foot'), archer: one('hunter_foot_bow'), twohand: one('hunter_foot_2h') },
    hunter_orc_warg_rider: { sword: one('hunter_rider'), archer: one('hunter_rider_bow'), twohand: one('hunter_rider_2h'), foot: one('hunter_foot') },
    // Goblin-town
    goblin_king: { hero: one('goblin_king') },
    grinnah: { hero: one('grinnah') },
    goblin_scribe: { hero: one('goblin_scribe') },
    goblin_captain: { hero: one('goblin_captain') },
    goblin_warrior: { sword: one('goblin_warrior'), twohand: one('goblin_warrior_2h') },
    gollum: { hero: one('gollum') },
    // Wolves of Isengard: always on a Warg, on foot only after losing it
    sharku: { hero: one('sharku_warg'), foot: one('sharku') },
    orc_cap: { mounted: one('orc_cap_warg') }
  });
})();
