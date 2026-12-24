/* Moria and Depths of Moria: the Heroes and warriors, one sculpted model per kind. See figmodel.js. */
(function () {
  const one = f => ({ far: 'models/moria_' + f + '.glb', close: 'models/moria_' + f + '.glb' });
  FigFiles.add({
    // Heroes: one model each (the options show as badges)
    durburz: { hero: one('durburz') },
    druzhag: { hero: one('druzhag') },
    groblog: { hero: one('groblog') },
    // Ashrak: no figure yet (the only file is a heap of rock and bone; see models/SOURCES.md)
    gob_cap: { hero: one('gob_cap') },
    bs_cap: { hero: one('bs_cap') },
    gob_shaman: { hero: one('gob_shaman') },
    bs_shaman: { hero: one('bs_shaman') },
    balrog: { hero: one('balrog') },
    watcher: { hero: one('watcher') },
    // Warriors: one model per weapon (bow, spear, else shield and sword)
    gob_w: { archer: one('gob_archer'), spear: one('gob_spear'), sword: one('gob_sword') },
    bs_w: { spear: one('bs_spear'), sword: one('bs_sword') },
    prowler: { sword: one('prowler') },
    dweller: { sword: one('dweller') },
    // the Cave Troll with a spear: the same unit, so the same model (the weapon icon shows the spear)
    cave_troll: { sword: one('cave_troll'), spear: one('cave_troll') },
    // the Warg Marauder: the Warg with its three riders (the riders that dismount fight as Goblin Warriors)
    // (its base gear is an Orc bow, so kindOf answers 'archer' too: the same file for both)
    warg_marauder: { sword: one('warg_marauder'), archer: one('warg_marauder') },
    // the crew of the drums: the Drummer (Goblin) and the Blackshield Drum Bearer (the drum units themselves are the crews' heavy object)
    drummer: { sword: one('gob_drummer') },
    bs_drummer: { sword: one('bs_drum') }
  });
})();
