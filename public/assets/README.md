# Character models

`characters.glb` is a texture-free, low-poly character pack authored with faceted and softly beveled Three.js primitives. It includes Quinn, Griff, the academy instructor, a cadet, a generic vampire faction combatant, the training dummy, and a procedural Dalki fallback. Rebuild it with `npm run assets:characters`.

`dalki.glb` is the textured story-combat Dalki model. Its 850k-triangle source was simplified to about 42.5k triangles, compressed with Meshopt, and resized to a 1024px WebP base-color texture. The final file is about 476 KiB. React Three Drei's existing GLTF loader enables the Meshopt decoder; no runtime dependency was added.

The models use a shared Y-up scale, face toward negative Z, and stand at ground level. Quinn's GLB arm groups are named `arm_L` and `arm_R` for combat and walk motion; leg groups `leg_L` and `leg_R` drive a simple gait. The training dummy's chest mesh is named `dummy_chest` for the arena hit flash. Rapier colliders and combat rules remain in the game code.

The Dalki is a generic game interpretation rather than a canonical character portrait. None of the models has a skin-weighted skeleton or authored walk cycle; the character controller drives movement and the player swing pivots.
