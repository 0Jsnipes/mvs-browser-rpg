# MVS Browser RPG

A desktop browser prototype for third-person movement and real-time combo combat. Phase 1 is a procedural academy training yard with a trainee, sparring construct, and a small combat HUD.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Click the yard to lock the pointer. Press `Escape` to release it.

## Controls

- `W A S D`: move relative to the camera
- Mouse: orbit the follow camera
- `Space`: jump
- `Shift`: dodge (costs stamina and has a cooldown)
- Left mouse: three-hit light chain
- Right mouse: heavy attack, or a light-to-heavy finisher during the combo window
- `R`: reset the sparring construct
- `~`: open or close the developer arena panel

The target pursues the player and signals its melee windup with an amber ring. The target can be reset from the HUD after defeat.

## Project layout

- `src/game/core`: input and frame-rate gameplay loop
- `src/game/combat`: deterministic combat, damage, and cooldown rules
- `src/game/characters`: procedural character views
- `src/game/world`: procedural yard and physical boundaries
- `src/game/progression`, `quests`, `dialogue`, `saves`: reserved for later phases
- `src/content`: reusable ability and character definitions
- `src/components/hud`: low-frequency React HUD
- `src/stores`: Zustand state shared with the HUD
- `tests`: combat unit tests

## Checks

```sh
npm run typecheck
npm test
npm run build
```

This phase uses procedural geometry only. It does not include story chapters, quests, inventory, persistence, login, multiplayer, or supernatural abilities.
