/* Rivendell (and Lindon) sculpted figures: the units of the Rivendell lists. See figmodel.js. */
(function () {
  const { SETS, BLUE_SETS } = window.FigFiles;
  FigFiles.add({
    // the High Elves' cloth is blue: their own files, recoloured offline (the green cloth turned blue, the rest unchanged)
    // the Rivendell Warrior: TTS Workshop models (one file per kind, same collection so the colours match)
    riv_w: { archer: { far: 'models/riv_w_archer_tts.glb', close: 'models/riv_w_archer_tts.glb' },
             spear: { far: 'models/riv_w_spear_tts.glb', close: 'models/riv_w_spear_tts.glb' },
             sword: { far: 'models/riv_w_sword_tts.glb', close: 'models/riv_w_sword_tts.glb' } },
    // the Rivendell Knight on horse: 40 mm base (cavalry)
    riv_knight: { mounted: { far: 'models/riv_knight_tts.glb', close: 'models/riv_knight_tts.glb' } },
    // the Rivendell Captain on foot, and the Rivendell and Lindon heroes (TTS Workshop models, one file each)
    riv_cap: { hero: { far: 'models/riv_cap_tts.glb', close: 'models/riv_cap_tts.glb' } },
    arwen: { hero: { far: 'models/arwen_tts.glb', close: 'models/arwen_tts.glb' } },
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
