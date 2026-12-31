/* Army of the White Hand sculpted figures (MESBG_Cleaned models, one source per kind). See figmodel.js.
   Each file is the original TTS model with its base rebased to the rule size, sculpt textures unchanged; see models/wh/SOURCES.md. */
(function () {
  // foot: a rider who lost his Warg or horse takes the model of the foot soldier of his people
  FigFiles.add({
    uruk_scout: { sword: { far: 'models/wh/uruk_scout_sword.glb', close: 'models/wh/uruk_scout_sword.glb' }, archer: { far: 'models/wh/uruk_scout_archer.glb', close: 'models/wh/uruk_scout_archer.glb' }, shield: { far: 'models/wh/uruk_scout_shield.glb', close: 'models/wh/uruk_scout_shield.glb' }, banner: { far: 'models/wh/uruk_scout_banner.glb', close: 'models/wh/uruk_scout_banner.glb' } },
    scout_cap: { hero: { far: 'models/wh/scout_cap_hero.glb', close: 'models/wh/scout_cap_hero.glb' } },
    feral: { sword: { far: 'models/wh/feral_sword.glb', close: 'models/wh/feral_sword.glb' } },
    // the pack has one good Wild Man besides the bowman: he stands for every hand weapon and the spear; a banner is added on a pole
    wildman: { sword: { far: 'models/wh/wildman_sword.glb', close: 'models/wh/wildman_sword.glb' }, spear: { far: 'models/wh/wildman_sword.glb', close: 'models/wh/wildman_sword.glb' }, archer: { far: 'models/wh/wildman_archer.glb', close: 'models/wh/wildman_archer.glb' }, own: ['horn', 'banner'] },
    chieftain: { sword: { far: 'models/wh/chieftain_hero.glb', close: 'models/wh/chieftain_hero.glb' } },
    orc_w: { spear: { far: 'models/wh/orc_w_spear.glb', close: 'models/wh/orc_w_spear.glb' }, shield: { far: 'models/wh/orc_w_shield.glb', close: 'models/wh/orc_w_shield.glb' }, sword: { far: 'models/wh/orc_w_sword.glb', close: 'models/wh/orc_w_sword.glb' }, archer: { far: 'models/wh/orc_w_archer.glb', close: 'models/wh/orc_w_archer.glb' }, banner: { far: 'models/wh/orc_w_banner.glb', close: 'models/wh/orc_w_banner.glb' } },
    warg_rider: { archer: { far: 'models/wh/warg_rider_archer.glb', close: 'models/wh/warg_rider_archer.glb' }, sword: { far: 'models/wh/warg_rider_sword.glb', close: 'models/wh/warg_rider_sword.glb' }, foot: { far: 'models/wh/orc_w_sword.glb', close: 'models/wh/orc_w_sword.glb' } },
    troll: { sword: { far: 'models/wh/troll_sword.glb', close: 'models/wh/troll_sword.glb' }, spear: { far: 'models/wh/troll_spear.glb', close: 'models/wh/troll_spear.glb' }, drum: { far: 'models/wh/troll_drum.glb', close: 'models/wh/troll_drum.glb' } },
    crebain: { sword: { far: 'models/wh/crebain_sword.glb', close: 'models/wh/crebain_sword.glb' } },
    saruman: { hero: { far: 'models/wh/saruman_hero.glb', close: 'models/wh/saruman_hero.glb' } },
    thrydan: { hero: { far: 'models/wh/thrydan_hero.glb', close: 'models/wh/thrydan_hero.glb' }, mounted: { far: 'models/wh/thrydan_horse.glb', close: 'models/wh/thrydan_horse.glb' } },
    oathmaker: { hero: { far: 'models/wh/oathmaker_hero.glb', close: 'models/wh/oathmaker_hero.glb' } },
    orc_cap: { hero: { far: 'models/wh/orc_cap_hero.glb', close: 'models/wh/orc_cap_hero.glb' } },
    dun_chief: { hero: { far: 'models/wh/dun_chief_hero.glb', close: 'models/wh/dun_chief_hero.glb' } },
    dun_horse: { sword: { far: 'models/wh/dun_horse_sword.glb', close: 'models/wh/dun_horse_sword.glb' }, foot: { far: 'models/wh/dun_war_sword.glb', close: 'models/wh/dun_war_sword.glb' } },
    grima: { hero: { far: 'models/wh/grima_hero.glb', close: 'models/wh/grima_hero.glb' } },
    uruk_shaman: { spear: { far: 'models/wh/uruk_shaman_sword.glb', close: 'models/wh/uruk_shaman_sword.glb' }, armour: { far: 'models/wh/uruk_shaman_armour.glb', close: 'models/wh/uruk_shaman_armour.glb' }, pick: m => m.gear.armour ? 'armour' : null },
    orc_shaman: { hero: { far: 'models/age/mordor_shaman.glb', close: 'models/age/mordor_shaman.glb' }, mounted: { far: 'models/wh/orc_shaman_warg.glb', close: 'models/wh/orc_shaman_warg.glb' } },   // on foot he has no sculpt of his own: he borrows the Angmar Orc Shaman's
    dun_war: { sword: { far: 'models/wh/dun_war_sword.glb', close: 'models/wh/dun_war_sword.glb' }, archer: { far: 'models/wh/dun_war_archer.glb', close: 'models/wh/dun_war_archer.glb' }, banner: { far: 'models/wh/dun_war_banner.glb', close: 'models/wh/dun_war_banner.glb' }, twohand: { far: 'models/wh/dun_war_twohand.glb', close: 'models/wh/dun_war_twohand.glb' } },
    dun_huscarl: { spear: { far: 'models/wh/dun_huscarl.glb', close: 'models/wh/dun_huscarl.glb' } },   // his war axe is also his spear
    frida: { hero: { far: 'models/wh/frida_hero.glb', close: 'models/wh/frida_hero.glb' } },
    gorulf: { hero: { far: 'models/wh/gorulf_hero.glb', close: 'models/wh/gorulf_hero.glb' } },
    vrasku: { hero: { far: 'models/wh/vrasku_hero.glb', close: 'models/wh/vrasku_hero.glb' } },
  });
})();
