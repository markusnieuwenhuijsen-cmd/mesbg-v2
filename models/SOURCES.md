# Models from the combined branch

# Sources of the sculpted model files in models/

| File | Model | Source (Markus's MESBG pack) | Collection | Workshop id | Model id | Notes |
|---|---|---|---|---|---|---|
| smaug.glb | Smaug | models/MESBG_Cleaned/Smaug__faeb7bd5.glb | MESBG_Cleaned | 3517347780 | faeb7bd54011262b | Sculpt texture is the original JPEG, byte for byte (sha256 a51accbf22a5ceaa). Base rebuilt with tools/base/rebase4.py to a round 182 mm base: grass top from the Elf grass, dark rim. Used for far and close view. |

Meshy models (Elves) are listed in their own pull requests.
Licence: the MESBG pack's makers are not identified in the index. Public use was agreed by Markus on 2026-12-24 ("Iedereen die de site gebruikt mag ze gebruiken"); see the pack's index README before reusing them elsewhere.

| dragon.glb | Dragon (Dragons of the North, Moria) | models/MESBG_Cleaned/Dragon_Breathe_Fire_Fly_Superior_Intellect__945178b8.glb | MESBG_Cleaned | 3517347780 | 945178b8dd2e0f12 | One model for every option combination (options are badges). Base rebuilt to a round 130 mm base; the sculpt's JPEG texture is byte for byte (sha256 67c034d7323d65ee). |
| cave_drake.glb | Cave Drake (Moria, Dragons of the North) | models/MESBG_Cleaned/Cave_Drake__2414c368.glb | MESBG_Cleaned | 3517347780 | 2414c368292a46d7 | Base rebuilt to a round 100 mm base; the sculpt's JPEG texture is byte for byte (sha256 04f6ae5928db9457). Doubt: the file has a stone pillar (mesh part "Custom_Model", about 3.9 tall) that is kept as delivered. |

## Moria and Depths of Moria (MESBG_Cleaned, Markus's pack, collection id 3517347780)

Each file: the sculpt's JPEG texture restored byte for byte (hash checked by tools/fix_model.py); base rebuilt to the list's base size.

| File | Unit | Pack file | Model id |
|---|---|---|---|
| moria_durburz.glb | Durbûrz, Goblin-King | Durburz_Goblin-King_of_Moria__1a0d15cc.glb | 1a0d15cc |
| moria_druzhag.glb | Drúzhag, The Beastcaller | Druzhag_The_Beastcaller__37ef42ef.glb | 37ef42ef |
| moria_groblog.glb | Gróblog | Groblog__f1ea021c.glb | f1ea021c |
| (not linked) | Ashrak: the only pack model (Ashrak__bae08092.glb) reads as a heap of rock and bone at close range; left out until a better model is found. Ashrak stays code-built. | Ashrak__bae08092.glb | bae08092 |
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
| moria_warg_marauder.glb | Warg Marauder (the Warg with three riders, 25 mm) | Warg_Maruader__314cad97.glb | 314cad97 |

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

Source: Markus's supplied TTS model pack (MESBG_Modellen_01 to _05 in /mnt/project-files/models-src/). The pack's index
(MESBG_Index, README) records the TTS Workshop collections and states that no publication or reuse licence has been
established. Markus decided on 2026-12-24 (16:12 to 16:47Z) that the models may be used on the site, and that his own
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
| elladan_tts.glb | elladan | Elladan (01, 25c77eb7) | 25 | 0 |
| elrohir_tts.glb | elrohir | Elrohir (01, 712ba28d) | 25 | 0 |
| num_w_sword_tts.glb | num_w (sword) | Warrior of Numenor: Shield (04, 02b72168) | 25 | 180 |
| num_w_spear_tts.glb | num_w (spear) | Warrior of Numenor: Shield and spear (04, 94789940) | 25 | 180 |
| num_w_archer_tts.glb | num_w (archer) | Warrior of Numenor: Longbow (04, 17adcbe2) | 25 | 180 |
| riv_knight_tts.glb | riv_knight | 1x Rivendell Knight (01, cb692e42) | 40 | 270 |

Open: the Rivendell Warrior and Rivendell Knight models in the pack are dark cloaked or orange and teal, not the blue of the
Rivendell list. They are used as they are for now; a recolour would need Markus's say-so (a whole-model recolour looked bad before).
The Captain of Númenor has a light rock on its base top. Not yet done: the mounted Númenor and Last Alliance riders
(Elendil, Gil-Galad and Isildur on horse, the Captain of Númenor mounted), which keep their current figures.

## Option models (added for the wargear options)
| file | option | TTS model (pack, id) | base | note |
|---|---|---|---|---|
| riv_w_banner_tts.glb | Rivendell Warrior: Banner (alternative, not linked) | Rivendell Warrior: Banner (04, 8aa88e0d) | 25 | not linked: looks different from Markus's blue Meshy warriors; the banner shows as a badge. Comparison: /mnt/project-files/models-check/riv_w_banner_vs_meshy_blue.png |
| arwen_asfaloth_tts.glb | Arwen: Asfaloth | Arwen Undomiel: Asfaloth (01, c66fe163) | 40 | mount |
| riv_cap_horse_tts.glb | Rivendell Captain: Horse, Elf bow and Elven lance | Rivendell Captain: Horse, Elf bow and Elven lance (04, e8b5d050) | 40 | mount |
Not built, shown as icons: Knight with banner (the pack's banner model is on foot, so it is not used), shield, The One Ring.
# Bronnen modellen

Alle bestanden komen uit de MESBG Models-map van Markus (collectie, naam, model-id uit MESBG_models.json). Texturen zijn ongewijzigd (byte voor byte). Niet te publiceren zonder akkoord van de maker, zie models-index.md.

| bestand | collectie | naam in index | model-id | SHA-256 |
|---|---|---|---|---|
| mm_drummer.glb | MESBG_Cleaned | Mordor Orc Drummer | 38230734 | 260aae3957c8fc37 |
| mm_kardush.glb | MESBG_Cleaned | Kardûsh the Firecaller | 9a7a70c0 | 64fd712320316174 |
| mm_morannon_captain.glb | MESBG_Cleaned | Morannon Orc Captain | 9ea30087 | 322ded5ee64d1216 |
| mm_morannon_warrior.glb | MESBG_Cleaned | Morannon Orc Warrior | fb5b6b8a | 03eb11b5bba1214c |
| mm_mordor_troll.glb | MESBG_Cleaned | Mordor Troll | dddf406c | 24c0dfab5ff6f598 |
| mm_morgul_stalker.glb | MESBG_Cleaned | Morgul Stalker | efc34bfd | 50b6f526677edafa |
| mm_orc_captain.glb | MESBG_Cleaned | Orc Commander (Mordor Orc Captain, proposal) | c9b65aef | 9c805c88058e0188 |
| mm_orc_tracker.glb | MESBG_Cleaned | Orc Tracker | 6c2b0a11 | 881acd2e8b9e556d |
| mm_ringwraith_foot.glb | MESBG_Cleaned | Ringwraith C | 6bd2e338 | 7454fca45040da71 |
| mm_ringwraith_horse.glb | MESBG_Cleaned | Ringwraith B: Horse | 50ad253f | ee77012b99e989c7 |
| mm_spectre.glb | MESBG_Cleaned | Spectre | a5b521e4 | a20665ddb354e868 |
| mm_taskmaster.glb | MESBG_Cleaned | Mordor Orc Taskmaster | f3e5d404 | 051f1e022004fca5 |
| mm_witchking_afb.glb | MESBG_Cleaned | The Witch-King of Angmar A: Armoured Fell Beast, Morgul Blade | 6055b420 | a836cedb316f7d16 |
| mm_witchking_foot.glb | MESBG_Cleaned | The Witch-King of Angmar C: Morgul Blade, Two-handed weapon | b3415eff | e1873786f6c720a0 |
| mm_witchking_horse.glb | MESBG_Cleaned | The Witch-King of Angmar A: Horse, Morgul Blade | bb65d5fd | 39f829b2c9b71b80 |
| mm_orc_warrior.glb | LOTR_Evil | Orc Warrior | 8e0c6777 | 8862249696697db8 |
| bg_mouth.glb | MESBG_Cleaned | The Mouth of Sauron: | 84cc3e62 | fdd0fe281ee8e898 |
| bg_troll_chief.glb | MESBG_Cleaned | Mordor Troll Chieftain: | 1523a8e0 | 34fd468a64d982c5 |
