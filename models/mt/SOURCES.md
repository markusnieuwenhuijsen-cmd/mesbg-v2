# Minas Tirith: model sources

Each file is the TTS pack model, rebased with tools/fix_model.py (base disc, grass rim, original sculpt JPEG restored). The sculpt hash check passed for warrior_mt.glb only; the other four were written without a printed check and need one before the models are relied on.
Facing: each file was turned 180° about the vertical axis (tools/rotate_yaw.py) after the first close-up sheet showed the wrong side. The second sheet (models-check/facing-minas-tirith-first5.png) shows Captain, Warrior and Citadel Guard with face or chest to the opponent and back to our side. Knight and Guard of the Fountain Court are not clear enough on that sheet to call correct.

| File | Unit (engine id) | Pack model | Pack collection | Base |
|---|---|---|---|---|
| cap_mt.glb | Captain of Minas Tirith (cap_mt) | Captain of Minas Tirith | LOTR_Good | 25 mm |
| warrior_mt.glb | Warrior of Minas Tirith (w_mt) | Warrior of Minas Tirith | LOTR_Good | 25 mm |
| knight_mt.glb | Knight of Minas Tirith (knight_mt) | Knight of Minas Tirith (mounted) | LOTR_Good | 40 mm |
| fountain_guard.glb | Guard of the Fountain Court (fountain_guard) | Guard of the Fountain Court | LOTR_Good | 25 mm |
| citadel_guard.glb | Citadel Guard (citadel_guard) | Citadel Guard: Longbow | MESBG_Cleaned | 25 mm |

Open: the Heroes have no file yet (code-built). Pack model IDs were not recorded here; add them from MESBG_models.json before merging.
Rights: the source models come from the MESBG Models pack, which the index marks as having no reuse licence. Keep this branch draft until Markus confirms that they may stay in the repo.
