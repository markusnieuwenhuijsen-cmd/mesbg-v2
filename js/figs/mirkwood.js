/* The Elves of Mirkwood in models/mirkwood/ (TTS-derived; sources and rights in models/mirkwood/SOURCES.md). Legolas holds Orcrist for as
   long as he carries it, and his bow once he has thrown it to Thorin. Bilbo, Master Burglar, has the sculpt of the Bilbo of Thorin's Company. See figmodel.js. */
(function () {
  const one = f => ({ far: 'models/' + f + '.glb', close: 'models/' + f + '.glb' }), mw = f => one('mirkwood/' + f);
  FigFiles.add({
    legolas_mw: { hero: { far: 'models/motw/legolas.glb', close: 'models/motw/legolas.glb' }, orcrist: mw('legolas_mw_orcrist_2a81ce5c'), mounted: one('motw/legolas_horse'),
      pick: m => m.gear && m.gear.orcrist && !(m.mount && m.mount.alive) ? 'orcrist' : null },
    thranduil: { hero: mw('thranduil_5a121a9e'), mounted: mw('thranduil_elk_b6a5603d') },
    mirkwood_captain: { hero: mw('captain_5c28e708') },
    mirkwood_ranger_captain: { hero: mw('ranger_captain_fa264fb3') },
    mirkwood_ranger: { archer: mw('ranger_b1637fb0') },
    mirkwood_warrior: { archer: mw('warrior_bow_a3c1688d'), spear: mw('warrior_glaive_1053f342'), sword: mw('warrior_shield_7aa8b523') },
    mirkwood_knight: { mounted: mw('knight_9a4b3c0b'), foot: mw('warrior_shield_7aa8b523') },   // the pack gives him this sculpt on foot
    palace_guard_captain: { hero: mw('palace_captain_d290baea'), shield: mw('palace_captain_shield_c8a74ad6'), pick: m => m.gear && m.gear.shield ? 'shield' : null },
    palace_guard: { spear: mw('palace_spear_d14a0b14'), sword: mw('palace_shield_34bf1074'), shieldSpear: mw('palace_shield_spear_886ebb1e'),
      pick: m => m.gear && m.gear.shield && m.gear.spear ? 'shieldSpear' : null },
    tauriel: { hero: mw('tauriel_e2538d69') },
    bilbo_mb: { hero: one('thorins-company/bilbo_tc_dace4d65') }
  });
})();
