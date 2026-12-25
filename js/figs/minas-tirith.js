/* Minas Tirith figures (models/mt/). Sources and checks are in models/mt/SOURCES.md.
   The Captain and the Warrior of Minas Tirith and Beregond are not here: they have their figures in js/figs/men-of-the-west.js. */
(() => {
  const f = name => ({ far: 'models/mt/' + name + '.glb', close: 'models/mt/' + name + '.glb' });
  window.FigFiles.add({
    // a Knight who lost his horse takes the model of the Warrior of Minas Tirith with shield (kind 'foot')
    knight_mt: { mounted: f('knight_mt'), mountedBanner: f('knight_mt_banner'), foot: { far: 'models/motw/w_sh.glb', close: 'models/motw/w_sh.glb' } },
    fountain_guard: { spear: f('fountain_guard') },
    // without an option he carries a sword only; no sculpt has just that, so he takes the longbow one
    citadel_guard: { sword: f('citadel_guard'), archer: f('citadel_guard'), spear: f('citadel_guard_spear') },
    cirion: { hero: f('cirion') },
    knight_wt: { hero: f('knight_wt') },
    hurin: { hero: f('hurin'), mounted: f('hurin_horse') },
    ingold: { hero: f('ingold') },
    // own: Boromir's horn is on the sculpt's belt, it needs no code-built figure
    boromir_wt: { own: ['horn'], hero: f('boromir_wt'), mounted: f('boromir_wt_horse') },
    // hero and mounted: with his bow. The heavy armour and the shield each have their own sculpt
    faramir: {
      hero: f('faramir'), shieldFoot: f('faramir_shield'), armourFoot: f('faramir_armour'),
      mounted: f('faramir_horse'), mountedSh: f('faramir_horse_shield'), mountedArm: f('faramir_horse_armour'), mountedArmSh: f('faramir_horse_armour_shield'),
      pick: m => {
        const g = m.gear, up = m.mount && m.mount.alive;
        if (up) return g.armour ? (g.shield ? 'mountedArmSh' : 'mountedArm') : g.shield ? 'mountedSh' : 'mounted';
        return g.shield ? 'shieldFoot' : g.armour ? 'armourFoot' : 'hero';
      }
    },
    denethor: { hero: f('denethor') },
    irolas: { hero: f('irolas') },
    avenger: { hero: f('siege_veteran') },
    mt_siege_crew: { sword: f('siege_crew') },
    // the pack uses one sculpt for this engine and for the Corsair Ballista
    mt_avenger: { sword: { far: 'models/cor_ballista.glb', close: 'models/cor_ballista.glb' } }
  });
})();
