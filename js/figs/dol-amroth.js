/* Dol Amroth on armoured horses (The Grief of Éomer), and the Knight's banner and war horn on foot (models/dol-amroth/, sources in its SOURCES.md).
   Their figures on foot without a banner or horn are in js/figs/men-of-the-west.js. */
(() => {
  const f = name => ({ far: 'models/dol-amroth/' + name + '.glb', close: 'models/dol-amroth/' + name + '.glb' });
  window.FigFiles.add({
    imrahil: { mounted: f('imrahil_horse_1a640ac3') },
    cap_da: { mounted: f('cap_da_horse_ed42495c') },
    knight_da: { mounted: f('knight_da_lance_c6e1306f'), mountedBanner: f('knight_da_horse_banner_1f933a74'), mountedHorn: f('knight_da_horse_horn_1eec89b7'),
      banner: f('knight_da_banner_3f15c90f'), horn: f('knight_da_horn_52945670'),
      pick: m => m.mount && m.mount.alive ? (m.gear.banner ? 'mountedBanner' : m.gear.horn ? 'mountedHorn' : 'mounted') : m.gear.banner ? 'banner' : m.gear.horn ? 'horn' : 'sword' }
  });
})();
