# MVS Browser RPG

A desktop browser prototype for third-person story exploration and real-time combo combat. Story Mode is the default; the procedural academy training yard remains available as a separate developer arena.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite and click **To Begin Story** to lock the pointer. Press `Escape` to release it. Press `Tab` to open and close the Vampire System; Escape also closes an open panel. Press `~` or select **Dev Arena** to enter the combat sandbox.

## Controls

- `W A S D`: move relative to the camera in story and combat modes
- Mouse: orbit the follow camera
- `E`: interact with the highlighted story target or speak with the developer arena instructor
- `Tab`: open or close the Vampire System
- `~`: enter or leave the developer combat arena
- `Escape`: release the pointer or close an open panel
- In the developer arena, `Space` jumps, `Shift` dodges, left mouse performs the light chain, right mouse performs a heavy attack or combo finisher, and `R` resets the sparring construct.

The opening story chapter follows Quinn’s early events through the military academy testing announcement. Story objectives, dialogue choices, checkpoints, timed quests, and XP persist in browser local storage. The developer arena retains its sparring construct and Instructor Vale prototype quests as a separate combat test space.

## Project layout

- `src/game/core`: input and frame-rate gameplay loop
- `src/game/combat`: deterministic combat, damage, and cooldown rules
- `src/game/characters`: procedural character views
- `src/game/world`: procedural yard and physical boundaries
- `src/game/progression`, `quests`, `dialogue`, `story`, `saves`: progression rules and durable save data
- `src/content`: reusable abilities, characters, quest/dialogue, and registered chapter definitions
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

Story environments and Sergeant Griff use lightweight procedural geometry. Academy combat exercises remain non-canon developer arena prototypes. Blood and shadow abilities stay locked until story or progression unlock conditions are defined. There is no login, multiplayer, backend, or full inventory yet.
