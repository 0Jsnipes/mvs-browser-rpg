# Game boundaries

- `core` owns player input and the R3F world loop. It reads input and updates Three.js and Rapier objects without publishing frame state through React.
- `combat` contains deterministic action, combo, damage, and cooldown rules that do not depend on React or Three.js.
- `characters` contains procedural character views and character-specific presentation.
- `world` contains the training yard and its physical props.
- `progression`, `quests`, `dialogue`, and `saves` are reserved for later phases.
- `content` holds data definitions that gameplay systems consume.
- `stores` publishes low-frequency combat and menu state to the HUD.
