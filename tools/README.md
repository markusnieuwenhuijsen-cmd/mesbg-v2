# tools/

Scripts that prepared the 3D models in `models/`. The app does not load anything from this folder, and `npm test` does not run it.

- `tools/pack_models.mjs`: the last step for every file in `models/`. It packs the mesh and the pictures without a visible difference; the top of the file says how to use it.
- `tools/base/*.py`: Python scripts (need `numpy`, `trimesh` and `Pillow`). They cut, decimate, recolour and place the bases of the sculpted figures. Some scripts have a comment at the top that says what they do and how to call them; for the others, read the code first.
- `tools/base/quantize_far.cjs`: Node script for `@gltf-transform/core` (not in the game's `package.json`). It quantises a far-distance GLB.

Run a script on copies of the models, never on the originals, and check the result in the game before you commit a new file to `models/`.
