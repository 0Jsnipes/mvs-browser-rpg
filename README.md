# MVS Browser RPG

**Blood Eclipse** is an original, short, five-chapter action RPG for modern WebGL 2 browsers. The title screen also opens the existing **Academy story**. Use the query string `?academy` for direct access to that mode. Each game keeps its own local progress.

## Play and build

Run `npm ci` and `npm run dev`. Open the URL printed by Vite. Choose a hunter and difficulty, then use **Next** or **Skip** to leave the dialogue. Defeat the two waves in each realm. Pick up the optional relic before using the golden gate. Choose a blessing and continue. Each gate banks that chapter's XP, collected relics and build. Replaying a failed chapter always starts from its initial checkpoint.

Run `npm run build` to produce both modes for web hosting. Run `npm run standalone` **after** the web build to create a portable, single-file edition in `dist/Blood-Eclipse.html`. The portable file includes the new campaign and all its assets. Open it directly with hardware acceleration enabled. Save availability for a local file depends on browser policy and location. Keep the file at the same path. The hosted edition also includes the original Academy assets and Rapier code.

| Blood Eclipse control | Action |
| --- | --- |
| WASD or arrows | Move relative to camera |
| Drag or C | Orbit or capture the mouse |
| Left mouse or J, right mouse or K | Chain strikes, heavy blows and finishers |
| F, Q | Lock an enemy, switch hunter |
| Shift, Space | Dodge, jump |
| 1, 2, 3 | Blood Nova, Mend, Eclipse |
| E | Claim a relic or use a gate |
| Escape, Tab | Pause, spend ability points |
| Touch | Drag the left stick, swipe the view, tap the action controls |

## Play on a phone

Open the hosted game in a WebGL 2 browser. Both orientations work. Landscape leaves more room to see enemies while using both thumbs. From the browser menu, **Add to Home Screen** creates a shortcut. An internet connection is required to load the game. Saves stay in the current browser and device.

- **Blood Eclipse** starts in Performance mode on touch devices. Drag the left stick to move, swipe the scene to look around, and tap **Strike** or **Heavy** with the other thumb. Use **Lock** to track a target. Tap **AP** to equip abilities. The pause menu includes graphics settings.
- **Academy story** uses the same stick and swipe controls. Tap the prompt near an objective to interact. Open **System** to switch between story and the training arena, reset the sparring target in combat, or return to the title.

For local testing, put your computer and phone on the same trusted Wi-Fi network. Run `npm run dev -- --host` and open the **Network** URL Vite prints on the phone. For a production check, run `npm run build` and then `npm run preview -- --host`. Verify both orientations, switching modes, moving while attacking, and resuming after switching apps.

## Implementation plan and scope

1. Design the two adult hunters and the armored king in orthographic front, profile and rear views. Build textured, articulated meshes with local forward set to negative Z. Reuse the armor rig for two enemy variants.
2. Keep the Academy route and save keys intact. Normalize imported facing, repair enemy resets and coordinate strike animations with their damage windows.
3. Ship a self-contained campaign. The five courts run from Vigil Bridge to the Throne of Hours. Each hosts two encounters, a chest and a departure gate. The last three fights add distinct boss patterns.
4. Tie XP to health, power, skill unlocks and a limited ability budget. Use chapter blessings for branching growth and an epilogue variation. Reaching the end unlocks New Game +.
5. Validate with `npm run lint`, `npm test`, `npm run typecheck`, the two builds and browser play. Combat tests use command inputs to fight through the campaign with both heroes on all difficulties, including checkpoint reloads.

The new game is an arena campaign, with original characters and a complete ending. It does not cover the entire novel. Close-up UV seams can be visible, especially in profile. The game targets stylized browser graphics. Actual frame rate depends on the device. Performance mode lowers pixel density and turns off shadow maps.

### Source guide

- `src/eclipse/campaign.ts` contains the story, XP curve, passive abilities and save format.
- `src/eclipse/battle.ts` simulates movement, enemy AI, damage, dodging and skills independently of rendering.
- `src/eclipse/actors.ts` and `models/` create the skinned figures, animation and texture atlases.
- `src/eclipse/realms.ts`, `world/` and `view.ts` render the arenas, camera, lights and effects.
- `src/eclipse/index.ts` handles input, dialogue, decisions, transitions and the HUD. `music.ts` synthesizes an original score and sound effects.
- `tests/eclipse/` covers combat, save integrity, progression and full runs.

### Art and licenses

The character concepts, turnaround art, title, confrontation and ending images were generated for this project. Body meshes, rigging, motion, environment geometry and shaders are built in code. The [gold chest](https://github.com/euuuuuuan/ashglass-reliquary-public/blob/main/static/assets/environment/chest.glb) comes from Kay Lousberg's [KayKit Dungeon Remastered](https://kaylousberg.com/game-assets/dungeon-remastered) under CC0 1.0. Cinzel and Barlow Condensed were sourced through Fontsource under the SIL Open Font License, with licenses beside the fonts. Three.js is MIT licensed.

## Academy story

Choose **Academy story** on the title screen. On desktop, click to start the story and capture the mouse. Press `Escape` to release it. Press `Tab` to open or close the Vampire System. Press `~` to enter the combat sandbox.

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
