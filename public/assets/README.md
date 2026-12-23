# Character models

`characters.glb` is a texture-free, low-poly character pack authored with faceted and softly beveled Three.js primitives. It includes Quinn, Griff, the academy instructor, a cadet, a generic vampire faction combatant, the training dummy, and a procedural Dalki fallback. Rebuild it with `npm run assets:characters`.

`dalki.glb` is the textured story-combat Dalki model. Its 850k-triangle source was simplified to about 42.5k triangles, compressed with Meshopt, and resized to a 1024px WebP base-color texture. The final file is about 476 KB (465 KiB). React Three Drei's existing GLTF loader enables the Meshopt decoder; no runtime dependency was added.

The models use a shared Y-up scale, face toward negative Z, and stand at ground level. Quinn's GLB arm groups are named `arm_L` and `arm_R` for combat and walk motion; leg groups `leg_L` and `leg_R` drive a simple gait. The training dummy's chest mesh is named `dummy_chest` for the arena hit flash. Rapier colliders and combat rules remain in the game code.

The Dalki is a generic game interpretation rather than a canonical character portrait. None of the models has a skin-weighted skeleton or authored walk cycle; the character controller drives movement and the player swing pivots.

`candidates/quinn-a-pose.glb` is a single-figure, textured Meshy Quinn candidate. Its companion `candidates/quinn-a-pose-preview.png` shows the approved A-pose. The GLB is about 16.8 MiB and contains one mesh with no skeleton, named arm/leg pivots, or animation channels, so it is not wired into the controllable combat character yet. The current Quinn in `characters.glb` stays active to preserve combat motion until a rigged version is ready.

## Asset source and license record

- `characters.glb` is generated in-repository by `scripts/generate-character-models.mjs` from procedural Three.js geometry. No external model license applies to this authored placeholder pack.
- `dalki.glb` is an existing textured Meshy-generated model introduced with the campaign asset commit. Its original source page and specific license terms are not recorded in this repository; verify those terms before redistributing the asset outside this private prototype.
- `candidates/quinn-a-pose.glb` is an existing Meshy-generated candidate. Its source page and specific license terms are not recorded here. It remains an unreferenced, non-playable candidate.
- This visuals branch adds no external assets or asset-download dependencies.
