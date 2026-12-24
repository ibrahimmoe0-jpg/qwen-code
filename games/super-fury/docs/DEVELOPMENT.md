# Super Fury: development notes

This file is the handover document: how the game is built, what works today, what does not exist yet, and the order of work. Update it at the end of every work session.

## Ground rules for new work

- **Original content only.** Anything added from here on has its own name and its own art: items, enemies, scenery, quests, new fighters, new chapters, music. No ripped or extracted assets, and no sprites that depict characters from an existing show or game, whether ripped, fan-made or generated.
- **Not planned as written in the brief:** more story arcs, cast and named gear taken from the show. Where the brief asks for those, the plan below builds the same _system_ (chapters, playable fighters, bosses with phases, gear, quests) and fills it with original content.
- **Still in the game from before this rule:** the eleven story chapters and their cast. They stay as they are; they are not extended.
- **No ripped art.** The embedded sprite sheets and portraits that came from GBA games were removed. Fighters that used them are drawn as plain grey stand-in figures until the player supplies sheets. [ASSETS.md](ASSETS.md) lists the slots.
- Keep what works. Do not rewrite a working system to add a feature next to it.
- Nothing is called done until a test or a full playthrough has exercised it.

## How the game is put together

`index.html` holds the page and loads eighteen classic scripts from `js/` in order. They share one global scope, there are no modules, no dependencies and no build step. `node tools/build.cjs` bundles everything into `dist/super-fury.html` for a single-file copy.

| File (load order) | What lives there                                                                                                              |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `core.js`         | Canvas, keyboard, gamepad and touch input (all write into `keys` / `pressed`), double-tap run, random helpers, sound effects. |
| `music.js`        | One generated chiptune loop per chapter. No audio files.                                                                      |
| `save.js`         | Five save slots: `SAVE_KEYS`, `saveGame`, `continueGame`, `cleanSave`, `savedSaga`, `newGame`, `loadSave`, `deleteSave`.      |
| `sprites.js`      | `makeSpec` builds a 36x40 sprite set from a look description (skin, hair kind, clothes, extras); drawn at 2x.                 |
| `fighters.js`     | `FORM` (transformations), `STANDIN` (the stand-in look), `CAST` (every fighter and enemy).                                    |
| `sheets.js`       | `SHEETS`, the optional registry for player-supplied sprite sheets, atlas building, frame selection.                           |
| `sagas.js`        | `SAGAS`: the chapters, their rosters, dialog and scenes.                                                                      |
| `tutorial.js`     | `TUT` steps and `tutUpdate`.                                                                                                  |
| `scenery.js`      | `PAINT` painters, `SCN` per-theme configuration, `buildScenery`, `setScene`, ambient particles, minimap canvas.               |
| `map.js`          | `genMap` (hand layout for the prologue, seeded generation elsewhere), tile helpers, collision.                                |
| `state.js`        | `G`, the session and world state.                                                                                             |
| `equipment.js`    | `ITEMS`, `SETS`, `REWARDS`, `gearTotals`, `stat`, `train`, `equipItem`, `buyItem`, `sellItem`, `respec`, `cleanLoadout`.      |
| `game.js`         | `P` (the player), `newPlayer`, `startGame`, `startSaga`, `makeEnemy`, damage and EXP helpers, story scenes.                   |
| `update.js`       | `update(dt)` switches on `G.state` (`title`, `play`, `clear`, `finisher`, `gameover`, `win`); player, enemy AI, projectiles.  |
| `render.js`       | `draw()`: map, y-sorted entities and props, effects, HUD, dialog, pause, title.                                               |
| `menu.js`         | The Tab menu: tabs, input handling and drawing.                                                                               |
| `saveslots.js`    | The slot picker on the title screen: `PICK`, `openPicker`, `handlePicker`, `pickerTap`, `drawPicker`.                         |
| `main.js`         | The frame loop and boot.                                                                                                      |

Function declarations are hoisted only inside their own file: code that runs while a file loads may call only functions from that file or an earlier one.

Things that are already data-driven: enemies and bosses (`CAST`), chapters and rosters (`SAGAS`), transformations (`FORM`), items and sets (`ITEMS`, `SETS`), scenery (`SCN`), sheet characters (`SHEETS`).

Conventions that matter when editing:

- Canvas is 720x480, tiles are 48 px, art is drawn at 2x with smoothing off.
- Read stats through `stat('str' | 'pow' | 'end' | 'spd')`, never `P.str` directly, or gear will not count.
- `P.maxHp` / `P.maxKi` already include gear. `P.gearHp` / `P.gearKi` hold the gear share so saves can store the base value. Call `refreshGear()` after any change to `P.equip`.
- Dying does not reload the save: `gameover` restarts the chapter with the player as they are. Anything that must not be farmable has to be budgeted on the player (see `P.trainLeft`), not reset in `startSaga`.
- A saved field on `P` is named in `SAVE_KEYS` and repaired in `cleanSave()` (both in `save.js`), with its default in `newPlayer()`; `continueGame()` copies only those keys and `uiMastered`. The picker reads a slot only through `saveInfo()`.
- The page exposes its globals, so tests drive it with `page.evaluate` (`P`, `G`, `startSaga(n)`, `dmgEnemy`, `equipItem`, ...).
- After every change: `npx prettier --write games/super-fury` from the repository root, then `node --check` on each changed file in `js/`.

## What works today

Each line was exercised by the tests in `tests/` or by a full playthrough.

- **Campaign**: prologue tutorial plus ten chapters with dialog, mid-chapter scenes, boss sequences, a survive-the-timer fight and an ending.
- **Combat**: three-hit melee combo, ki blast, charged beam, dash with invulnerability, guard, flight over water, ki charging, five transformations with ki drain, hit-stop, screen shake, damage numbers, knockback, critical hits.
- **Enemies**: melee and ranged AI with special moves (charge, stretch strike, spread, volley, big shot, stun shot), reinforcements, regenerating and melee-immune types, five original minion types.
- **Progression**: EXP and levels, four allocatable stats, respec for zeni.
- **Equipment**: eight slots, 31 items in six rarities, two sets with two tiers each, caps on every percentage, level requirements, comparison before equipping.
- **Weighted training**: four permanent training tracks fed by real combat actions, per-chapter budget, rising cost per rank, gear multipliers.
- **Economy**: zeni drops, shop stock gated by chapter, selling, six chapter rewards the shop never sells.
- **Saving**: five slots, saved into the slot being played at every chapter start, on quit and at the ending; version 5, loads versions 1 to 4 (the old single save is slot 1) and repairs damaged data on load (numbers that are not finite and positive go back to their defaults); play time; a slot picker on the title (new game, continue, delete) that asks before overwriting or deleting, for keyboard, gamepad and touch.
- **Presentation**: original scenery for nine map themes, framed HUD with form pips and weight indicator, minimap, objective pointer, touch controls, gamepad support.

## What the brief asks for that does not exist yet

| Area        | Missing                                                                                                                                   |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Art         | Sheets for the stand-in fighters; unique item icons; equipment overlays on the fighter; portraits.                                        |
| Stats       | DEF and END are one stat; CRIT and REC exist only as gear effects; no per-stat equipment tiers.                                           |
| Combat      | Heavy attack, target lock, perfect dodge, counters, guard break, status effects beyond stun, aerial attacks, boss phases with telegraphs. |
| Characters  | One stat block shared by whoever is on screen. No party, no switching, no per-fighter level, skills or gear rules.                        |
| Skill trees | None.                                                                                                                                     |
| Inventory   | Equipment only. No consumables, quest items, loot tables or chests. Healing is a timed drop.                                              |
| World       | Chapters are single generated maps played in order. No world map, hub, towns, NPC shops, save points, fast travel or hidden areas.        |
| Quests      | No side quests, journal or collectibles.                                                                                                  |
| Enemy AI    | No patrol, retreat or defend states; no elites or mini-bosses as a tier.                                                                  |
| Saves       | No manual save points; a load restarts the chapter.                                                                                       |
| Menus       | No separate inventory, techniques, journal, map or settings screens; the title has the save slot picker only.                             |
| Post-game   | Nothing after the ending. No boss rush, harder mode or New Game Plus.                                                                     |
| Audio       | No volume sliders (music and effects can only be muted); one loop per chapter, no separate battle or boss themes.                         |
| Length      | A full run takes well under an hour, far from the brief's 10 to 20 hours.                                                                 |

## Order of work

1. **Replace the ripped images** with original fighter sheets and portraits (see ASSETS.md). Until then the brief's own no-ripped-assets rule is not met.
2. **Split the file.** `index.html` is past the size where one file helps. Move data (`CAST`, `SAGAS`, `ITEMS`, scenery painters) and each system into separate script files loaded in order, keep a one-command bundle for the single-file build. Do this before the next large system.
3. **Inventory and loot**: consumables with a quick-use key, loot tables on `CAST` entries, chests on maps, boss drops through the same table as chapter rewards.
4. **Save slots** (done): five slots with timestamp, playtime, chapter and level; confirm on overwrite and delete; keep the version migration path.
5. **Stat model**: split DEF from END, make CRIT and REC allocatable, show derived numbers in the status tab.
6. **Combat depth**: heavy attack and guard break, perfect dodge window with a counter, target lock, two status effects, telegraphed multi-phase bosses built from reusable pattern pieces.
7. **Hub and quests**: one hub map with NPCs, a walk-in shop, a trainer for respec, a save point, a quest log with five quests; then grow it into a world map with unlockable destinations.
8. **Party**: per-fighter stat blocks, levels, gear rules and skill trees; switching outside combat first.
9. **New chapters and fighters**, all original, each finished and played through before the next starts.
10. **Post-game**: boss rush and a harder mode first, since both reuse existing fights.
11. **Audio**: volume sliders, battle and boss loops.

## Verification

- `node tests/equipment.test.cjs`: 53 checks on equipment, training, shop and saves.
- `node tests/saves.test.cjs`: 52 checks on the save slots, the title flow, the slot picker (keys, real touches, a stubbed gamepad), the two questions, play time, hot reload, and old or damaged saves.
- `node tests/playthrough.cjs`: plays every chapter to the ending with scripted inputs and fails on any page error or stall. Takes several minutes.
- `node tests/bot.cjs`: a no-cheat bot with pathfinding plays the whole campaign in fast-forward and reports deaths per chapter, final level and stats. Add `GEARBOT=1` to have it buy and wear weighted gear. Use it to judge balance after any change to numbers.

All four need Playwright with Chromium. Last results (this session, after the save slots): equipment 53 of 53 and saves 52 of 52, on the page and on the bundle; playthrough reached the ending with no errors; the bot without gear finished at level 19 with 1 death in the last run (1 or 2 across the review runs); the bot with the weighted set finished at level 24 with none.

## Where the last session stopped

Finished: original scenery and HUD, five minion types, the equipment, weighted training, shop and respec systems, five save slots with the title picker (save version 5), the four test scripts and these notes.

Next unit of work: item 1 above if original fighter art is available, otherwise item 2 (split the file), then item 3.
