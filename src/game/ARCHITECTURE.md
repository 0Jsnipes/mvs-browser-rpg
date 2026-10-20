# Game boundaries

- `core` owns player input and the R3F world loop. It reads input and updates Three.js and Rapier objects without publishing frame state through React.
- `combat` contains deterministic action, combo, damage, and cooldown rules that do not depend on React or Three.js.
- `characters` contains procedural character views and character-specific presentation.
- `world` contains the training yard and its physical props.
- `quests` contains objective and prerequisite definitions plus a deterministic event engine; quest content lives under `content/quests`.
- `progression` owns reusable XP, level, and attribute rules. The separate `progressStore` publishes durable player progress without duplicating combat health.
- `dialogue` defines reusable speaker and choice types; dialogue text lives under `content/dialogue`.
- `story` owns chapter and mission event progression, checkpoints, chapter history, and persisted timed objectives. Chapter, interaction, dialogue, and cutscene registries live under `content`.
- `saves` encodes a versioned profile allowlist to local storage. It excludes runtime combat state, Rapier bodies, and Three.js objects.
- `content` holds data definitions that gameplay systems consume.
- `stores` publishes low-frequency combat/menu state to the HUD and keeps persistent progression in its own store.
