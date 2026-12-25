/* The Last Alliance (Númenor) sculpted figures: the heroes of the Last Alliance list. See figmodel.js.
   Each file is a TTS Workshop model (the project owner's supplied pack, see SOURCES.md), one file per hero used for both far and close. */
(function () {
  FigFiles.add({
    elendil: { hero: { far: 'models/elendil_tts.glb', close: 'models/elendil_tts.glb' } },
    gilgalad: { hero: { far: 'models/gilgalad_tts.glb', close: 'models/gilgalad_tts.glb' } },
    // Isildur on foot, and on his horse (the Horse option): 40 mm base
    isildur: { hero: { far: 'models/isildur_tts.glb', close: 'models/isildur_tts.glb' },
               mounted: { far: 'models/isildur_mounted_tts.glb', close: 'models/isildur_mounted_tts.glb' } },
    erestor: { hero: { far: 'models/erestor_tts.glb', close: 'models/erestor_tts.glb' } },
    // the Warrior of Númenor: TTS Workshop models (one file per kind, same collection)
    num_w: { archer: { far: 'models/num_w_archer_tts.glb', close: 'models/num_w_archer_tts.glb' },
             spear: { far: 'models/num_w_spear_tts.glb', close: 'models/num_w_spear_tts.glb' },
             sword: { far: 'models/num_w_sword_tts.glb', close: 'models/num_w_sword_tts.glb' } },
    cap_num: { hero: { far: 'models/cap_num_tts.glb', close: 'models/cap_num_tts.glb' } }
  });
})();
