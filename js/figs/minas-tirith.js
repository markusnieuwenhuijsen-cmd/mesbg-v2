/* Minas Tirith figures (models/mt/). Sources and checks are in models/mt/SOURCES.md.
   The Captain and the Warrior of Minas Tirith and Beregond are not here: they have their figures in js/figs/men-of-the-west.js. */
(() => {
  const f = name => ({ far: 'models/mt/' + name + '.glb', close: 'models/mt/' + name + '.glb' });
  window.FigFiles.add({
    knight_mt: { mounted: f('knight_mt'), mountedBanner: f('knight_mt_banner') },
    fountain_guard: { spear: f('fountain_guard') },
    // without an option he carries a sword only; no sculpt has just that, so he takes the longbow one
    citadel_guard: { sword: f('citadel_guard'), archer: f('citadel_guard'), spear: f('citadel_guard_spear') },
    cirion: { hero: f('cirion') },
    knight_wt: { hero: f('knight_wt') },
    hurin: { hero: f('hurin'), mounted: f('hurin_horse') },
    ingold: { hero: f('ingold') },
    // own: Boromir's horn is on the sculpt's belt, it needs no code-built figure
    boromir_wt: { own: ['horn'], hero: f('boromir_wt'), mounted: f('boromir_wt_horse') },
    // mounted: with his bow; mountedSh: with the bow exchanged
    faramir: { hero: f('faramir'), mounted: f('faramir_horse'), mountedSh: f('faramir_horse_shield') },
    denethor: { hero: f('denethor') },
    irolas: { hero: f('irolas') }
  });
})();
