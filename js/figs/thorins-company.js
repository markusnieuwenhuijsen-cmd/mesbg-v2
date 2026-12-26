/* Thorin's Company: Thorin with and without the Oakenshield, the twelve Dwarves, Bilbo and Gandalf in models/thorins-company/ (TTS-derived; sources and
   rights in models/thorins-company/SOURCES.md). Radagast on foot has the sculpt of js/figs/radagast.js, the Eagles have theirs. See figmodel.js. */
(function () {
  const one = f => ({ far: 'models/' + f + '.glb', close: 'models/' + f + '.glb' }), tc = f => one('thorins-company/' + f);
  FigFiles.add({
    thorin: { hero: tc('thorin_8f67603a'), oak: tc('thorin_oakenshield_bac1d963'), pick: m => m.gear && m.gear.oakenshield ? 'oak' : null },
    balin: { hero: tc('balin_ba9e99ed') }, dwalin: { hero: tc('dwalin_fdf7d9b1') }, fili: { hero: tc('fili_dce9c9e2') }, kili: { hero: tc('kili_e7f58e27') },
    bifur: { hero: tc('bifur_f1c8674f') }, bofur: { hero: tc('bofur_8e58afac') }, bombur: { hero: tc('bombur_025a38b3') },
    ori: { hero: tc('ori_fab2c195') }, nori: { hero: tc('nori_8a8699a4') }, dori: { hero: tc('dori_0468e228') },
    oin: { hero: tc('oin_a7ffeb9a') }, gloin: { hero: tc('gloin_7f864c89') },
    bilbo_tc: { hero: tc('bilbo_tc_dace4d65') }, gandalf_tc: { hero: tc('gandalf_tc_2781f973') }, radagast_tc: { hero: one('radagast/radagast_33e77e2f') },
    radagast_sleigh: { hero: tc('radagast_sleigh_6da2465a') }   // its base is drawn as the real oval, 120x92 mm
  });
})();
