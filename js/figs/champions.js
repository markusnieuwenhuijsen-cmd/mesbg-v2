/* The Champions of Erebor and Thorin Oakenshield, King Under the Mountain, in models/champions/ (TTS-derived; sources and rights in
   models/champions/SOURCES.md). Bofur's Troll Brute has the sculpt of the Gundabad one without its Orc rider; Bofur stands on its shoulders. See figmodel.js. */
(function () {
  const one = f => ({ far: 'models/' + f + '.glb', close: 'models/' + f + '.glb' }), ch = f => one('champions/' + f);
  FigFiles.add({
    thorin_king: { hero: ch('thorin_king_371a8517') },
    balin_ch: { hero: ch('balin_ae010133') }, dwalin_ch: { hero: ch('dwalin_585da5da') }, fili_ch: { hero: ch('fili_4374d63b') }, kili_ch: { hero: ch('kili_11b4a5ce') },
    bifur_ch: { hero: ch('bifur_ea5e33ca') }, bofur_ch: { hero: ch('bofur_034343b2') }, bombur_ch: { hero: ch('bombur_7dea1b4e') },
    ori_ch: { hero: ch('ori_18d7ca52') }, nori_ch: { hero: ch('nori_74bd0c6c') }, dori_ch: { hero: ch('dori_b907537c') },
    oin_ch: { hero: ch('oin_b5c0bcd5') }, gloin_ch: { hero: ch('gloin_1828af85') },
    bofur_brute: { hero: one('gund_brute_riderless') }
  });
})();
