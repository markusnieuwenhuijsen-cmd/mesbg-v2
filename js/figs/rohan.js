/* Kingdom of Rohan: sculpted GLB files in models/rohan/ (TTS-derived; sources and rights in models/rohan/SOURCES.md). See figmodel.js. */
(function () {
  const one = f => ({ far: 'models/' + f + '.glb', close: 'models/' + f + '.glb' });
  FigFiles.add({
    theoden: { hero: one('rohan/theoden_hero_ecb60ea09584a4e9'), mounted: one('rohan/theoden_mounted_056e0bc130bc266b') },
    theodred: { hero: one('rohan/theodred_hero_8dc1becf43ff1b83'), mounted: one('rohan/theodred_mounted_a086d5eec02a3fbe') },
    deorwine: { hero: one('rohan/deorwine_hero_276d82e9a121b466'), mounted: one('rohan/deorwine_mounted_bf54d0349efba80d') },
    elfhelm: { hero: one('rohan/elfhelm_hero_8f3ee11bc35d6a51'), mounted: one('rohan/elfhelm_mounted_ebc7c8dd3fb771cc') },
    gamling: { own: ['banner'], banner: one('rohan/gamling_banner_78b50381ad90e8c6'), mountedBanner: one('rohan/gamling_mounted_banner_39d2b661008748d5'), hero: one('rohan/gamling_hero_fc4857fd36f5e23e'), mounted: one('rohan/gamling_mounted_b068fe157845dcca') },
    hama: { hero: one('rohan/hama_hero_0d0a3f9804284e67'), mounted: one('rohan/hama_mounted_4be17f81') },
    grimbold: { hero: one('rohan/grimbold_hero_797f7847004838a4') },
    king_huntsman: { hero: one('rohan/king_huntsman_hero_77afae292954a181') },
    // Rider of Rohan: with a banner, throwing spears or a Westfold Redshield each its own sculpt; foot: he lost his horse, as the Warrior of Rohan
    rider_rohan: { own: ['banner', 'sculptBanner'], mounted: one('rohan/rider_rohan_mounted_76bc398c23670646'), mountedBanner: one('rohan/rider_rohan_mounted_banner_af6dab0bb1cf0e26'),
      mountedTs: one('rohan/rider_rohan_mounted_ts_c9398c48c24def01'), mountedRedBanner: one('rohan/rider_rohan_mounted_red_banner_48ef8925'), mountedRedTs: one('rohan/rider_rohan_mounted_red_ts_f5c991f3'), mountedRed: one('rohan/rider_rohan_mounted_red_20a4f356'),
      foot: one('motw/w_rohan'), pick: m => !(m.mount && m.mount.alive) ? null : m.gear.redshield ? (m.gear.banner ? 'mountedRedBanner' : m.gear.missile2 ? 'mountedRedTs' : 'mountedRed') : m.gear.missile2 && !m.gear.banner ? 'mountedTs' : null },
    erkenbrand: { own: ['horn'], mounted: one('rohan/erkenbrand_mounted_a9e7eb12'), hero: one('rohan/erkenbrand_hero_c50e488f') },
    // Éowyn: one sculpt without and one with shield and throwing spears, on foot and on horseback
    eowyn: { hero: one('rohan/eowyn_hero_274d9f46ed5f3c78'), armed: one('rohan/eowyn_armed_64c522a0404c8400'), mounted: one('rohan/eowyn_mounted_4fe0fa98dbdb7360'), mountedArmed: one('rohan/eowyn_mounted_armed_e017f2de5493065e'), mountedMerry: one('rohan/eowyn_mounted_merry_8f585786'),
      pick: m => { const a = m.gear.shield || m.gear.missile; return m.pass && m.mount && m.mount.alive ? 'mountedMerry' : m.mount && m.mount.alive ? (a ? 'mountedArmed' : 'mounted') : a ? 'armed' : 'hero'; } },
    rohan_guard: { sword: one('rohan/rohan_guard_sword_ec975f1dd1f377a9'), ts: one('rohan/rohan_guard_ts_e20713d8ff8ae04b'), mounted: one('rohan/rohan_guard_mounted_e735229f742fc176'), mountedTs: one('rohan/rohan_guard_mounted_ts_36307608b2b73af3'),
      pick: m => m.mount && m.mount.alive ? (m.gear.missile ? 'mountedTs' : 'mounted') : m.gear.missile ? 'ts' : 'sword' },
    rohan_outrider: { hero: one('rohan/rohan_outrider_hero_b276212e34b9cb12'), mounted: one('rohan/rohan_outrider_mounted_836a329c78c19587') },
    // Men of the West units also in The Kingdom of Rohan: the same files as in models/motw/ (same unit, same sculpt)
    eomer: { hero: one('motw/eomer_foot'), mounted: one('motw/eomer') },
    cap_rohan: { hero: one('motw/cap_rohan'), mounted: one('rohan/cap_rohan_mounted_5179537b66f8e6b0') },
    w_rohan: { own: ['horn', 'banner'], sword: one('motw/w_rohan'), spear: one('motw/w_rohan'), archer: one('motw/w_rohan') },
  });
})();
