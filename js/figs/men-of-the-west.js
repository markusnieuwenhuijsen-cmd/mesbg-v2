/* Men of the West sculpted figures: the TTS-derived GLBs in models/motw/ (sources and credits in models/motw/SOURCES.md).
   See js/figmodel.js for how a unit's files are chosen. */
(function () {
  FigFiles.add({
    // Men of the West: TTS-derived sculpts in models/motw/ (sources in models/motw/SOURCES.md)
    aragorn: { hero: { far: 'models/motw/aragorn.glb', close: 'models/motw/aragorn.glb' } , mounted: { far: 'models/motw/aragorn_ahorse.glb', close: 'models/motw/aragorn_ahorse.glb' } },
    legolas: { hero: { far: 'models/motw/legolas.glb', close: 'models/motw/legolas.glb' }, mounted: { far: 'models/motw/legolas_horse.glb', close: 'models/motw/legolas_horse.glb' } },
    elladan: { hero: { far: 'models/motw/elladan.glb', close: 'models/motw/elladan.glb' }, mounted: { far: 'models/motw/elladan_horses.glb', close: 'models/motw/elladan_horses.glb' } },
    cap_mt: { hero: { far: 'models/motw/cap_mt.glb', close: 'models/motw/cap_mt.glb' } },
    cap_rohan: { hero: { far: 'models/motw/cap_rohan.glb', close: 'models/motw/cap_rohan.glb' } },
    imrahil: { hero: { far: 'models/motw/imrahil.glb', close: 'models/motw/imrahil.glb' } },
    beregond: { hero: { far: 'models/motw/beregond.glb', close: 'models/motw/beregond.glb' } },
    cap_da: { hero: { far: 'models/motw/cap_da.glb', close: 'models/motw/cap_da.glb' } },
    gandalf_white: { hero: { far: 'models/motw/gandalf.glb', close: 'models/motw/gandalf.glb' } , mounted: { far: 'models/motw/gandalf_sfax.glb', close: 'models/motw/gandalf_sfax.glb' } },
    gimli: { hero: { far: 'models/motw/gimli.glb', close: 'models/motw/gimli.glb' } },
    gwaihir: { hero: { far: 'models/motw/gwaihir.glb', close: 'models/motw/gwaihir.glb' } },
    merry: { hero: { far: 'models/motw/merry.glb', close: 'models/motw/merry.glb' } },
    pippin: { hero: { far: 'models/motw/pippin.glb', close: 'models/motw/pippin.glb' } },
    eomer: { hero: { far: 'models/motw/eomer_foot.glb', close: 'models/motw/eomer_foot.glb' }, mounted: { far: 'models/motw/eomer.glb', close: 'models/motw/eomer.glb' } },
    great_eagle: { hero: { far: 'models/motw/eagle.glb', close: 'models/motw/eagle.glb' }, sword: { far: 'models/motw/eagle.glb', close: 'models/motw/eagle.glb' } },
    // no banner or horn model in the index for these: the sculpt is shown and the option is its badge
    knight_da: { own: ['horn', 'banner'], sword: { far: 'models/motw/knight_da.glb', close: 'models/motw/knight_da.glb' }, spear: { far: 'models/motw/knight_da.glb', close: 'models/motw/knight_da.glb' }, archer: { far: 'models/motw/knight_da.glb', close: 'models/motw/knight_da.glb' } , mounted: { far: 'models/motw/knight_lance.glb', close: 'models/motw/knight_lance.glb' } },
    maa_da: { sword: { far: 'models/motw/maa_da.glb', close: 'models/motw/maa_da.glb' }, spear: { far: 'models/motw/maa_da.glb', close: 'models/motw/maa_da.glb' }, archer: { far: 'models/motw/maa_da.glb', close: 'models/motw/maa_da.glb' } },
    // Warrior of Minas Tirith: the option models from the index (MESBG_Cleaned), each with the same sculpt texture
    // the horn-and-shield option has no model of its own: the shield model is used, the horn shows as its badge
    w_mt: { own: ['horn'], sword: { far: 'models/motw/w_sh.glb', close: 'models/motw/w_sh.glb' }, spear: { far: 'models/motw/w_shsp.glb', close: 'models/motw/w_shsp.glb' }, archer: { far: 'models/motw/w_bow.glb', close: 'models/motw/w_bow.glb' }, banner: { far: 'models/motw/w_banner.glb', close: 'models/motw/w_banner.glb' } },
    w_rohan: { own: ['horn', 'banner'], sword: { far: 'models/motw/w_rohan.glb', close: 'models/motw/w_rohan.glb' }, spear: { far: 'models/motw/w_rohan.glb', close: 'models/motw/w_rohan.glb' }, archer: { far: 'models/motw/w_rohan.glb', close: 'models/motw/w_rohan.glb' } },
  });
})();
