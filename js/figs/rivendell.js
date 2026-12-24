/* Rivendell (and Lindon) sculpted figures: the units of the Rivendell lists. See figmodel.js. */
(function () {
  const { SETS, BLUE_SETS } = window.FigFiles;
  FigFiles.add({
    // the High Elves' cloth is blue: their own files, recoloured offline (the green cloth turned blue, the rest unchanged)
    riv_w: BLUE_SETS,
    // Glorfindel on foot; he also stands in while mounted until his own mounted model exists
    glorfindel: {
      hero: { far: 'models/glorfindel_far_512.glb', close: 'models/glorfindel_close_2k.glb' },
      mounted: { far: 'models/glorfindel_mounted_far_512.glb', close: 'models/glorfindel_mounted_close_2k.glb' }
    },
    elrond: {
      hero: { far: 'models/elrond_far_512.glb', close: 'models/elrond_close_1k.glb' },
      mounted: { far: 'models/elrond_mounted_far_512.glb', close: 'models/elrond_mounted_close_1k.glb' }
    }
  });
})();
