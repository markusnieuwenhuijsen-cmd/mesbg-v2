/* Sculpted figures of The Black Gate list (Tabletop Admiral). Sources and hashes: models/SOURCES.md.
   Units shared with Minas Morgul (captains, taskmaster, Orc Warrior, Mordor Troll) use the same files. */
(function () {
  const one = f => ({ far: 'models/' + f + '.glb', close: 'models/' + f + '.glb' });
  const warrior = f => ({ sword: one(f), spear: one(f), archer: one(f) });
  const BG = {
    mouth: { hero: one('bg_mouth') },
    troll_chief: { hero: one('bg_troll_chief') },
    // the Mordor Troll, Captains, Taskmaster and warriors are the Minas Morgul files
    morannon_cap: { hero: one('mm_morannon_captain') },
    mordor_cap: { hero: one('mm_orc_captain') },
    taskmaster: { hero: one('mm_taskmaster') },
    mordor_orc: warrior('mm_orc_warrior'),
    morannon_orc: warrior('mm_morannon_warrior'),
    mordor_troll: { sword: one('mm_mordor_troll') }
    // wraith_c (Ringwraith, Fell Beast) and mordor_shaman (no model) are not registered yet
  };
  for (const [uid, spec] of Object.entries(BG)) FigModel.register(uid, spec);
})();
