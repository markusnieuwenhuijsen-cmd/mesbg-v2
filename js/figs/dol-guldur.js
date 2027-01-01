/* Pits of Dol Guldur and Rise of the Necromancer: sculpted GLB files in models/dol-guldur/ (sources in SOURCES.md there).
   See figmodel.js for the kinds. */
(function () {
  const at = p => ({ far: p, close: p }), one = f => at('models/dol-guldur/' + f + '.glb');
  // a unit that may be taken more than once has two sculpts (kinds 'hero' and 'alt'): every second one of a side gets the other
  const second = m => { const G = window.ENGINE && ENGINE.G, same = G && G.models ? G.models.filter(o => o.uid === m.uid && o.side === m.side) : []; return same.indexOf(m) % 2 === 1 ? 'alt' : null; };
  FigFiles.add({
    thrain_broken: { hero: at('models/thror/thrain_e4dca4ee.glb') },   // the pack has one Thráin, and one Khamûl for both armies
    dungeon_keeper: { hero: one('keeper') },
    castellan: { hero: one('castellan_a'), alt: one('castellan_b'), pick: second },
    necromancer: { hero: one('necromancer') },
    dg_witchking: { hero: one('witchking') },
    dg_khamul: { hero: at('models/lom_khamul.glb') },
    dg_headsman: { hero: one('headsman') },
    dg_forsaken: { hero: one('forsaken') },
    dg_shadow: { hero: one('shadow') },
    dg_abyssal: { hero: one('abyssal_a'), alt: one('abyssal_b'), pick: second },
    dg_slayer: { hero: one('slayer_a'), alt: one('slayer_b'), pick: second }
  });
})();
