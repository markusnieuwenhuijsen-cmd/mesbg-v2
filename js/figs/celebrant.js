/* Eorl the Young, the Sons of Eorl and the King of Men (Fields of Celebrant): models/celebrant/, sources in its SOURCES.md.
   The King's lance and shield each have their own sculpt; heavy armour shows no difference. A lance on foot is not shown. */
(() => {
  const f = name => ({ far: 'models/celebrant/' + name + '.glb', close: 'models/celebrant/' + name + '.glb' });
  window.FigFiles.add({
    eorl: { mounted: f('eorl_8deb5e72'), foot: f('eorl_foot_0efe8c59') },
    son_eorl: { mounted: f('son_eorl_6d120d47'), foot: f('son_eorl_foot_d89634d2') },
    king_men: { hero: f('king_men_a5b2be8c'), shieldFoot: f('king_men_sh_11372cf9'),
      mounted: f('king_men_horse_b3bd7f19'), mountedSh: f('king_men_horse_sh_8f28f986'), mountedLance: f('king_men_horse_lance_e60d1cc1'), mountedLanceSh: f('king_men_horse_lance_sh_20aea8a7'),
      pick: m => m.mount && m.mount.alive ? (m.gear.lance ? (m.gear.shield ? 'mountedLanceSh' : 'mountedLance') : m.gear.shield ? 'mountedSh' : 'mounted') : m.gear.shield ? 'shieldFoot' : 'hero' }
  });
})();
