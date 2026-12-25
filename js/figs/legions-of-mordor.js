/* Sculpted figures of the Legions of Mordor list (Tabletop Admiral). One file per model, original textures (byte for byte);
   sources and hashes: models/SOURCES.md. Models of Great Eye (models/age/) are used for the same unit, not copied.
   A kind without a file stays code-built; see models-check/twijfelgevallen-legions.md for what is not linked yet. */
(function () {
  const one = f => ({ far: 'models/' + f + '.glb', close: 'models/' + f + '.glb' });
  const ge = f => ({ far: 'models/age/' + f + '.glb', close: 'models/age/' + f + '.glb' });
  // a Nazgûl on a horse (Legions) or on a Fell Beast (Great Eye, the same unit): the beast kind is the fell beast file
  const nazgul = (foot, horse, fb) => ({ hero: one(foot), mounted: one(horse), beast: ge(fb) });
  FigFiles.add({
    // heroes of valour
    // the Golden King carries the Golden Throne (a banner): his sculpt has it, so the figure shows its own banner
    golden_king: { hero: one('lom_golden_king'), own: ['banner', 'sculptBanner'] },
    // The Tainted: no model of him on foot or on a horse in the index; stays code-built (see twijfelgevallen-legions.md)
    harad_king: { hero: one('lom_haradrim_king'), mounted: one('lom_haradrim_king_horse') },
    knight_umbar: nazgul('lom_knight_umbar', 'lom_knight_umbar_horse', 'knight_umbar_fb'),
    betrayer: nazgul('lom_betrayer', 'lom_betrayer_horse', 'betrayer_fb'),
    undying: nazgul('lom_undying', 'lom_undying_horse', 'undying_fb'),
    shadow_lord: nazgul('lom_shadow_lord', 'lom_shadow_lord_horse', 'shadow_lord_fb'),
    dark_marshal: nazgul('lom_dark_marshal', 'lom_dark_marshal_horse', 'dark_marshal_fb'),
    dwimmerlaik: nazgul('lom_dwimmerlaik', 'lom_dwimmerlaik_horse', 'dwimmerlaik_fb'),
    khamul: nazgul('lom_khamul', 'lom_khamul_horse', 'khamul_fb'),
    // Suladân carries the Serpent Banner on his back, on foot and on his horse
    suladan: { hero: one('lom_suladan'), mounted: one('lom_suladan_horse'), own: ['banner', 'sculptBanner'] },
    amdur: { hero: one('lom_amdur'), mounted: one('lom_amdur_horse') },
    gothmog: { hero: ge('gothmog'), mounted: one('lom_gothmog_warg') },
    // heroes of fortitude and minor
    great_beast: { hero: ge('orc_commander') },
    zagdush: { hero: ge('zagdush') },
    goroth: { hero: ge('goroth') },
    bn_marshal: { hero: ge('bn_marshal'), mounted: one('lom_bn_marshal_horse') },
    harad_taskmaster: { hero: one('lom_haradrim_taskmaster') },
    raza: { hero: one('lom_raza') },
    hasharin: { hero: one('lom_hasharin') },
    east_priest: { hero: one('lom_war_priest'), mounted: one('lom_war_priest_horse') },
    kata_captain: { hero: one('lom_kataphrakt_captain'), foot: one('lom_easterling_captain') },
    enforcer: { hero: ge('enforcer') },
    guritz: { hero: ge('guritz') },
    east_captain: { hero: one('lom_easterling_captain') },
    harad_chieftain: { hero: one('lom_haradrim_chieftain') },
    dragon_knight: { hero: one('lom_dragon_knight'), mounted: one('lom_dragon_knight_horse') },
    siege_bow: { hero: one('lom_siege_veteran') },
    // warriors (one model per kind; the weapon shows as the kind). The cavalry models are on horseback, 40 mm; a rider who
    // lost his horse takes the model of the foot soldier of his people (kind 'foot'), as the Galadhrim Knight does
    watcher_karna: { sword: one('lom_watcher'), archer: one('lom_watcher_bow') },
    abrakhan_guard: { sword: one('lom_merchant') },
    // no plain Raider in the index: the Raider with a bow (same unit) is the standard model
    harad_raider: { sword: one('lom_raider_bow'), spear: one('lom_raider_spear'), archer: one('lom_raider_bow'), banner: one('lom_raider_banner'), foot: one('lom_haradrim_warrior') },
    bn_warrior: { sword: ge('bn_warrior_sword') },
    // no plain Knight in the index: the Knight exchanging his lance for a banner (same unit) is the standard model
    bn_knight: { sword: one('lom_bn_knight_banner'), banner: one('lom_bn_knight_banner'), foot: ge('bn_warrior_sword') },
    east_kataphrakt: { sword: one('lom_easterling_kat'), banner: one('lom_easterling_kat_banner'), drum: one('lom_easterling_kat_drum'), foot: one('lom_easterling_warrior_halberd') },
    black_dragon: { sword: one('lom_black_dragon'), banner: one('lom_black_dragon_banner'), spear: one('lom_black_dragon_halberd') },
    // the Mordor warriors and troll: same files as the Minas Morgul list, plus the banner and the drum
    morannon_orc: { sword: one('mm_morannon_warrior'), spear: one('mm_morannon_warrior'), archer: one('mm_morannon_warrior'), banner: one('lom_morannon_banner') },
    mordor_troll: { sword: one('mm_mordor_troll'), drum: one('lom_mordor_troll_drum') },
    // no plain Warrior in the index: the Warrior with halberd and shield (same unit) is the standard model
    east_warrior: { sword: one('lom_easterling_warrior_halberd'), banner: one('lom_easterling_warrior_banner'), spear: one('lom_easterling_warrior_halberd'), archer: one('lom_easterling_warrior_bow') },
    harad_warrior: { sword: one('lom_haradrim_warrior'), banner: one('lom_haradrim_warrior_banner'), archer: one('lom_haradrim_warrior_bow'), spear: one('lom_haradrim_warrior_spear') }
  });
})();
