/* Kingdom of Rohan: sculpted GLB files in models/rohan/ (TTS-derived; sources and rights in models/rohan/SOURCES.md). See figmodel.js. */
(function () {
  const one = f => ({ far: 'models/' + f + '.glb', close: 'models/' + f + '.glb' });
  FigFiles.add({
    theoden: { hero: one('rohan/theoden_hero_ecb60ea09584a4e9'), mounted: one('rohan/theoden_mounted_056e0bc130bc266b') },
    theodred: { hero: one('rohan/theodred_hero_8dc1becf43ff1b83'), mounted: one('rohan/theodred_mounted_a086d5eec02a3fbe') },
    deorwine: { hero: one('rohan/deorwine_hero_276d82e9a121b466'), mounted: one('rohan/deorwine_mounted_bf54d0349efba80d') },
    elfhelm: { hero: one('rohan/elfhelm_hero_8f3ee11bc35d6a51'), mounted: one('rohan/elfhelm_mounted_ebc7c8dd3fb771cc') },
    gamling: { hero: one('rohan/gamling_hero_fc4857fd36f5e23e'), mounted: one('rohan/gamling_mounted_b068fe157845dcca') },
    hama: { hero: one('rohan/hama_hero_0d0a3f9804284e67') },
    grimbold: { hero: one('rohan/grimbold_hero_797f7847004838a4') },
    king_huntsman: { hero: one('rohan/king_huntsman_hero_77afae292954a181') },
    rider_rohan: { mounted: one('rohan/rider_rohan_mounted_76bc398c23670646') },
    rohan_outrider: { hero: one('rohan/rohan_outrider_hero_b276212e34b9cb12'), mounted: one('rohan/rohan_outrider_mounted_836a329c78c19587') },
    // Men of the West units also in The Kingdom of Rohan: the same files as in models/motw/ (same unit, same sculpt)
    eomer: { hero: one('motw/eomer_foot'), mounted: one('motw/eomer') },
    cap_rohan: { hero: one('motw/cap_rohan') },
    w_rohan: { own: ['horn', 'banner'], sword: one('motw/w_rohan'), spear: one('motw/w_rohan'), archer: one('motw/w_rohan') },
  });
})();
