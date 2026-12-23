# Game boundaries

- `core` owns player input and the R3F world loop. It reads input and updates Three.js and Rapier objects without publishing frame state through React.
- `combat` contains deterministic action, combo, damage, and cooldown rules that do not depend on React or Three.js.
- `characters` contains character views and character-specific presentation. Character assets use local negative Z as forward; Rapier bodies remain yaw-neutral and visual pivots own facing. Imported assets with a different authored forward direction use a registry offset. `characterRegistry.ts` records GLB sources, scale, collision dimensions, material variants, animation clips, and fallbacks. `CharacterModel` skeleton-clones rigged assets, blends mapped clips from state refs, and disposes cloned materials; current procedural motions remain the fallback while no source GLB contains usable rig clips. The procedural pack in `public/assets/characters.glb` is rebuilt with `npm run assets:characters`; story combat lazy-loads the separately optimized, textured `public/assets/dalki.glb`. `StoryActor` turns a story NPC toward Quinn during an active in-range interaction. Physics colliders, combat rules, and story progression stay independent of the rendered model.
- `world` contains reusable story environments, the developer training yard, and their visual props. Story combat uses the active mission's location and generic bounds; the training yard remains the separate developer arena.
- `quests` contains objective and prerequisite definitions plus a deterministic event engine; quest content lives under `content/quests`.
- `progression` owns reusable XP, level, and attribute rules. The separate `progressStore` publishes durable player progress without duplicating combat health.
- `dialogue` defines reusable speaker and choice types; dialogue text lives under `content/dialogue`.
- `story` owns chapter and mission event progression, checkpoints, chapter history, combat encounter data, and persisted timed objectives. Chapter, interaction, dialogue, and cutscene registries live under `content`; the campaign currently runs from Quinn's opening through the start of the full Dalki war.
- `saves` encodes a versioned profile allowlist to local storage. It excludes runtime combat state, Rapier bodies, and Three.js objects.
- `content` holds data definitions that gameplay systems consume.
- `stores` publishes low-frequency combat/menu state to the HUD and keeps persistent progression in its own store.
