# Minas Tirith: model sources

Each file is the TTS pack model, rebased with tools/fix_model.py (base disc, grass rim, original sculpt JPEG restored; the sculpt SHA-256 matches the source).
Facing: each file is turned 180° about the vertical axis (tools/rotate_yaw.py), so that the opponent sees the face or chest and our side sees the back. Checked with the close-up sheet (two views per figure).

| File | Unit (engine id) | Pack model | Pack collection | Base |
|---|---|---|---|---|
| cap_mt.glb | Captain of Minas Tirith (cap_mt) | Captain of Minas Tirith (a7b2f020) | LOTR_Good | 25 mm |
| warrior_mt.glb | Warrior of Minas Tirith (w_mt) | Warrior of Minas Tirith (480c290d) | LOTR_Good | 25 mm |
| knight_mt.glb | Knight of Minas Tirith (knight_mt) | Knight of Minas Tirith (a128e8bd), mounted | LOTR_Good | 40 mm (horse) |
| fountain_guard.glb | Guard of the Fountain Court (fountain_guard) | Guard of the Fountain Court (89300d56) | LOTR_Good | 25 mm |
| citadel_guard.glb | Citadel Guard (citadel_guard) | Citadel Guard: Longbow (53444d4b) | MESBG_Cleaned | 25 mm |

Open: the Knight and the Guard of the Fountain Court were judged unclear from the opponent's view (see the close-up sheet). The Heroes have no file yet (code-built).
Warriors of one kind should come from one collection: the Warrior, Knight and Fountain Guard come from LOTR_Good; the Citadel Guard is the only MESBG_Cleaned foot Citadel model in the index.
