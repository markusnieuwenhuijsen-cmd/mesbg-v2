/* Kingdom of Khazad-dûm figures (models/kd/). Sources and checks are in models/kd/SOURCES.md. */
(() => {
  const f = name => ({ far: 'models/kd/' + name + '.glb', close: 'models/kd/' + name + '.glb' });
  window.FigFiles.add({
    // own: these sculpts hold the horn, or the banner, themselves
    durin: { own: ['horn'], hero: f('durin') },
    mardin: { hero: f('mardin') },
    dwarf_shieldbearer: { hero: f('shieldbearer') },
    kings_champion: { hero: f('champion') },
    kings_herald: { own: ['sculptBanner'], banner: f('herald') },
    dwarf_captain: { hero: f('captain') },
    dwarf_ballista: { hero: f('siege_veteran') },
    dwarf_siege_crew: { sword: f('siege_crew') },
    kd_ballista: { sword: f('ballista') },
    // the two-handed weapon is an extra weapon (hahGear), so the wargear names the kind here
    dwarf_warrior: {
      own: ['horn'], banner: f('w_banner'), archer: f('w_bow'), shield: f('w_shield'), twohand: f('w_2h'), horn: f('w_horn'),
      pick: m => m.gear.banner ? 'banner' : m.gear.horn ? 'horn' : m.gear.missile ? 'archer' : m.gear.hahGear ? 'twohand' : 'shield'
    },
    khazad_guard: { twohand: f('khazad_guard'), pick: () => 'twohand' },   // the Hearthguard have the same sculpt
    iron_guard: { sword: f('iron_guard') },
    dwarf_ranger: {
      archer: f('ranger_bow'), throwing: f('ranger_throw'), twohand: f('ranger_2h'),
      pick: m => m.gear.missile === 'dwarflongbow' ? 'archer' : m.gear.hahGear ? 'twohand' : 'throwing'
    },
    iron_shield_bearer: { sword: f('iron_shield') },
    foe_spear_wielder: { spear: f('foe_spear') }
  });
})();
