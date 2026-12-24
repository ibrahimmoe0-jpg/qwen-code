# Super Fury

An unofficial, non-commercial fan game in the style of _Dragon Ball Z: Buu's Fury_ (GBA), following the Dragon Ball Super sagas. Open `index.html` in any modern browser; no build step or server is needed.

- **Chapters**: a Prologue on King Kai's planet that doubles as the tutorial (eight short lessons, then a fight against Beerus you only have to survive), followed by Battle of Gods, Whis's Training, Resurrection 'F' (you play its first half as Gohan, holding off Frieza's army and then surviving Frieza himself until Goku arrives), Universe 6 Tournament, Universe 10, Future Trunks, Zeno's Exhibition, Tournament of Power (Opening Clash and Final Three) and Broly. Each has an intro, a mid-chapter scene, boss encounters and an outro; most have a reinforcement wave, several have two or three bosses in a row.
- **Controls**: WASD/Arrows move (double-tap a direction to run; a fully pushed stick runs too), J punch, K ki blast (hold for Kamehameha), L dash, F fly, Shift guard, Space charge ki, T transform, Tab menu (stats, equipment, shop), Esc pause, Enter talk/continue. Gamepads work (stick/d-pad, A punch, B ki, X dash, Y fly, LB transform, RB charge, triggers guard, Start continue, Select menu), and touch screens get on-screen controls.
- **Saving**: progress, including gear, zeni and training, is saved in the browser at the start of every saga; the title screen offers Continue. Saves from older versions still load. Music and sound effects can be muted from the pause menu.
- **Dying**: level, stats and forms are kept. Enter retries, at the boss if you fell to one; R restarts the saga from the beginning if you would rather gain more experience first. A Senzu bean appears at every boss fight.
- **Progression**: EXP and levels with Strength / Power / Endurance / Speed points; Super Saiyan and Super Saiyan 3 from the start; God, Blue and Ultra Instinct unlock as the story reaches them, and Ultra Instinct is mastered against Jiren. Whis's training raises maximum ki.
- **Equipment**: eight slots (head, body, legs, hands, feet, two charms, training gear). Flat bonuses add up; percentages add up and are capped (EXP at +100%, move speed at -50%, for example); a set applies its highest tier only. Every item and its numbers are original to this game. The menu shows base stats, gear bonuses in green and penalties in red, and what a swap would change before you commit.
- **Weighted training**: weighted vests, wristbands and boots slow you down in exchange for more EXP and faster training. Landing melee hits trains STR, landing ki hits trains KI, taking or guarding hits trains DEF, and dashing near an alert enemy trains AGI. A full meter is a permanent stat point that stays when the gear comes off. Each chapter gives every track a fixed budget and each rank costs more than the last, so there is nothing to farm.
- **Zeni and the shop**: enemies drop zeni. The BUY tab stocks more as chapters go by, the SELL tab pays half price, and 200 zeni hands back every stat point you spent. Six chapters hand over a reward item that the shop never sells.
- **Screen**: the panel at the top left shows level, HP, ki, EXP and a pip for each unlocked form. The minimap at the top right marks enemies in red and the next objective in yellow.
- **Minions**: five original enemy types roam several chapters alongside the story fighters: Scuttlers (fast and weak), Arc Gunners (ranged blasts), Sellswords (plain grunts), Granite Brutes (slow, heavy hits) and Gel Lashers (energy volleys and a long stretch strike).

Goku's sprites and the dialog portraits are from the GBA game, via spritedatabase.net: base Goku ripped by Grim, Super Saiyan by ApplePie, Super Saiyan 3 by Dx-Yondy, portraits by Omega. Vegeta's Super Saiyan sprites are from the same game, ripped by Dx-Yondy and supplied by the player; his base form in the party scene is a palette swap of that sheet. Gohan's sprites (ripped by Grim) and Frieza's final form (from _Dragon Ball Z: The Legacy of Goku II_, ripped by catumechupac) were supplied by the player as well; Super Saiyan Gohan and Golden Frieza are palette swaps of those sheets. God, Blue, Ultra Instinct and Goku Black are palette swaps of those sheets. All other pixel art, including the scenery, is original and drawn in code. Dragon Ball is a trademark of its respective owners.

## Adding your own sprite sheets

Every sheet-driven character is plain data, so you can add one without touching the game logic.

1. Slice the sheet: `python3 -I tools/slice-sheet.py sheet.png out/`. It makes the background transparent, strips baked-in drop shadows, and writes `atlas.png`, `frames.json` (tight `[x, y, w, h]` boxes keyed by frame id), `atlas.b64`, and `contact.png` with every frame numbered.
2. Open `contact.png` and write an animation map using those ids. Side-view frames should face right; the game mirrors them for left. The keys the game reads are:
   `idle`, `walk`, `run`, `fly` (arrays per direction `down`/`side`/`up`), `windup`, `hurt`, `dizzy`, `kiCharge`, `kiFire`, `kameCharge`, `kameFire`, `charge` (one id per direction), `hit` (three ids per direction, one per combo step), `transform` (array) and `lying` (one id).
3. Register it in `index.html`: add an entry to `SHEETS`, for example `mychar: { src: 'mychar.png', frames: {...contents of frames.json...}, anim: {...} }`. `src` is a file next to `index.html`; use `png: 'data:image/png;base64,...'` with the contents of `atlas.b64` instead if you want a single self-contained file.
4. Point a character at it: on a `CAST` entry set `sheet: 'mychar'` (and optionally `sheetScale`). Goku's forms use the same mechanism through `FORM[n].sheet`.

Sheets loaded from files only work when the page is served over HTTP (for example `npx serve .` in this folder), because browsers refuse to read pixels from file:// images; embedded data URIs work everywhere.

## Tests

`node tests/equipment.test.cjs` loads the game in headless Chromium (it needs Playwright) and checks the equipment, training, shop and save rules: bonuses and penalties, caps and sets, level and slot rules, no duplication, currency, the per-chapter training budget, respec, and loading current, older and damaged saves.

## Development notes

[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) describes how the game is put together, what exists, what does not, and the order of work. [docs/ASSETS.md](docs/ASSETS.md) covers the art pipeline and lists the art still needed.
