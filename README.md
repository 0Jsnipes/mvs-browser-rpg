# MVS Browser RPG

A desktop browser prototype for third-person movement and real-time combo combat. Phase 1 is a procedural academy training yard with a trainee, sparring construct, and a small combat HUD.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Click the yard to lock the pointer. Press `Escape` to release it. Press `Tab` to open and close the Vampire System; Escape also closes an open panel.

## Controls

- `W A S D`: move relative to the camera
- Mouse: orbit the follow camera
- `Space`: jump
- `Shift`: dodge (costs stamina and has a cooldown)
- Left mouse: three-hit light chain
- Right mouse: heavy attack, or a light-to-heavy finisher during the combo window
- `R`: reset the sparring construct
- `~`: open or close the developer arena panel
- `E`: speak with Instructor Vale when close by
- `Tab`: open or close the Vampire System

The target pursues the player and signals its melee windup with an amber ring. The target can be reset from the HUD after defeat. Instructor Vale offers a clearly marked prototype combat-training quest. Quest XP and progress persist in browser local storage; the new-game action resets saved progress without resetting combat state.

## Project layout

- `src/game/core`: input and frame-rate gameplay loop
- `src/game/combat`: deterministic combat, damage, and cooldown rules
- `src/game/characters`: procedural character views
- `src/game/world`: procedural yard and physical boundaries
- `src/game/progression`, `quests`, `dialogue`, `saves`: progression rules and durable save data
- `src/content`: reusable abilities, characters, quest/dialogue, and chapter definitions
- `src/components/hud`: low-frequency React HUD
- `src/stores`: Zustand state shared with the HUD
- `tests`: combat, quest, progression, and save unit tests

## Checks

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

This phase uses procedural geometry only. Its academy exercises are non-canon prototypes pending an approved MVS chapter outline. Blood and shadow abilities remain locked behind future level, quest, and chapter requirements. There is no login, multiplayer, backend, or full inventory yet.
