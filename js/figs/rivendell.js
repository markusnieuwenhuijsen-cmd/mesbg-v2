/* Rivendell (and Lindon) sculpted figures: the units of the Rivendell lists. See figmodel.js. */
(function () {
  const { SETS, BLUE_SETS } = window.FigFiles;
  FigFiles.add({
    // the High Elves' cloth is blue: their own files, recoloured offline (the green cloth turned blue, the rest unchanged)
    // the Rivendell Warrior: the project owner's own blue Meshy models (they have priority over the pack)
    // the project owner's blue Meshy warriors. The banner is a badge on them (the pack's banner model is kept as an alternative, not linked)
    riv_w: BLUE_SETS,
    // the Rivendell Knight on horse: 40 mm base (cavalry)
    // the Knight with a banner keeps the mounted sculpt; the pack's banner model is a figure on foot, so the banner shows as a badge
    riv_knight: { mounted: { far: 'models/riv_knight_tts.glb', close: 'models/riv_knight_tts.glb' },
                  foot: BLUE_SETS.sword },   // he lost his horse: as the Rivendell Warrior
    // the Rivendell Captain on his horse (the horse option: Elf bow and Elven lance): 40 mm
    riv_cap: { hero: { far: 'models/riv_cap_tts.glb', close: 'models/riv_cap_tts.glb' },
               mounted: { far: 'models/riv_cap_horse_tts.glb', close: 'models/riv_cap_horse_tts.glb' } },
    // the Rivendell Captain on foot, and the Rivendell and Lindon heroes (TTS Workshop models, one file each)
    // Arwen on Asfaloth (the Asfaloth option): 40 mm
    arwen: { hero: { far: 'models/arwen_tts.glb', close: 'models/arwen_tts.glb' },
             mounted: { far: 'models/arwen_asfaloth_tts.glb', close: 'models/arwen_asfaloth_tts.glb' } },
    lindir: { hero: { far: 'models/lindir_tts.glb', close: 'models/lindir_tts.glb' } },
    cirdan: { hero: { far: 'models/cirdan_tts.glb', close: 'models/cirdan_tts.glb' } },
    elladan: { hero: { far: 'models/elladan_tts.glb', close: 'models/elladan_tts.glb' } },
    elrohir: { hero: { far: 'models/elrohir_tts.glb', close: 'models/elrohir_tts.glb' } },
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
