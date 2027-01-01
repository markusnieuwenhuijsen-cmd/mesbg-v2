/* The Serpent Horde: the sculpted files of its own Warriors, in models/serpent-horde/ (sources in SOURCES.md there). The Harad Heroes and the other
   Warriors are in legions-of-mordor.js. A Serpent Rider who lost his horse takes the model of the Serpent Guard. */
(function () {
  const one = f => ({ far: 'models/serpent-horde/' + f + '.glb', close: 'models/serpent-horde/' + f + '.glb' });
  FigFiles.add({
    serpent_guard: { spear: one('serpent_guard') },
    serpent_rider: { spear: one('serpent_rider'), foot: one('serpent_guard') }
  });
})();
