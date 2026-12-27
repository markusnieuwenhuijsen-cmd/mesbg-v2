/* The Ranger of Gondor (models/ithilien/, sources in SOURCES.md there). The other models of Expedition to the East have their figures in the files of
   the lists they come from: iron-hills.js, khazad-dum.js, minas-tirith.js and men-of-the-west.js. */
(() => {
  const f = name => ({ far: 'models/ithilien/' + name + '.glb', close: 'models/ithilien/' + name + '.glb' });
  // own: no sculpt has the war horn or the banner. The banner is added on its pole
  window.FigFiles.add({ ranger_gondor: { own: ['horn', 'banner'], archer: f('ranger'), spear: f('ranger_spear'), pick: m => m.gear.spear ? 'spear' : 'archer' } });
})();
