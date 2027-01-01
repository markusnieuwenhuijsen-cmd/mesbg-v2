# Models from the combined branch

# Sources of the sculpted model files in models/

Since 2026-12-27 every file here is packed with `tools/pack_models.mjs`. Where a table below (or in another SOURCES.md) says that a texture is byte for byte the original, or gives a hash of the file, that is the file before packing.

| File | Model | Source (the project owner's MESBG pack) | Collection | Workshop id | Model id | Notes |
|---|---|---|---|---|---|---|
| smaug.glb | Smaug | models/MESBG_Cleaned/Smaug__faeb7bd5.glb | MESBG_Cleaned | 3517347780 | faeb7bd54011262b | Sculpt texture is the original JPEG, byte for byte (sha256 a51accbf22a5ceaa). Base rebuilt with tools/base/rebase4.py to a round 182 mm base: grass top from the Elf grass, dark rim. Used for far and close view. |

Meshy models (Elves) are listed in their own pull requests.
Licence: the MESBG pack's makers are not identified in the index. Public use was agreed by the project owner on 2026-12-24; see the pack's index README before reusing them elsewhere.

| dragon.glb | Dragon (Dragons of the North, Moria) | models/MESBG_Cleaned/Dragon_Breathe_Fire_Fly_Superior_Intellect__945178b8.glb | MESBG_Cleaned | 3517347780 | 945178b8dd2e0f12 | One model for every option combination (options are badges). Base rebuilt to a round 130 mm base; the sculpt's JPEG texture is byte for byte (sha256 67c034d7323d65ee). |
| cave_drake.glb | Cave Drake (Moria, Dragons of the North) | models/MESBG_Cleaned/Cave_Drake__2414c368.glb | MESBG_Cleaned | 3517347780 | 2414c368292a46d7 | Base rebuilt to a round 100 mm base; the sculpt's JPEG texture is byte for byte (sha256 04f6ae5928db9457). Doubt: the file has a stone pillar (mesh part "Custom_Model", about 3.9 tall) that is kept as delivered. |

## Moria and Depths of Moria (MESBG_Cleaned, the project owner's pack, collection id 3517347780)

Each file: the sculpt's JPEG texture restored byte for byte (hash checked by tools/fix_model.py); base rebuilt to the list's base size.

| File | Unit | Pack file | Model id |
|---|---|---|---|
| moria_durburz.glb | Durbûrz, Goblin-King | Durburz_Goblin-King_of_Moria__1a0d15cc.glb | 1a0d15cc |
| moria_druzhag.glb | Drúzhag, The Beastcaller | Druzhag_The_Beastcaller__37ef42ef.glb | 37ef42ef |
| moria_groblog.glb | Gróblog | Groblog__f1ea021c.glb | f1ea021c |
| moria_ashrak.glb | Ashrak (25 mm) | Ashrak__bae08092.glb | bae08092 |
| moria_dweller.glb | Dweller in the Dark (60 mm) | Dweller_in_the_Dark__d18ea808.glb | d18ea808 |
| moria_prowler.glb | Moria Goblin Prowler | Moria_Goblin_Prowler__b7b6acac.glb | b7b6acac |
| moria_cave_troll.glb | Cave Troll, hand-and-a-half weapon (50 mm) | Cave_Troll_Hand-and-a-half_weapon__548f9d70.glb | 548f9d70 |
| moria_gob_archer.glb | Moria Goblin Warrior, bow | Moria_Goblin_Warrior_Bow__90e52fe7.glb | 90e52fe7 |
| moria_gob_spear.glb | Moria Goblin Warrior, spear | Moria_Goblin_Warrior_Spear__270a6013.glb | 270a6013 |
| moria_gob_sword.glb | Moria Goblin Warrior, shield (sword kind) | Moria_Goblin_Warrior_Shield__ea1ef135.glb | ea1ef135 |
| moria_bs_sword.glb | Moria Blackshield Warrior (turned 180 degrees to face the front; sculpt JPEG unchanged) | Moria_Blackshield__c33b372d.glb | c33b372d |
| moria_bs_spear.glb | Moria Blackshield Warrior, spear | Moria_Blackshield_Spear__f9434335.glb | f9434335 |

## Moria, the rest (MESBG_Cleaned)

| File | Unit | Pack file | Model id |
|---|---|---|---|
| moria_gob_cap.glb | Moria Goblin Captain (25 mm) | Moria_Goblin_Captain__2ee5192a.glb | 2ee5192a |
| moria_bs_cap.glb | Moria Blackshield Captain (25 mm) | Moria_Blackshield_Captain__ad233d81.glb | ad233d81 |
| moria_gob_shaman.glb | Moria Goblin Shaman (25 mm) | Moria_Goblin_Shaman__2575710f.glb | 2575710f |
| moria_bs_shaman.glb | Moria Blackshield Shaman (25 mm) | Moria_Blackshield_Shaman__9085501b.glb | 9085501b |
| moria_gob_drummer.glb | Moria Goblin Drummer (drum on the model, 25 mm) | Moria_Goblin_Drummer__aebb8e52.glb | aebb8e52 |
| moria_bs_drum.glb | Moria Blackshield Drum Bearer (25 mm) | Moria_Blackshield_Drum__28c87559.glb | 28c87559 |
| moria_balrog.glb | The Balrog (60 mm) | The_Balrog__dab45f94.glb | dab45f94 |
| moria_watcher.glb | The Watcher in the Water (130 mm; water in the base) | The_Watcher_in_the_Water__06a51c11.glb | 06a51c11 |
| moria_warg_marauder.glb | Warg Marauder (the Warg with three riders, 40 mm) | Warg_Maruader__314cad97.glb | 314cad97 |

Open: the Drum object (Moria Goblin Drum, 2ce8bc91) is not used. The drum units' crews are the units 'drummer' (Goblin Drummer, moria_gob_drummer) and 'bs_drummer' (Blackshield Drum Bearer, moria_bs_drum); the game draws the crew, so the drum itself is not a figure. The captain and shaman bases still have a white rock slab that the base tool did not cut; to check.

## The Beornings (MESBG_Cleaned)

| File | Unit | Pack file | Model id |
|---|---|---|---|
| beorn.glb | Beorn, Man (25 mm) | Beorn__2beaf2c1.glb | 2beaf2c1 |
| beorn_bear.glb | Beorn the Bear (60 mm) | Beorn_Bear_Form__4e614160.glb | 4e614160 |
| grimbeorn.glb | Grimbeorn, Man (25 mm) | Grimbeorn__7c3a2739.glb | 7c3a2739 |
| grimbeorn_bear.glb | Grimbeorn the Bear (60 mm) | Grimbeorn_The_Bear__05c3c19d.glb | 05c3c19d |
| beorning.glb | Beorning Warrior, axe (25 mm; most triangles of the two Beorning files) | Beorning__f863f2de.glb | f863f2de |
| beorning_gbow.glb | Beorning Warrior with great bow (25 mm) | Beorning_Swap_hand-and-a-half_weapon_for_great_bow__05e6466a.glb | 05e6466a |

Choices: Beorn and Grimbeorn in their Bear form use the other Cleaned file for each (the bear forms have the most triangles). The Beorning files: f863f2 (12,722 triangles) over c85fca (11,604). Each file's sculpt JPEG texture is byte for byte (checked by tools/fix_model.py).

# Rivendell, Lindon and The Last Alliance (TTS pack)
# TTS Workshop models (Rivendell, Lindon, The Last Alliance)

Source: the project owner's supplied TTS model pack (MESBG_Modellen_01 to _05 in /mnt/project-files/models-src/). The pack's index
(MESBG_Index, README) records the TTS Workshop collections and states that no publication or reuse licence has been
established. The project owner decided on 2026-12-24 (16:12 to 16:47Z) that the models may be used on the site, and that his own
Meshy models take priority. The original makers are unknown. If a maker objects, delete the file(s) below.

One file per model (far and close the same file). Base width set with tools/fix_model.py (25 mm, 40 mm for the cavalry).
Original sculpt textures kept (SHA-256 checked). Facing: turned by tools/rotate_yaw.py where the front was not toward the camera.

| file | unit | TTS model (pack, id) | base | facing turn |
|---|---|---|---|---|
| elendil_tts.glb | elendil | Elendil, High King of Gondor and Arnor (01, ad66de0d) | 25 | 180 |
| gilgalad_tts.glb | gilgalad | Gil-Galad, High King of the Noldor (02, 7bfa1199) | 25 | 180 |
| isildur_tts.glb | isildur | Isildur, Prince of Numenor (03, 757bbc05) | 25 | 0 (uncertain) |
| erestor_tts.glb | erestor | Erestor (02, 9284ac48) | 25 | 180 |
| cap_num_tts.glb | cap_num | Captain of Numenor (01, cfd14cec) | 25 | 180 (uncertain) |
| riv_cap_tts.glb | riv_cap | Rivendell Captain (04, 6f5592d3) | 25 | 180 |
| arwen_tts.glb | arwen | Arwen Undomiel (01, a87702e8) | 25 | 180 |
| lindir_tts.glb | lindir | Lindir of Rivendell (03, 9c3ebd74) | 25 | 0 |
| cirdan_tts.glb | cirdan | Cirdan of the Grey Havens (01, ee5a4ce4) | 25 | 180 |
| elrohir_tts.glb | elrohir | Elrohir (01, 712ba28d) | 25 | 0 |
| num_w_sword_tts.glb | num_w (sword) | Warrior of Numenor: Shield (04, 02b72168) | 25 | 180 |
| num_w_spear_tts.glb | num_w (spear) | Warrior of Numenor: Shield and spear (04, 94789940) | 25 | 180 |
| num_w_archer_tts.glb | num_w (archer) | Warrior of Numenor: Longbow (04, 17adcbe2) | 25 | 180 |
| riv_knight_tts.glb | riv_knight | 1x Rivendell Knight (01, cb692e42) | 40 | 270 |

Open: the Rivendell Warrior and Rivendell Knight models in the pack are dark cloaked or orange and teal, not the blue of the
Rivendell list. They are used as they are for now; a recolour would need the project owner's say-so (a whole-model recolour looked bad before).
The Captain of Númenor has a light rock on its base top. Not yet done: the mounted Númenor and Last Alliance riders
(Elendil, Gil-Galad and Isildur on horse, the Captain of Númenor mounted), which keep their current figures.

## Option models (added for the wargear options)
| file | option | TTS model (pack, id) | base | note |
|---|---|---|---|---|
| riv_w_banner_tts.glb | Rivendell Warrior: Banner (alternative, not linked) | Rivendell Warrior: Banner (04, 8aa88e0d) | 25 | not linked: looks different from the project owner's blue Meshy warriors; the banner shows as a badge. Comparison: /mnt/project-files/models-check/riv_w_banner_vs_meshy_blue.png |
| arwen_asfaloth_tts.glb | Arwen: Asfaloth | Arwen Undomiel: Asfaloth (01, c66fe163) | 40 | mount |
| riv_cap_horse_tts.glb | Rivendell Captain: Horse, Elf bow and Elven lance | Rivendell Captain: Horse, Elf bow and Elven lance (04, e8b5d050) | 40 | mount |
Not built, shown as icons: Knight with banner (the pack's banner model is on foot, so it is not used), shield, The One Ring.
# Bronnen modellen

Alle bestanden komen uit de MESBG Models-map van de projecteigenaar (collectie, naam, model-id uit MESBG_models.json). Texturen zijn ongewijzigd (byte voor byte). Niet te publiceren zonder akkoord van de maker, zie models-index.md.

| bestand | collectie | naam in index | model-id | SHA-256 |
|---|---|---|---|---|
| mm_morannon_warrior.glb | MESBG_Cleaned | Morannon Orc Warrior | fb5b6b8a | 03eb11b5bba1214c (turned 180°) |
| mm_orc_captain.glb | MESBG_Cleaned | Orc Commander (Mordor Orc Captain, proposal) | c9b65aef | 9c805c88058e0188 |
| mm_orc_tracker.glb | MESBG_Cleaned | Orc Tracker | 6c2b0a11 | 881acd2e8b9e556d |
| mm_ringwraith_foot.glb | MESBG_Cleaned | Ringwraith C | 6bd2e338 | 7454fca45040da71 |
| mm_ringwraith_afb.glb | MESBG_Cleaned | Ringwraith C: Armoured fell beast (60 mm and turned 90°) | 1ffd8ff4 | 7d7f6bb8ed21 |
| mm_ringwraith_horse.glb | MESBG_Cleaned | Ringwraith B: Horse | 50ad253f | ee77012b99e989c7 |
| mm_spectre.glb | MESBG_Cleaned | Spectre | a5b521e4 | a20665ddb354e868 |
| mm_witchking_afb.glb | MESBG_Cleaned | The Witch-King of Angmar A: Armoured Fell Beast, Morgul Blade | 6055b420 | a836cedb316f7d16 |
| mm_witchking_foot.glb | MESBG_Cleaned | The Witch-King of Angmar C: Morgul Blade, Two-handed weapon | b3415eff | e1873786f6c720a0 |
| mm_witchking_horse.glb | MESBG_Cleaned | The Witch-King of Angmar A: Horse, Morgul Blade | bb65d5fd | 39f829b2c9b71b80 |
| mm_orc_warrior.glb | LOTR_Evil | Orc Warrior | 8e0c6777 | 8862249696697db8 (turned 180°, output b2a257d9) |


## Legions of Mordor (lom_*)
| File | Collection | Index name | Model id | SHA-256 (prefix) | Base |
|---|---|---|---|---|---|
| lom_golden_king.glb | MESBG_Cleaned | The Golden King of Abrakhan: | 1c7d4515 | f61492697db6a0a5 | 50 mm |
| lom_haradrim_king.glb | MESBG_Cleaned | Haradrim King: | 050080ef | 05cb7cc18650a8f6 | 25 mm |
| lom_haradrim_king_horse.glb | MESBG_Cleaned | Haradrim King: Horse | 3fef6644 | 4d48814231a0da8b | 40 mm |
| lom_knight_umbar.glb | MESBG_Cleaned | The Knight of Umbar: | 46850278 | 97d81701ed22478f | 25 mm |
| lom_knight_umbar_horse.glb | MESBG_Cleaned | The Knight of Umbar: Horse | 5d83c256 | 0158a2c494b5833e | 40 mm |
| lom_betrayer.glb | MESBG_Cleaned | The Betrayer: | 86ef430a | dbd8cee927213276 | 25 mm |
| lom_betrayer_horse.glb | MESBG_Cleaned | The Betrayer: Horse | bb9c8562 | 838a42ef9149e6a2 | 40 mm |
| lom_undying.glb | MESBG_Cleaned | The Undying: | 5314ddbf | c21a71a0e4f06b89 | 25 mm |
| lom_undying_horse.glb | MESBG_Cleaned | The Undying: Horse | f2fea02c | 654959cd9a83e7b1 | 40 mm |
| lom_shadow_lord.glb | MESBG_Cleaned | The Shadow Lord: | 5d049b79 | 54fd68b5ad022df4 | 25 mm |
| lom_shadow_lord_horse.glb | MESBG_Cleaned | The Shadow Lord: Horse | 23a47c5d | 6862a48b87fb3d14 | 40 mm |
| lom_dark_marshal.glb | MESBG_Cleaned | The Dark Marshal: | d65cda2c | e86ed8f49773bdec | 25 mm |
| lom_dark_marshal_horse.glb | MESBG_Cleaned | The Dark Marshal: Horse | 2fed7e53 | 681f4977c9540ee5 | 40 mm |
| lom_dwimmerlaik.glb | MESBG_Cleaned | The Dwimmerlaik: | 7a368953 | 4a6dbeb4489650fe | 25 mm |
| lom_dwimmerlaik_horse.glb | MESBG_Cleaned | The Dwimmerlaik: Horse | 33e5264e | 713089ef9b3fad1e | 40 mm |
| lom_khamul.glb | MESBG_Cleaned | Nazgul of Dol Guldur (Khamul): | 5d95488b | 33336e94a03013a3 | 25 mm |
| lom_khamul_horse.glb | MESBG_Cleaned | Khamûl the Easterling: Horse | 9e910209 | 3ef4d4e76e0e0417 | 40 mm |
| lom_suladan.glb | MESBG_Cleaned | Suladan the Serpent Lord: (on foot) | c6b20319 | 0dd778981ba034b4 | 25 mm |
| lom_suladan_horse.glb | MESBG_Cleaned | Suladan the Serpent Lord: | fde6a847 | d06486ddf34455fe | 40 mm |
| lom_amdur.glb | MESBG_Cleaned | Amdur, Lord of Blades: | fbddb6f2 | d4a84b188ddcad61 | 25 mm |
| lom_amdur_horse.glb | MESBG_Cleaned | Amdur, Lord of Blades: Armoured Horse | 9573eaec | f7ccaf93de41e38a | 40 mm |
| lom_gothmog_warg.glb | MESBG_Cleaned | Gothmog, Lieutenant of Sauron: Warg | 6bf66a39 | d79bf26a37e38b52 | 40 mm |
| lom_royal_mumak.glb | MESBG_Cleaned | Royal War Mumak: | 516c2be9 | 596ad41ef92a52fc | 160 mm |
| lom_bn_marshal_horse.glb | MESBG_Cleaned | Black Númenórean Marshal: Armoured horse | 96463b21 | e3e37c13264d4997 | 40 mm |
| lom_haradrim_taskmaster.glb | MESBG_Cleaned | Haradrim Taskmaster: | a1a36f03 | 662e982eeaa39766 | 25 mm |
| lom_raza.glb | MESBG_Cleaned | Raza, Fang of the Serpent: | d1834739 | 5143fcc19efc6b5d | 25 mm |
| lom_hasharin.glb | MESBG_Cleaned | Hasharin: | 9083e4a0 | da2111f84a102a12 | 25 mm |
| lom_war_priest.glb | MESBG_Cleaned | Easterling War Priest | 8d96c597 | 96ed4380b2488a0e | 25 mm |
| lom_war_priest_horse.glb | MESBG_Cleaned | Easterling War Priest: Armoured Horse | 6a5b256d | 9ce147bd4c804180 | 40 mm |
| lom_kataphrakt_captain.glb | MESBG_Cleaned | Easterling Kataphrakt Captain: | f4f156fd | 634b64ebac5e3928 | 40 mm |
| lom_haradrim_chieftain.glb | MESBG_Cleaned | Haradrim Chieftain: | 5fab3333 | 2d96e4f328336ee4 | 25 mm |
| lom_dragon_knight.glb | MESBG_Cleaned | Easterling Dragon Knight: | 06b99d3f | d5d361c85014d451 | 25 mm |
| lom_dragon_knight_horse.glb | MESBG_Cleaned | Easterling Dragon Knight: Armoured Horse | 2c224ab6 | dabafe949af46bca | 40 mm |
| lom_siege_veteran.glb | MESBG_Cleaned | Mordor Orc Siege Veteran: | a7bcebf6 | 48ccaf6a7bf29021 | 25 mm |
| lom_watcher.glb | MESBG_Cleaned | Watcher of Karna: | ce8e19e0 | 56bdc44e07ea9fe7 | 25 mm |
| lom_watcher_bow.glb | MESBG_Cleaned | Watcher of Kârna: Bow | 17128c73 | 1338b3e3812373f8 | 25 mm |
| lom_merchant.glb | MESBG_Cleaned | Abrakhan Merchant Guard: | 115f257e | 796fcf5273503d67 | 25 mm |
| lom_raider_banner.glb | MESBG_Cleaned | Haradrim Raider: Banner | 409120b4 | ce9cd50fb6f83fc5 | 40 mm |
| lom_raider_bow.glb | MESBG_Cleaned | Haradrim Raider: Bow | e3e10765 | 5b48a8229648c4f6 | 40 mm |
| lom_raider_spear.glb | MESBG_Cleaned | Haradrim Raider: War Spear | 80e86f09 | 86538c8f13e56b3d | 40 mm |
| lom_bn_knight_banner.glb | MESBG_Cleaned | Black Numenorean Knight: Exchange lance for banner | 014f37c3 | cf17cd19af0d21f4 | 40 mm |
| lom_easterling_kat.glb | MESBG_Cleaned | Easterling Kataphrakt: | f09cc17f | dfcac8987f89e682 | 40 mm |
| lom_easterling_kat_banner.glb | MESBG_Cleaned | Easterling Kataphrakt: Banner | 7e8891b6 | 37ceaa3f2d5f56b5 | 40 mm |
| lom_easterling_kat_drum.glb | MESBG_Cleaned | Easterling Kataphrakt: Exchange shield for war drum | c85f8149 | 7d23f7af9efe7206 | 40 mm |
| lom_black_dragon.glb | MESBG_Cleaned | Black Dragon Warrior: | 13bc2406 | 4996ca7a3ceedcc3 | 25 mm |
| lom_black_dragon_banner.glb | MESBG_Cleaned | Black Dragon Warrior: Exchange shield for banner | 0a159132 | 64e20fb2cb8dcaef | 25 mm |
| lom_black_dragon_halberd.glb | MESBG_Cleaned | Black Dragon Warrior: Easterling Halberd | 543d4aaa | 4879e2d062f59eea | 25 mm |
| lom_morannon_banner.glb | MESBG_Cleaned | Morannon Orc Warrior: Banner | 14675ec0 | 498e2f2d41aeee21 | 25 mm |
| lom_mordor_troll_drum.glb | MESBG_Cleaned | Mordor Troll: War drum (Mordor) | 9ac7525a | 62b595ec6a873848 | 60 mm |
| lom_easterling_warrior_banner.glb | MESBG_Cleaned | Easterling Warrior: Banner | f22931a7 | 39a94ce7d0f018f7 | 25 mm |
| lom_easterling_warrior_halberd.glb | MESBG_Cleaned | Easterling Warrior: Easterling Halberd and shield | 9f418916 | 92066c87afcb889e | 25 mm |
| lom_easterling_warrior_bow.glb | MESBG_Cleaned | Easterling Warrior: Bow | 6103d535 | 99290c2aa34136ee | 25 mm |
| lom_haradrim_warrior.glb | LOTR_Evil | Haradrim Warrior | 3012cc8a | 3459bdf4c88662d5 | 25 mm |
| lom_haradrim_warrior_banner.glb | MESBG_Cleaned | Haradrim Warrior: Banner | 75f61d4b | 7b1b3ab556a22c30 | 25 mm |
| lom_haradrim_warrior_bow.glb | MESBG_Cleaned | Haradrim Warrior: Bow | 4df4c92c | 7f60c242f2f3b784 | 25 mm |
| lom_haradrim_warrior_spear.glb | MESBG_Cleaned | Haradrim Warrior: Spear | f878d622 | 74ed2c1bb839c626 | 25 mm |
| lom_easterling_captain.glb | MESBG_Cleaned | Easterling Captain: | 07677443 | 921f9550cfefbb78 | 25 mm |

## Army of Gundabad (linked 2026-12-25, the project owner said yes to linking; see the Gundabad PR)
| File | Model | Source (the project owner's MESBG pack) | Collection | Model id |
|---|---|---|---|---|
| gund_azog.glb | Azog, the Defiler: Heavy Armour | models/MESBG_Cleaned/Azog_the_Defiler_Heavy_Armour__788c6821.glb | MESBG_Cleaned | 788c6821 |
| gund_bolg.glb | Bolg, Spawn of Azog | models/MESBG_Cleaned/Bolg_Spawn_of_Azog__1ebd6b07.glb | MESBG_Cleaned | 1ebd6b07 |
| gund_bolg_warg.glb | Bolg, Spawn of Azog: Fell Warg | models/MESBG_Cleaned/Bolg_Spawn_of_Azog_Fell_Warg__0e65f49c.glb | MESBG_Cleaned | 0e65f49c |
| gund_orc_captain.glb | Gundabad Orc Captain | models/Hobbit_Evil/Gundabad_Orc_Captain__64bc4f42.glb | Hobbit_Evil | 64bc4f42 |
| gund_berserker.glb | Gundabad Berserker | models/MESBG_Cleaned/Gundabad_Berserker__8305d2fc.glb | MESBG_Cleaned | 8305d2fc |
| gund_w_shield.glb | Gundabad Orc Warrior: Shield | models/MESBG_Cleaned/Gundabad_Orc_Warrior_Shield__573f30b1.glb | MESBG_Cleaned | 573f30b1 |
| gund_w_spear.glb | Gundabad Orc Warrior: Spear | models/MESBG_Cleaned/Gundabad_Orc_Warrior_Spear__9441a63f.glb | MESBG_Cleaned | 9441a63f |
| gund_w_banner.glb | Gundabad Orc Warrior: Banner and shield (turned 180° about Y) | models/MESBG_Cleaned/Gundabad_Orc_Warrior_Banner_and_shield__0035b692.glb | MESBG_Cleaned | 0035b692 |
| gund_berserker_2h.glb | Gundabad Berserker: Two-handed weapon | models/MESBG_Cleaned/Gundabad_Berserker_Two-handed_weapon__07fd456e.glb | MESBG_Cleaned | 07fd456e |
| gund_troll_scythe.glb | Gundabad Troll: Scythe Gauntlets | models/MESBG_Cleaned/Gundabad_Troll_Scythe_Gauntlets__c0948d98.glb | MESBG_Cleaned | c0948d98 |
| gund_azog_flail.glb | Azog, the Defiler: Stone Flail, Heavy Armour | models/MESBG_Cleaned/Azog_the_Defiler_Stone_Flail_Heavy_Armour__5a1dc2ec.glb | MESBG_Cleaned | 5a1dc2ec |
| gund_troll.glb | Gundabad Troll: Crushing Club (turned 180° about Y) | models/MESBG_Cleaned/Gundabad_Troll_Crushing_Club__d46e865b.glb | MESBG_Cleaned | d46e865b |
| gund_brute.glb | Troll Brute with his Orc Commander (turned 220° about Y) | models/MESBG_Cleaned/Troll_Brute__ec301eca.glb | MESBG_Cleaned | ec301eca |
| gund_brute_riderless.glb | the same sculpt with the rider and his seat cut away and the opening closed in the Troll's skin colour | models/MESBG_Cleaned/Troll_Brute__ec301eca.glb | MESBG_Cleaned | ec301eca |
| mm_orc_captain.glb (shared file) | Orc Commander on foot; the pack's own name for this sculpt is "Orc Commander" | models/MESBG_Cleaned/Orc_Commander__c9b65aef.glb | MESBG_Cleaned | c9b65aef |
| gund_ogre.glb | Gundabad Ogre | models/MESBG_Cleaned/Gundabad_Ogre__6b2b2b21.glb | MESBG_Cleaned | 6b2b2b21 |
| gund_catapult_troll.glb | Gundabad Catapult Troll with its Goblin crew (turned 180° about Y) | models/MESBG_Cleaned/Gundabad_Catapult_Troll__b380b649.glb | MESBG_Cleaned | b380b649 |
| gund_merc_captain.glb | Goblin Mercenary Captain | models/MESBG_Cleaned/Goblin_Mercenary_Captain__8388fdbf.glb | MESBG_Cleaned | 8388fdbf |
| gund_merc.glb | Goblin Mercenary | models/Hobbit_Evil/Goblin_Mercenary__ebf841b0.glb | Hobbit_Evil | ebf841b0 |
| gund_war_bat.glb | War Bat (a bat on a rock; turned 290° about Y) | models/MESBG_Cleaned/War_Bat__04162380.glb | MESBG_Cleaned | 04162380 |

## Captain of Númenor (choice 2 of the Captain pictures, chosen by the project owner)
models/cap_num_tts.glb is now the pack's Captain of Númenor on foot, without the rock: LOTR_Good 39e4ee41, fixed with fix_model.py at 25 mm. The previous file (MESBG_Cleaned cfd14cec, with the light rock on its base) is in the git history before this commit, so it can be put back if the project owner meant option 1.

## Turned files (2026-12-25)
Turned about the vertical axis with rotate_yaw.py, so that the chest faces the enemy in the game. Only the node transforms changed; mesh and texture bytes are the same.
smaug.glb -90, moria_bs_spear.glb -90, cave_drake.glb 180, moria_balrog.glb 180, beorn.glb 180, beorn_bear.glb -120, grimbeorn_bear.glb 180, beorning.glb 180, beorning_gbow.glb 180, age/mordor_drummer.glb 180 (degrees, relative to the file before this change).

Second round, after a look at every linked file from the front and the back (rotate_yaw.py, degrees relative to the file before this change):
age/morannon_orc_spear.glb 90, age/mordor_uruk_sword.glb 180, age/mordor_warg_archer.glb 90, age/orc_tracker_archer.glb 180, age/morgul_stalker_sword.glb 180, mm_orc_tracker.glb 180, age/morannon_cap_sword.glb 180, age/morannon_cap_shield.glb 180, age/taskmaster_sword.glb 135, age/shagrat.glb 180, age/razgush.glb 180, age/gothmog.glb 135, isildur_tts.glb 180, isildur_mounted_tts.glb 180, age/tainted_fb.glb 90, age/knight_umbar_fb.glb 90, age/betrayer_fb.glb 90, age/undying_fb.glb 90, age/shadow_lord_fb.glb 90, age/dark_marshal_fb.glb 90, age/dwimmerlaik_fb.glb 90, age/khamul_fb.glb 90, cap_num_tts.glb -90, lom_golden_king.glb 180, lom_haradrim_king_horse.glb -130, lom_knight_umbar_horse.glb 180, lom_betrayer_horse.glb -90, lom_undying.glb 180, lom_undying_horse.glb 180, lom_shadow_lord_horse.glb 90, lom_dark_marshal_horse.glb 180, lom_dwimmerlaik.glb 180, lom_dwimmerlaik_horse.glb 180, lom_amdur_horse.glb 70, lom_gothmog_warg.glb -45, lom_bn_marshal_horse.glb 90, lom_haradrim_taskmaster.glb 180, lom_hasharin.glb 180, lom_war_priest_horse.glb -90, lom_easterling_captain.glb 180, lom_haradrim_chieftain.glb 180, lom_dragon_knight_horse.glb 80, lom_siege_veteran.glb 180, lom_watcher.glb 180, lom_watcher_bow.glb 180, lom_merchant.glb 180, lom_black_dragon.glb 140, lom_black_dragon_banner.glb 180, lom_morannon_banner.glb 180, lom_mordor_troll_drum.glb 180, lom_easterling_warrior_halberd.glb -90, lom_easterling_warrior_banner.glb -90, lom_haradrim_warrior.glb 145, lom_haradrim_warrior_banner.glb 180, scouts/lurtz_hero.glb 180, motw/elladan_horses.glb -90, mm_witchking_horse.glb 120, mm_ringwraith_foot.glb -30, riv_cap_horse_tts.glb 180, arwen_asfaloth_tts.glb -90, scouts/ugluk_hero.glb 180, wh/uruk_scout_archer.glb -60, wh/orc_w_spear.glb -90, wh/troll_sword.glb 180, wh/troll_spear.glb 180, wh/dun_horse_sword.glb -140, wh/frida_hero.glb -75, wh/vrasku_hero.glb -110, glorfindel_mounted_close_2k.glb 60, glorfindel_mounted_far_512.glb 60, elrond_mounted_close_1k.glb -30, elrond_mounted_far_512.glb -30.
The cavalry that was on a 25 mm base (and so drawn 1.6 times too large) was fixed again from its source at 40 mm, and turned (degrees relative to the source): moria_warg_marauder.glb -90, lom_raider_banner.glb 180, lom_raider_spear.glb 180, lom_bn_knight_banner.glb -90, lom_easterling_kat.glb -90, lom_easterling_kat_banner.glb -90, lom_easterling_kat_drum.glb 45, lom_suladan_horse.glb -90, lom_kataphrakt_captain.glb and lom_raider_bow.glb 0.

## Corsair Fleets (linked 2026-12-25)
| File | Model | Source (MESBG pack) | Collection | Model id |
|---|---|---|---|---|
| cor_dalamyr.glb | Dalamyr, Fleetmaster of Umbar (turned -95° about Y) | models/MESBG_Cleaned/Dalamyr_Fleetmaster_of_Umbar__38e0b16b.glb | MESBG_Cleaned | 38e0b16b |
| cor_delgamar.glb | Delgamar, Gatemaster of Umbar | models/MESBG_Cleaned/Delgamar_Gatemaster_of_Umbar__a0f3783c.glb | MESBG_Cleaned | a0f3783c |
| cor_captain.glb | Corsair Captain (turned -90° about Y) | models/MESBG_Cleaned/Corsair_Captain__0ea8ebe8.glb | MESBG_Cleaned | 0ea8ebe8 |
| cor_captain_xbow.glb | Corsair Captain: crossbow (turned -90° about Y) | models/MESBG_Cleaned/Corsair_Captain_Exchange_two-handed_weapon_for_crossbow__e28b3b31.glb | MESBG_Cleaned | e28b3b31 |
| cor_bosun.glb | Corsair Bo'sun (turned 180° about Y) | models/MESBG_Cleaned/Corsair_Bo_sun__0416a3c8.glb | MESBG_Cleaned | 0416a3c8 |
| cor_bosun_xbow.glb | Corsair Bo'sun: crossbow (turned 180° about Y) | models/MESBG_Cleaned/Corsair_Bo_sun_Exchange_spear_for_crossbow__d34a4b11.glb | MESBG_Cleaned | d34a4b11 |
| cor_crossbowman.glb | Corsair Crossbowman | models/MESBG_Cleaned/Corsair_Crossbowman__290a338d.glb | MESBG_Cleaned | 290a338d |
| cor_reaver.glb | Corsair Reaver (turned -135° about Y) | models/MESBG_Cleaned/Corsair_Reaver__1359838d.glb | MESBG_Cleaned | 1359838d |
| cor_umbar_bow.glb | Corsair of Umbar: Bow (turned -90° about Y) | models/MESBG_Cleaned/Corsair_of_Umbar_Bow__7cb64f73.glb | MESBG_Cleaned | 7cb64f73 |
| cor_umbar_shield.glb | Corsair of Umbar: Light shield and throwing weapons (turned -45° about Y) | models/MESBG_Cleaned/Corsair_of_Umbar_Light_shield_and_throwing_weapons__e8d76cef.glb | MESBG_Cleaned | e8d76cef |
| cor_umbar_spear.glb | Corsair of Umbar: Spear (turned 180° about Y) | models/MESBG_Cleaned/Corsair_of_Umbar_Spear__392e5299.glb | MESBG_Cleaned | 392e5299 |
| cor_ballista.glb | Corsair Ballista (turned 127° about Y) | models/MESBG_Cleaned/Corsair_Ballista__5e7d4703.glb | MESBG_Cleaned | 5e7d4703 |
| cor_siege_veteran.glb | Corsair Siege Veteran (turned -135° about Y) | models/MESBG_Cleaned/Corsair_Siege_Veteran__e5564bbe.glb | MESBG_Cleaned | e5564bbe |
| cor_siege_crew.glb | Corsair Siege Crew, listed in the pack's index as the same sculpt as the Mordor Orc Siege Crew (turned 180° about Y) | models/MESBG_Cleaned/Mordor_Orc_Siege_Crew__cf5cf56f.glb | MESBG_Cleaned | cf5cf56f |

## Units that had no model yet (2026-12-25, tools fix_model.py and rotate_yaw.py)

| File | Collection | Source model | Index id | Turned | Base |
|---|---|---|---|---|---|
| wh/chieftain_hero.glb | MESBG_Cleaned | Wild Man Chieftain | 38a6d6a2 | -90 | 25 mm |
| wh/orc_shaman_warg.glb | MESBG_Cleaned | Isengard Orc Shaman: Warg | 4026f5a0 | -90 | 40 mm |
| wh/uruk_shaman_armour.glb | MESBG_Cleaned | Uruk-hai Shaman: Armour | 7457a4ce | 180 | 25 mm |
| wh/wildman_archer.glb | Bazuso | Wildman of Dunland w/ Bow | 4c481d2a | -90 | 25 mm |
| wh/dun_war_banner.glb | MESBG_Cleaned | Dunlending Warrior: Banner | f4bf335d | 90 | 25 mm |
| wh/dun_huscarl.glb | MESBG_Cleaned | Dunlending Huscarl | 7d6e8399 | 0 | 25 mm |
| wh/dun_war_twohand.glb | MESBG_Cleaned | Dunlending Warrior: Two-handed weapon | 2b112eb3 | 180 | 25 mm |
| wh/thrydan_horse.glb | MESBG_Cleaned | Thrydan Wolfsbane: Horse | e4bac889 | 180 | 40 mm |
| wh/troll_drum.glb | MESBG_Cleaned | Isengard Troll: Swap shield for war drum | 1d2896ce | 180 | 60 mm |
| scouts/mauhur_hero.glb | MESBG_Cleaned | Mauhúr | 9d24cfdb | -90 | 25 mm |
| scouts/uruk_drummer.glb | MESBG_Cleaned | Uruk-Hai Drummer | 36625bd3 | 180 | 25 mm |
| scouts/grishnakh_hero.glb | MESBG_Cleaned | Grishnakh, Orc Captain | e8bc0646 | -135 | 25 mm |
| scouts/snaga_hero.glb | MESBG_Cleaned | Snaga, Orc Captain | 7cf021a6 | 90 | 25 mm |
| stormcaller_tts.glb | MESBG_Cleaned | Lothlórien Stormcaller | 3d97de35 | 180 | 25 mm |
| riv_storm_tts.glb | MESBG_Cleaned | Rivendell Stormcaller | 0d53e0c3 | 180 | 25 mm |
| guard_gc_banner_tts.glb | MESBG_Cleaned | Guard of the Galadhrim Court: Exchange Elven pike for banner and Elven hand weapon | f52bc40f | 180 | 25 mm |
| riv_w_banner_tts.glb | MESBG_Cleaned | Rivendell Warrior: Banner | 27ab3c30 | 0 | 25 mm |
| riv_knight_banner_tts.glb | MESBG_Cleaned | 1x Rivendell Knight: Exchange Elven lance for banner | f0c53624 | -90 | 40 mm |
| bilbo_old_tts.glb | MESBG_Cleaned | Bilbo Baggins, Ageing Hobbit: The One Ring | 2935ddae | 180 | 25 mm |
| mm_orc_warrior_banner.glb | LOTR_Evil | Orc Warrior w/ Banner | 5aa0792d | 0 | 25 mm |
| age/great_beast.glb | MESBG_Cleaned | Great Beast of Gorgoroth | d545e438 | 90 | 106 mm |
| age/war_catapult.glb | MESBG_Cleaned | Mordor War Catapult | 6e6d3f72 | -90 | 106 mm |
| age/catapult_troll.glb | MESBG_Cleaned | Mordor Troll Catapult | 0b26a323 | 0 | 60 mm |
| age/siege_bow.glb | MESBG_Cleaned | Mordor Siege Bow | 0416ecb9 | 90 | 40 mm |
| age/siege_crew.glb | MESBG_Cleaned | Mordor Orc Siege Crew | cf5cf56f | 180 | 25 mm |
| age/black_guard_banner.glb | MESBG_Cleaned | Black Guard of Barad-dûr: Exchange shield for banner | a28acb7e | -90 | 25 mm |

Files that serve more than one unit or option: lom_royal_mumak.glb for both Mûmaks (the pack's other Mûmak is the same sculpt with a spoiled texture, removed),
lom_siege_veteran.glb for both Siege Veterans, age/mordor_warg_archer.glb for every weapon of the Mordor Warg Rider, wh/wildman_sword.glb for every Wild Man except the bowman.
The pack has no model of their own for three Heroes, so the project owner chose a lookalike: The Tainted (on foot and on his horse; the pack has only his Fell Beast) uses the Ringwraith (mm_ringwraith_foot.glb, mm_ringwraith_horse.glb), the Haradrim Commander uses the Haradrim Chieftain (lom_haradrim_chieftain.glb), and the Isengard Orc Shaman on foot uses the Angmar Orc Shaman (age/mordor_shaman.glb, also used by the Mordor Orc Shaman). Every unit of the open lists now has a sculpt.

The Commanders of the Mûmakil (25 mm): lom_mahud_beastmaster.glb is Mahud_Beastmaster_Chieftain__4e1dcaba (MESBG_Cleaned), turned 180. lom_mumak_war_leader.glb is the rider of Mumak_Warleader__ad95e360 (LOTR_Evil), taken off his Mûmak and given a base of his own, turned -90.

Leftover pieces of the pack's own brown base stuck out beside or through the grass on 25 files. They are no longer drawn (their triangles were made empty; textures and vertices are unchanged): age/catapult_troll, age/great_beast, age/mordor_cap_sword, age/muzgur, age/orc_commander, age/razgush, age/war_catapult, age/zagdush, cave_drake, lom_black_dragon, lom_black_dragon_banner, lom_gothmog_warg, lom_kataphrakt_captain, lom_raider_banner, lom_royal_mumak, mm_orc_captain, mm_witchking_horse, moria_cave_troll, moria_groblog, smaug, wh/chieftain_hero, wh/dun_war_banner, wh/grima_hero, wh/saruman_hero, wh/wildman_archer.
