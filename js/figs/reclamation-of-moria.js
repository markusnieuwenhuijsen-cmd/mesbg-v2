/* Reclamation of Moria: the two Heroes that only this list has (models/moria-reclaimed/, sources in SOURCES.md there). The other units have their files in khazad-dum.js and dwarves.js. */
(() => {
  const f = name => ({ far: 'models/moria-reclaimed/' + name + '.glb', close: 'models/moria-reclaimed/' + name + '.glb' });
  window.FigFiles.add({ balin_moria: { hero: f('balin') }, floi: { hero: f('floi') } });
})();
