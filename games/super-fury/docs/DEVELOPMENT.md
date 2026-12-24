# Super Fury: development notes

This file is the handover document: how the game is built, what works today, what does not exist yet, and the order of work. Update it at the end of every work session.

## Ground rules for new work

- **Original content only.** Anything added from here on has its own name and its own art: items, enemies, scenery, quests, new fighters, new chapters, music. No ripped or extracted assets, and no sprites that depict characters from an existing show or game, whether ripped, fan-made or generated.
- **Not planned as written in the brief:** more story arcs, cast and named gear taken from the show. Where the brief asks for those, the plan below builds the same _system_ (chapters, playable fighters, bosses with phases, gear, quests) and fills it with original content.
- **Still in the file from before this rule:** the eleven story chapters and the embedded sprite sheets and portraits that were ripped from GBA games. Replacing those images is the first item in the order of work, because the brief itself rules ripped sprites out. [ASSETS.md](ASSETS.md) lists them.
- Keep what works. Do not rewrite a working system to add a feature next to it.
- Nothing is called done until a test or a full playthrough has exercised it.

## How the game is put together

One file, `index.html`, about 8,900 lines, no build step and no dependencies. Roughly a third of its bytes are embedded sprite data. The script runs top to bottom in this order (each part starts with a `// ---------- name ----------` comment):

| Part                      | What lives there                                                                                                             |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| input (top of the script) | Keyboard, gamepad and touch all write into `keys` / `pressed`; double-tap run detection; on-screen buttons and stick.        |
| audio, music              | Web Audio synth: `beep`, `sfx(name)`, one generated chiptune loop per chapter. No audio files.                               |
| save / continue           | `saveGame`, `continueGame`, `savedSaga` (maps older save versions onto today's chapter list).                                |
| original pixel sprites    | `makeSpec` builds a 36x40 sprite set from a look description (skin, hair kind, clothes, extras); drawn at 2x.                |
| data                      | `FORM` (transformations), `CAST` (every fighter and enemy), `SHEETS` (sheet-driven characters), `SAGAS` (the chapters).      |
| sprite sheets             | Embedded atlases, frame boxes and animation maps for sheet-driven characters.                                                |
| prologue tutorial         | `TUT` steps and `tutUpdate`.                                                                                                 |
| scenery                   | `PAINT` painters, `SCN` per-theme configuration, `buildScenery`, `setScene`, ambient particles, minimap canvas.              |
| map                       | `genMap` (hand layout for the prologue, seeded generation elsewhere), tile helpers, collision.                               |
| state                     | `G` (session and world state), `P` (the player).                                                                             |
| equipment, training, shop | `ITEMS`, `SETS`, `REWARDS`, `gearTotals`, `stat`, `train`, `equipItem`, `buyItem`, `sellItem`, `respec`, `cleanLoadout`.     |
| update                    | `update(dt)` switches on `G.state` (`title`, `play`, `clear`, `finisher`, `gameover`, `win`); player, enemy AI, projectiles. |
| rendering                 | `draw()`: map, y-sorted entities and props, effects, HUD, dialog, menu, title.                                               |

Things that are already data-driven: enemies and bosses (`CAST`), chapters and rosters (`SAGAS`), transformations (`FORM`), items and sets (`ITEMS`, `SETS`), scenery (`SCN`), sheet characters (`SHEETS`).

Conventions that matter when editing:

- Canvas is 720x480, tiles are 48 px, art is drawn at 2x with smoothing off.
- Read stats through `stat('str' | 'pow' | 'end' | 'spd')`, never `P.str` directly, or gear will not count.
- `P.maxHp` / `P.maxKi` already include gear. `P.gearHp` / `P.gearKi` hold the gear share so saves can store the base value. Call `refreshGear()` after any change to `P.equip`.
- Dying does not reload the save: `gameover` restarts the chapter with the player as they are. Anything that must not be farmable has to be budgeted on the player (see `P.trainLeft`), not reset in `startSaga`.
- The page exposes its globals, so tests drive it with `page.evaluate` (`P`, `G`, `startSaga(n)`, `dmgEnemy`, `equipItem`, ...).
- After every change: `npx prettier --write games/super-fury`, then extract the script and run `node --check` on it.

## What works today

Each line was exercised by the tests in `tests/` or by a full playthrough.

- **Campaign**: prologue tutorial plus ten chapters with dialog, mid-chapter scenes, boss sequences, a survive-the-timer fight and an ending.
- **Combat**: three-hit melee combo, ki blast, charged beam, dash with invulnerability, guard, flight over water, ki charging, five transformations with ki drain, hit-stop, screen shake, damage numbers, knockback, critical hits.
- **Enemies**: melee and ranged AI with special moves (charge, stretch strike, spread, volley, big shot, stun shot), reinforcements, regenerating and melee-immune types, five original minion types.
- **Progression**: EXP and levels, four allocatable stats, respec for zeni.
- **Equipment**: eight slots, 31 items in six rarities, two sets with two tiers each, caps on every percentage, level requirements, comparison before equipping.
- **Weighted training**: four permanent training tracks fed by real combat actions, per-chapter budget, rising cost per rank, gear multipliers.
- **Economy**: zeni drops, shop stock gated by chapter, selling, six chapter rewards the shop never sells.
- **Saving**: one slot, saved at every chapter start and on quit, version 4, loads versions 1 to 3 and cleans damaged data.
- **Presentation**: original scenery for nine map themes, framed HUD with form pips and weight indicator, minimap, objective pointer, touch controls, gamepad support.

## What the brief asks for that does not exist yet

| Area        | Missing                                                                                                                                   |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Art         | Original replacements for the ripped sheets and portraits; unique item icons; equipment overlays on the fighter; portraits.               |
| Stats       | DEF and END are one stat; CRIT and REC exist only as gear effects; no per-stat equipment tiers.                                           |
| Combat      | Heavy attack, target lock, perfect dodge, counters, guard break, status effects beyond stun, aerial attacks, boss phases with telegraphs. |
| Characters  | One stat block shared by whoever is on screen. No party, no switching, no per-fighter level, skills or gear rules.                        |
| Skill trees | None.                                                                                                                                     |
| Inventory   | Equipment only. No consumables, quest items, loot tables or chests. Healing is a timed drop.                                              |
| World       | Chapters are single generated maps played in order. No world map, hub, towns, NPC shops, save points, fast travel or hidden areas.        |
| Quests      | No side quests, journal or collectibles.                                                                                                  |
| Enemy AI    | No patrol, retreat or defend states; no elites or mini-bosses as a tier.                                                                  |
| Saves       | One slot. No slot picker, timestamps, playtime, manual save points, overwrite or delete confirmation.                                     |
| Menus       | No separate inventory, techniques, journal, map or settings screens; the title has New Game and Continue only.                            |
| Post-game   | Nothing after the ending. No boss rush, harder mode or New Game Plus.                                                                     |
| Audio       | No volume sliders (music and effects can only be muted); one loop per chapter, no separate battle or boss themes.                         |
| Length      | A full run takes well under an hour, far from the brief's 10 to 20 hours.                                                                 |

## Order of work

1. **Replace the ripped images** with original fighter sheets and portraits (see ASSETS.md). Until then the brief's own no-ripped-assets rule is not met.
2. **Split the file.** `index.html` is past the size where one file helps. Move data (`CAST`, `SAGAS`, `ITEMS`, scenery painters) and each system into separate script files loaded in order, keep a one-command bundle for the single-file build. Do this before the next large system.
3. **Inventory and loot**: consumables with a quick-use key, loot tables on `CAST` entries, chests on maps, boss drops through the same table as chapter rewards.
4. **Save slots**: five slots with timestamp, playtime, chapter and level; confirm on overwrite and delete; keep the version migration path.
5. **Stat model**: split DEF from END, make CRIT and REC allocatable, show derived numbers in the status tab.
6. **Combat depth**: heavy attack and guard break, perfect dodge window with a counter, target lock, two status effects, telegraphed multi-phase bosses built from reusable pattern pieces.
7. **Hub and quests**: one hub map with NPCs, a walk-in shop, a trainer for respec, a save point, a quest log with five quests; then grow it into a world map with unlockable destinations.
8. **Party**: per-fighter stat blocks, levels, gear rules and skill trees; switching outside combat first.
9. **New chapters and fighters**, all original, each finished and played through before the next starts.
10. **Post-game**: boss rush and a harder mode first, since both reuse existing fights.
11. **Audio**: volume sliders, battle and boss loops.

## Verification

- `node tests/equipment.test.cjs`: 53 checks on equipment, training, shop and saves.
- `node tests/playthrough.cjs`: plays every chapter to the ending with scripted inputs and fails on any page error or stall. Takes several minutes.
- `node tests/bot.cjs`: a no-cheat bot with pathfinding plays the whole campaign in fast-forward and reports deaths per chapter, final level and stats. Add `GEARBOT=1` to have it buy and wear weighted gear. Use it to judge balance after any change to numbers.

All three need Playwright with Chromium. Last results (this session): equipment 53 of 53; playthrough reached the ending with no errors; the bot without gear finished at level 19 with 2 deaths in one run and 3 in another; the bot with the weighted set finished at level 24 with none.

## Where the last session stopped

Finished: original scenery and HUD, five minion types, the equipment, weighted training, shop and respec systems, save version 4, the three test scripts and these notes.

Next unit of work: item 1 above if original fighter art is available, otherwise item 2 (split the file), then item 3.
