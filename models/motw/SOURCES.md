# Men of the West models: sources

These sculpts come from the Tabletop Simulator Steam Workshop collections in the index MESBG_models.json
(the project owner's PC, 2026-12-24). They were converted to GLB, textures kept, facing and bases adjusted in our files.
The original makers and licences are not confirmed in the index (see the index README). Remove a file, or the
whole folder, if a maker objects.

Collection: MESBG_Cleaned for all files. Steam Workshop id = source_id.

| File | Unit in index | Collection | Steam id | Pack |
|---|---|---|---|---|
| aragorn.glb | Aragorn, King Elessar | MESBG_Cleaned | 3517347780 | MESBG_Modellen_01.zip |
| cap_mt.glb | Captain of Minas Tirith | MESBG_Cleaned | 3517347780 | MESBG_Modellen_01.zip |
| cap_rohan.glb | Captain of Rohan | MESBG_Cleaned | 3517347780 | MESBG_Modellen_01.zip |
| imrahil.glb | Prince Imrahil | MESBG_Cleaned | 3517347780 | MESBG_Modellen_04.zip |
| beregond.glb | Beregond, Guard of the Citadel | MESBG_Cleaned | 3517347780 | MESBG_Modellen_01.zip |
| cap_da.glb | Captain of Dol Amroth | MESBG_Cleaned | 3517347780 | MESBG_Modellen_01.zip |
| gandalf.glb | Gandalf the White | MESBG_Cleaned | 3517347780 | MESBG_Modellen_02.zip |
| gimli.glb | Gimli, Son of Gloin | MESBG_Cleaned | 3517347780 | MESBG_Modellen_02.zip |
| gwaihir.glb | Gwaihir | MESBG_Cleaned | 3517347780 | MESBG_Modellen_02.zip |
| merry.glb | Meriadoc Brandybuck | MESBG_Cleaned | 3517347780 | MESBG_Modellen_03.zip |
| pippin.glb | Peregrin Took, Guard of the Citadel | MESBG_Cleaned | 3517347780 | MESBG_Modellen_04.zip |
| eomer.glb | Eomer, Marshal of the Riddermark: Firefoot | MESBG_Cleaned | 3517347780 | MESBG_Modellen_01.zip |
| eagle.glb | Great Eagle | MESBG_Cleaned | 3517347780 | MESBG_Modellen_02.zip |
| knight_da.glb | Knight of Dol Amroth | MESBG_Cleaned | 3517347780 | MESBG_Modellen_03.zip |
| maa_da.glb | Man-at-arms of Dol Amroth | MESBG_Cleaned | 3517347780 | MESBG_Modellen_03.zip |
| w_mt.glb | Warrior of Minas Tirith: Shield | MESBG_Cleaned | 3517347780 | MESBG_Modellen_04.zip |
| w_rohan.glb | Warrior of Rohan: Shield | MESBG_Cleaned | 3517347780 | MESBG_Modellen_04.zip |

## eomer_foot.glb
- Eomer w/ spear (foot), LOTR_Good, index id c998382a, file models/LOTR_Good/Eomer_w_spear__c998382a.glb in MESBG_Modellen_05. Base 25 mm via fix_model.py (sculpt hash OK). Used for the foot Eomer hero; eomer.glb stays for the mounted Eomer.

## legolas.glb, elladan.glb, elladan_horses.glb
- Legolas Greenleaf (MESBG_Cleaned bf9bfae7), Elladan (25c77eb7), Elladan Horses (42109db3, MESBG_Cleaned). Base 40 mm via fix_model.py, sculpt hash OK. Legolas's horse option has no mounted file yet.
- legolas_horse.glb: rotated 270 degrees on the root node (rotate_yaw.py) so the horse's head points at the enemy (checked from the opponent side; 0, 90, 180 compared in /mnt/project-files/models-check/motw-legolas-horse-angles.png).
