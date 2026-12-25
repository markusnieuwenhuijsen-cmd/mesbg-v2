# Army of the Great Eye: model sources (batch 1: warriors)

All models come from MESBG_Cleaned, except the Mordor Orc (LOTR_Evil, the same model as Minas Morgul in PR 51). Sculpt textures are the original JPEG bytes (checked by SHA-256 in tools/fix_model.py). Bases are rebased to the rule size with the dark rim and grass. Far and close use the same file.

| File | Unit | Source (index id) | Base |
|---|---|---|---|
| mordor_orc_archer.glb | Mordor Orc (bow) | LOTR_Evil Orc Warrior (8e0c677727449f32) | 25 mm |
| morannon_orc_sword.glb | Morannon Orc Warrior | Morannon Orc Warrior (fb5b6b8abb6d6954) | 25 mm |
| morannon_orc_spear.glb | Morannon Orc Warrior, spear | Morannon Orc Warrior: Spear (a7e8f4b2a79ebe9a) | 25 mm |
| mordor_uruk_sword.glb | Mordor Uruk-hai | Mordor Uruk-Hai (103c039883077c64) | 25 mm |
| mordor_uruk_twohand.glb | Mordor Uruk-hai, two-handed | Mordor Uruk-Hai: Two-handed weapon (193360d50e97637a); turned 180° | 25 mm |
| black_guard_sword.glb | Black Guard of Barad-dûr | Black Guard of Barad-dûr (4572dab5b8ce00bd) | 25 mm |
| bn_warrior_sword.glb | Black Númenórean Warrior | Black Numenorean Warrior (36d89e028e385699); turned 180° | 25 mm |
| mordor_warg_archer.glb | Mordor Warg Rider (bow) | Mordor Warg Rider: Orc bow (3394b1d5d7864e91) | 40 mm (mount) |
| mordor_troll_sword.glb | Mordor Troll | Mordor Troll (dddf406c31409707) | 60 mm |
| orc_tracker_archer.glb | Orc Tracker | Orc Tracker (6c2b0a112f53754a) | 25 mm |
| morgul_stalker_sword.glb | Morgul Stalker | Morgul Stalker (efc34bfdb2a2a980) | 25 mm |

Open: black_guard_sword faces away from the camera on the front sheet; turning it did not clearly help, so it is left unturned. Bn knight (mounted) is not in this batch.

## Batch 2: captains (MESBG_Cleaned)
| File | Unit | Source (index id) | Base |
|---|---|---|---|
| uruk_cap_m_sword.glb | Mordor Uruk-hai Captain | Mordor Uruk-hai Captain (77ac57fb3e41aca6); turned 180° | 25 mm |
| uruk_cap_m_twohand.glb | Mordor Uruk-hai Captain, two-handed | Mordor Uruk-hai Captain: Two-handed weapon (65dd7927a9f9fd47); turned 180° | 25 mm |
| morannon_cap_sword.glb | Morannon Orc Captain | Morannon Orc Captain (19624ccbcf6b10f8) | 25 mm |
| morannon_cap_shield.glb | Morannon Orc Captain, shield | Morannon Orc Captain: Shield (a84610b3e6131cfa) | 25 mm |
| bg_cap_sword.glb | Captain of the Black Guard | Captain of the Black Guard (bc047a4883b1afeb) | 25 mm |
| troll_chief_sword.glb | Mordor Troll Chieftain | Mordor Troll Chieftain (1523a8e046eff7a9); turned 180° from the upload, matching the Minas Morgul and Black Gate Troll Chieftain (checked in game beside a Lothlórien Warrior) | 60 mm |
| mordor_cap_sword.glb | Mordor Orc Captain | Orc Commander (c9b65aef60d28e25), same file as PR 51 | 25 mm |
| taskmaster_sword.glb | Mordor Orc Taskmaster | Mordor Orc Taskmaster (f3e5d404a5a12763); turned 180° | 25 mm |

Open: check the Troll Chieftain against PR 51 before merging; the Captain of the Black Guard is kept unturned (the ±90° tests were not clearly better).

## Batch 3, part 1: Heroes on Fell Beast (60 mm mount base, not yet turned or checked in game)

| File | Unit | Source (LOTR_Evil or Cleaned, id) | Base |
|---|---|---|---|
| witchking_fb.glb | The Witch-king of Angmar (Armoured Fell Beast, Morgul Blade) | Cleaned, 6055b420 | 60 mm |
| knight_umbar_fb.glb | The Knight of Umbar on Fell Beast | LOTR_Evil, da16af5f | 60 mm |
| betrayer_fb.glb | The Betrayer on Fell Beast | LOTR_Evil, 372caebb | 60 mm |
| undying_fb.glb | The Undying on Fell Beast | LOTR_Evil, 2887d769 | 60 mm |
| shadow_lord_fb.glb | The Shadow Lord on Fell Beast | LOTR_Evil, 08bf2770 | 60 mm |
| dark_marshal_fb.glb | The Dark Marshal on Fell Beast | LOTR_Evil, 53b7b630 | 60 mm |
| dwimmerlaik_fb.glb | The Dwimmerlaik on Fell Beast | LOTR_Evil, d5d8b9cb | 60 mm |
| tainted_fb.glb | The Tainted on Fell Beast | LOTR_Evil, 739b7789 | 60 mm |
| khamul_fb.glb | Khamul the Easterling on Fell Beast | LOTR_Evil, aa7be7b5 | 60 mm |

Twijfelgeval: the fell-beast riders exist only in LOTR_Evil, so the Witch-king (Cleaned) is the only one from MESBG_Cleaned. Turn and in-game check still to do.

## Batch 3, part 2: Foot Heroes (MESBG_Cleaned; not yet turned or checked in game)

| File | Unit | Source (Cleaned id) | Base |
|---|---|---|---|
| shagrat.glb | Shagrat, Captain of Cirith Ungol | e5e01ead | 25 mm |
| gorbag.glb | Gorbag, Orc Captain | f60fb218 | 25 mm |
| zagdush.glb | Zagdush, Orc Captain | 5553057b | 25 mm |
| goroth.glb | Goroth, Captain of the Morannon | f74d195b | 25 mm |
| mouth.glb | The Mouth of Sauron | 84cc3e62 | 25 mm |
| orc_commander.glb | Orc Commander (rides the Great Beast of Gorgoroth) | MESBG_Cleaned 941, Orc_Commander | 25 mm |
| shelob.glb | Shelob | 56c9e800 | 80 mm |
| kardush.glb | Kardûsh the Firecaller | 9a7a70c0 | 25 mm |
| razgush.glb | Razgûsh, War Leader of the North | a530ac05 | 25 mm |

Sculpt hash OK for all nine. Turns and in-game checks still to do.

## Batch 3, part 3: remaining Heroes (25 mm bases; not yet turned or checked in game)

| File | Unit | Source | Base |
|---|---|---|---|
| guritz.glb | Guritz, Master of Reserves | Cleaned, c0dfadb5 | 25 mm |
| muzgur.glb | Muzgûr, Orc Shaman | Cleaned, a376fc63 | 25 mm |
| mordor_shaman.glb | Mordor Orc Shaman | Cleaned, Angmar Orc Shaman c0d8764e | 25 mm |
| mordor_drummer.glb | Mordor Orc Drummer | Cleaned, 38230734 | 25 mm |
| bg_drummer.glb | Black Guard Drummer | Cleaned, 5076cdc2 | 25 mm |
| enforcer.glb | Gothmog's Enforcer | Cleaned, f1101dba | 25 mm |
| bn_marshal.glb | Black Numenorean Marshal w/ 2H Weapon | LOTR_Evil, e025d72f | 25 mm |
| wraith_c.glb | Ringwraith C | Cleaned, 6bd2e338 (2,713 triangles, low) | 25 mm |
| gothmog.glb | Gothmog | LOTR_Evil, e0f6afa4 (4,193 triangles, low) | 25 mm |

Twijfelgevallen: Gothmog and Wraith C are very low in triangles, so they may look rough; check in game. Black Numenorean Marshal comes from LOTR_Evil, not MESBG_Cleaned.

Mordor Warg sword: no plain Mordor Warg Rider sword model in the index. The Warg Marauder (314cad97) is a Moria unit, so it is not used; the Mordor Warg sword stays code-built and is listed for the project owner.

Bn Warrior (Great Eye): this file is bn_warrior_ge_sword.glb, a separate copy from the Legions file bn_warrior_sword.glb on main. It is turned 180° to face Good. Kept apart because the two armies had different files.
