/* The Men of Dale: sculpted GLB files in models/dale/ (TTS-derived; sources and rights in models/dale/SOURCES.md). See figmodel.js. */
(function () {
  const one = f => ({ far: 'models/dale/' + f + '.glb', close: 'models/dale/' + f + '.glb' });
  FigFiles.add({
    girion: { hero: one('girion') },
    bard2: { hero: one('bard2') },
    windlance: { hero: one('dale_veteran') },
    dale_windlance: { sword: one('windlance') },
    dale_siege_crew: { sword: one('dale_crew') },
    brand: { hero: one('brand') },
    dale_captain: { hero: one('dale_captain') },
    dale_knight: { spear: one('dale_knight') },
    // there is no sculpt without a shield: a Warrior with only his hand weapon gets the one with the shield
    dale_warrior: { own: ['horn'], sword: one('dale_w_shield'), spear: one('dale_w_spear'), archer: one('dale_w_bow'), banner: one('dale_w_banner'), horn: one('dale_w_horn'),
      pick: m => m.gear.horn ? 'horn' : null }
  });
})();
