# Super Fury: art pipeline and missing art

## What art the game accepts

The game ships with code-drawn art only and never includes ripped or extracted art. Sprite sheets are optional and supplied by the player through the steps below.

Style target: late Game Boy Advance action RPG. Chunky pixels, dark outlines, small fixed palettes, light from the upper left, three-quarter overhead view, compact proportions (no oversized heads), no anti-aliasing, no gradients.

## Technical rules for every sprite

- Real transparent PNG. No baked-in checkerboard, no background colour, no drop shadow (the game draws its own shadow).
- One art pixel is drawn as 2x2 screen pixels, nearest neighbour. The screen is 720x480, a floor tile is 48x48 on screen (24x24 art pixels).
- A standing fighter is about 20 to 26 art pixels wide and 36 to 44 tall. Bosses can be up to twice that.
- The ground anchor is the bottom centre of each frame: feet on the bottom row, body centred.
- Side-view frames face right. The game mirrors them for left.
- Keep energy effects (auras, beams, sparks) out of the character frames. The game draws those.
- Keep one palette per character across all its frames.

## From sheet to game

1. Put the sheet anywhere outside the game folder and slice it: `python3 -I tools/slice-sheet.py sheet.png out/`. The tool makes the background transparent, removes baked-in shadows and writes `atlas.png`, `frames.json` (a tight `[x, y, w, h]` box per frame), `atlas.b64` and `contact.png`, which shows every frame at 3x with its id.
2. Check `contact.png` before going further: every frame separate, nothing clipped, no stray labels or text boxes sliced as frames, feet on the bottom row. A labelled concept sheet is not a sprite sheet; cut the labels away first.
3. Write the animation map from the ids on the contact sheet. The keys the game reads are listed in the README under "Adding your own sprite sheets".
4. Register the sheet in `SHEETS` and point a `CAST` entry or a `FORM` entry at it.
5. Run `node tests/playthrough.cjs` and look at the character in every state the map covers.

When the first original sheets arrive, they go under `assets/` next to `index.html`, one folder per subject:

```
assets/
  characters/<name>/<form>.png
  enemies/<name>.png
  bosses/<name>.png
  portraits/<name>.png
  items/<item id>.png
  ui/
```

Sheets loaded from files need the page to be served over HTTP. For the single-file build, the `atlas.b64` text is embedded instead.

## Animation set per fighter

Directions are `down`, `side` and `up` unless noted.

| Animation            | Frames               | Notes                                       |
| -------------------- | -------------------- | ------------------------------------------- |
| idle                 | 1 to 2 per direction | Loop, slow.                                 |
| walk                 | 4 per direction      | Loop.                                       |
| run                  | 4 per direction      | Loop. May reuse walk at first.              |
| fly                  | 1 to 2 per direction | Leaning forward, feet off the ground.       |
| windup               | 1 per direction      | First frame of an attack.                   |
| hit                  | 3 per direction      | One per combo step: jab, cross, finisher.   |
| kiCharge, kiFire     | 1 each per direction | Small blast.                                |
| kameCharge, kameFire | 1 each per direction | Charged beam: gather, release.              |
| charge               | 1 per direction      | Powering up ki.                             |
| hurt                 | 1 per direction      |                                             |
| dizzy                | 1                    | Stunned.                                    |
| transform            | 3 to 5               | Front view only.                            |
| lying                | 1                    | Knocked out.                                |
| portrait             | 1                    | Head and shoulders, about 28x28 art pixels. |

Not read by the game yet, so not needed yet: heavy attack, block, dodge, knockdown, recovery, victory. They become needed with item 6 of the order of work in DEVELOPMENT.md.

## Missing art

### Stand-in slots

The game ships with no sprite sheets. These slots are drawn as plain grey stand-in figures (a bald figure in a grey tunic with a coloured sash) until a sheet is registered for them. The names in the left column are the keys the code uses.

| In the code                                 | Used for                                       | Needed                                                                  |
| ------------------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------- |
| `goku` sheet                                | The player in base form                        | Full animation set above.                                               |
| `ssj`, `ssj3` sheets                        | The player in the powered-up forms             | Full set each, or one base sheet plus a palette and hair swap per form. |
| `vegeta`, `vegetabase` sheets               | A rival in story scenes and one boss fight     | idle, walk, a short dance loop (6 to 8 frames), attacks, portrait.      |
| `gohan` sheet and its powered-up variant    | The player in one chapter opening              | Full set, base and one powered-up form.                                 |
| `frieza`, `friezagold` sheets               | One boss in two forms                          | idle, walk, windup, hit, kiFire, hurt, lying, in three directions.      |
| skins `black`, `blackclone`, `phantom`      | Three enemies recoloured from the `goku` sheet | Nothing extra: they follow the `goku` sheet once it exists.             |
| portrait strip (`PORTRAIT`, `PORTRAIT_SRC`) | Dialog portraits                               | One 64x64 tile per name; without it the dialog shows the sprite.        |

### New art the systems could use

None of this blocks anything: each system works today with code-drawn art.

| Asset                    | Count                  | Size (art pixels)          | Today                                                                      |
| ------------------------ | ---------------------- | -------------------------- | -------------------------------------------------------------------------- |
| Item icons               | 31                     | 16x16                      | Seven slot glyphs (8x8) tinted by rarity. One icon per `ITEMS` id.         |
| Equipment overlays       | about 10               | fighter frame size         | Not drawn. Vest, wristbands, boots, armour, cape, headband, per frame.     |
| HUD portrait             | 1 per playable fighter | 16x16                      | The HUD shows the level badge only.                                        |
| Minion sheets            | 5                      | fighter frame size         | Scuttler, Arc Gunner, Sellsword, Granite Brute, Gel Lasher use `makeSpec`. |
| Rarity frames, menu tabs | 1 set                  | 20x20 frame, 9-slice panel | Drawn with rectangles.                                                     |
| Scenery tiles            | optional               | 24x24 tiles                | Painted in code per theme (`PAINT`, `SCN`).                                |
