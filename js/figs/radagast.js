/* Radagast's Alliance: Radagast on foot and on his Great Eagle (rider and mount in one file) in models/radagast/ (TTS-derived; sources and rights in
   models/radagast/SOURCES.md). The Eagles and Beorn are in their own files. See figmodel.js. */
(function () {
  const one = f => ({ far: 'models/' + f + '.glb', close: 'models/' + f + '.glb' });
  FigFiles.add({ radagast: { hero: one('radagast/radagast_33e77e2f'), beast: one('radagast/radagast_eagle_3aa8eeb8'), pick: m => m.mount && m.mount.alive ? 'beast' : null } });
})();
