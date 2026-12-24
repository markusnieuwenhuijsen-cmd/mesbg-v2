# Army of the White Hand: model sources

All models come from the MESBG_Cleaned collection of the MESBG Models pack (TTS Steam Workshop collection, converted to GLB; 1 unit = 1 inch). The sculpt textures are the original JPEG bytes from each source file (checked by SHA-256 in tools/fix_model.py). Bases are rebased to the rule size (25, 40 or 60 mm) with the dark rim and elf grass. Far and close files are the same file, so the textures are not reduced.

| File | Unit | Source (MESBG_Cleaned, index id) |
|---|---|---|
| uruk_scout_sword.glb | Uruk-hai Scout, sword | Uruk-Hai_Scout__fe6c14bc (fe6c14bc1aa2de38) |
| uruk_scout_archer.glb | Uruk-hai Scout, bow | Uruk-Hai_Scout_Bow__d6d17030 (d6d17030a10a153b) |
| uruk_scout_shield.glb | Uruk-hai Scout, shield | Uruk-Hai_Scout_Shield__41e37360 (41e37360010a33a0) |
| uruk_scout_banner.glb | Uruk-hai Scout, banner bearer | Uruk-Hai_Scout_Banner__9e01a632 (9e01a632332fc73e) |
| scout_cap_hero.glb | Uruk-hai Scout Captain | 01218f3fd2e45e72 |
| feral_sword.glb | Feral Uruk-hai | 025c7450c680e4ed |
| wildman_sword.glb | Wild Man of Dunland | b61be3b313026860 |
| orc_w_spear.glb | Isengard Orc Warrior, spear | Isengard_Orc_Warrior_Spear__9a8438fa (9a8438fa4a57c01e) |
| orc_w_shield.glb | Isengard Orc Warrior, shield | Isengard_Orc_Warrior_Shield__274ceb15 (274ceb15f66df221) |
| orc_w_sword.glb | Isengard Orc Warrior, two-handed | Isengard_Orc_Warrior_Two-handed_weapon__ed0533bb (ed0533bb92713539) |
| orc_w_archer.glb | Isengard Orc Warrior, bow | Isengard_Orc_Warrior_Bow__d577d927 (d577d927c71e344c) |
| orc_w_banner.glb | Isengard Orc Warrior, banner bearer | Isengard_Orc_Warrior_Banner__921e9dc8 (921e9dc89d6a2885) |
| warg_rider_archer.glb | Isengard Warg Rider, bow | Isengard_Warg_Rider_Bow__c28c4a3a (c28c4a3afb3456f4) |
| warg_rider_sword.glb | Isengard Warg Rider, shield | Isengard_Warg_Rider_Shield__e7443126 (e74431267b943695) |
| troll_sword.glb | Isengard Troll | f5d670f4dd082fa7 |
| troll_spear.glb | Isengard Troll, spear | 141d682396562bdb |
| crebain_sword.glb | Crebain | Crebain__ed7ef87c (ed7ef87cf23889c1) |
| saruman_hero.glb | Saruman | 9e13a132eddb13f8 |
| thrydan_hero.glb | Thrydan Wolfsbane | c616dea0acb8869d |
| oathmaker_hero.glb | The Wild Man Oathmaker | 0977cf89cdf6ffa7 |
| orc_cap_hero.glb | Isengard Orc Captain | 9e5bb7fe9083e11c |
| dun_chief_hero.glb | Dunlending Chieftain | 231ab14a52d60aa6 |
| dun_horse_sword.glb | Dunlending Horseman | 13148f4e640b770e |
| grima_hero.glb | Grima Wormtongue | 77c6f92b4086d1f1 |
| uruk_shaman_sword.glb | Uruk-hai Shaman | 45753d90192b48e8 |
| dun_war_sword.glb | Dunlending Warrior, shield | Dunlending_Warrior_Shield__0480a208 (0480a208c0989356) |
| dun_war_archer.glb | Dunlending Warrior, bow | Dunlending_Warrior_Bow__b0986c72 (b0986c72c7a3c75d) |
| frida_hero.glb | Frída Tallspear | 2123881ce88610fb |
| gorulf_hero.glb | Gorûlf Ironskin | a25ffbaf76d95192 |
| vrasku_hero.glb | Vrasku | da18e84525345e46 |

Open questions (see the models-check notes): the Crebain flock, and the Dunlending Warrior variants (the plain warrior exists only in LOTR_Evil).

## Changes after the first check (2026-12-24)
- Riders: dun_horse_sword, warg_rider_archer and warg_rider_sword are rebased to 40 mm. The game gives a mounted figure the radius of its mount (MOUNTS in js/data.js: horse and warg 40 mm), while Tabletop Admiral lists these riders at 25 mm. The game is the one that matters on the table, so the file follows the game.
- Facing: wildman_sword, orc_w_shield, orc_w_archer, orc_w_sword, thrydan_hero, oathmaker_hero, dun_chief_hero and orc_cap_hero are turned 180 degrees about the vertical axis so the face and chest point at the front view. The sculpt texture hashes are unchanged.
- uruk_scout_sword is turned 180 degrees: on the front view the unturned figure shows its back, and the turned one faces the camera (sculpt texture hash unchanged).
