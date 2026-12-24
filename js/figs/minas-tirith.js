/* Minas Tirith figures (models/mt/). Sources and checks are in models/mt/SOURCES.md. The Heroes without a file stay code-built.
   Each entry: the sculpted file by kind, as in js/figs/lothlorien.js. */
(() => {
  const f = name => ({ far: 'models/mt/' + name + '.glb', close: 'models/mt/' + name + '.glb' });
  window.FigFiles.add({
    cap_mt: { hero: f('cap_mt') },
    w_mt: { sword: f('warrior_mt') },
    knight_mt: { sword: f('knight_mt') },
    fountain_guard: { sword: f('fountain_guard') },
    citadel_guard: { sword: f('citadel_guard') }
  });
  window.FigFiles.add({
    cirion: { hero: f('cirion') },
    knight_wt: { hero: f('knight_wt') },
    hurin: { hero: f('hurin') },
    ingold: { hero: f('ingold') },
    faramir: { hero: f('faramir') },
    denethor: { hero: f('denethor') },
    irolas: { hero: f('irolas') },
    boromir_wt: { hero: f('boromir_wt') }
  });
})();
