/* Dwarf units that several lists share: sculpted GLB files in models/dwarves/ (TTS-derived; sources and rights in models/dwarves/SOURCES.md). See figmodel.js. */
(function () {
  const one = f => ({ far: 'models/dwarves/' + f + '.glb', close: 'models/dwarves/' + f + '.glb' });
  const riding = m => m.mount && m.mount.alive;
  FigFiles.add({
    dwarf_king: { hero: one('dwarf_king') },
    dain_king: { hero: one('dain_king') },
    thorin3: { hero: one('thorin3') },
    dain: { hero: one('dain'), mounted: one('dain_boar') },
    iron_hills_captain: { hero: one('ih_captain'), mattock: one('ih_captain_mattock'), pick: m => m.gear.mattock ? 'mattock' : 'hero' },
    // the banner bearer's sculpt has a shield; the Warrior without options has the shield bearer's
    iron_hills_warrior: { sword: one('ih_w_spear'), spear: one('ih_w_spear'), twohand: one('ih_w_mattock'), crossbow: one('ih_w_crossbow'), banner: one('ih_w_banner'),
      pick: m => m.gear.missile && !m.gear.banner ? 'crossbow' : null },
    // foot: he lost his goat, as the Iron Hills Warrior
    iron_hills_goat_rider: { mounted: one('ih_goat'), mountedMattock: one('ih_goat_mattock'), foot: one('ih_w_spear'), footMattock: one('ih_w_mattock'),
      pick: m => m.gear.mattock ? (riding(m) ? 'mountedMattock' : 'footMattock') : null }
  });
})();
