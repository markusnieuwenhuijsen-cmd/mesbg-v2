/* Sculpted figures of The Black Gate list (Tabletop Admiral). Sources and hashes: models/SOURCES.md.
   Units shared with Minas Morgul (captains, taskmaster, Orc Warrior, Mordor Troll) use the same files. */
(function () {
  const one = f => ({ far: 'models/' + f + '.glb', close: 'models/' + f + '.glb' });
  const warrior = f => ({ sword: one(f), spear: one(f), archer: one(f) });
  const BG = {
    // the warriors are the Minas Morgul files; the Mouth of Sauron, Captains, Taskmaster, Mordor Troll and Troll Chieftain are in great-eye.js
    mordor_orc: warrior('mm_orc_warrior'),
    morannon_orc: warrior('mm_morannon_warrior')
    // wraith_c (Ringwraith, Fell Beast) and mordor_shaman (no model) are not registered yet
  };
  FigFiles.add(BG);
})();
