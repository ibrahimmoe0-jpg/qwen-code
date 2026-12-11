#!/usr/bin/env python3
"""Slice a sprite sheet into frames for Super Fury.

Usage: python3 -I slice-sheet.py SHEET.png OUT_DIR [--keep-shadows] [--min-size N]

Writes to OUT_DIR:
  atlas.png     the sheet with its background made transparent (same coordinates)
  frames.json   {"<id>": [x, y, w, h], ...} tight boxes per frame
  atlas.b64     base64 of atlas.png, ready to paste into a data URI
  contact.png   every frame at 3x with its id, to read off the animation map

The background colour is the most common pixel. Frames are connected blobs of
non-background pixels (a one pixel gap still joins). Pure black blobs that sit in
the bottom rows of a frame and are short and wide are treated as baked-in drop
shadows and removed unless --keep-shadows is given.
"""
import base64
import json
import os
import sys
from collections import Counter, deque

from PIL import Image, ImageDraw


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(args) < 2:
        print(__doc__)
        sys.exit(1)
    src, out = args[0], args[1]
    keep_shadows = '--keep-shadows' in sys.argv
    min_size = 10
    if '--min-size' in sys.argv:
        min_size = int(sys.argv[sys.argv.index('--min-size') + 1])
    os.makedirs(out, exist_ok=True)
    im = Image.open(src).convert('RGBA')
    w, h = im.size
    px = im.load()
    bg = Counter(px[x, y][:3] for y in range(0, h, 2) for x in range(0, w, 2)).most_common(1)[0][0]

    def fg(x, y):
        p = px[x, y]
        return p[3] > 0 and abs(p[0] - bg[0]) + abs(p[1] - bg[1]) + abs(p[2] - bg[2]) > 40

    mask = [[fg(x, y) for x in range(w)] for y in range(h)]
    dil = [[False] * w for _ in range(h)]
    for y in range(h):
        for x in range(w):
            if mask[y][x]:
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        yy, xx = y + dy, x + dx
                        if 0 <= yy < h and 0 <= xx < w:
                            dil[yy][xx] = True
    seen = [[False] * w for _ in range(h)]
    boxes = []
    for y in range(h):
        for x in range(w):
            if dil[y][x] and not seen[y][x]:
                q = deque([(x, y)])
                seen[y][x] = True
                x0 = x1 = x
                y0 = y1 = y
                n = 0
                while q:
                    cx, cy = q.popleft()
                    if mask[cy][cx]:
                        n += 1
                        x0, x1, y0, y1 = min(x0, cx), max(x1, cx), min(y0, cy), max(y1, cy)
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        nx, ny = cx + dx, cy + dy
                        if 0 <= nx < w and 0 <= ny < h and dil[ny][nx] and not seen[ny][nx]:
                            seen[ny][nx] = True
                            q.append((nx, ny))
                if n >= 6 and x1 - x0 + 1 >= min_size and y1 - y0 + 1 >= min_size:
                    boxes.append((x0, y0, x1 - x0 + 1, y1 - y0 + 1))
    boxes.sort(key=lambda b: (round((b[1] + b[3] / 2) / 18), b[0]))

    atlas = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    ap = atlas.load()
    frames = {}
    for fid, (bx, by, bw, bh) in enumerate(boxes):
        cells = {(x, y): px[x, y][:3] for y in range(by, by + bh) for x in range(bx, bx + bw) if mask[y][x]}
        if not keep_shadows:
            drop = set()
            seen_c = set()
            for (x, y), c in list(cells.items()):
                if c != (0, 0, 0) or (x, y) in seen_c:
                    continue
                comp = []
                q = deque([(x, y)])
                seen_c.add((x, y))
                while q:
                    cx, cy = q.popleft()
                    comp.append((cx, cy))
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        nb = (cx + dx, cy + dy)
                        if nb in cells and cells[nb] == (0, 0, 0) and nb not in seen_c:
                            seen_c.add(nb)
                            q.append(nb)
                ys = [p[1] for p in comp]
                xs = [p[0] for p in comp]
                if min(ys) >= by + bh - 9 and max(ys) - min(ys) + 1 <= 6 and max(xs) - min(xs) + 1 >= 7:
                    drop.update(comp)
            for k in drop:
                del cells[k]
        if not cells:
            continue
        xs = [k[0] for k in cells]
        ys = [k[1] for k in cells]
        frames[str(fid)] = [min(xs), min(ys), max(xs) - min(xs) + 1, max(ys) - min(ys) + 1]
        for (x, y), c in cells.items():
            ap[x, y] = c + (255,)
    atlas.save(os.path.join(out, 'atlas.png'), optimize=True)
    json.dump(frames, open(os.path.join(out, 'frames.json'), 'w'))
    with open(os.path.join(out, 'atlas.png'), 'rb') as fh:
        open(os.path.join(out, 'atlas.b64'), 'w').write(base64.b64encode(fh.read()).decode())

    z = 3
    ids = sorted(frames, key=int)
    rows, row, rw = [], [], 0
    for fid in ids:
        fw = frames[fid][2] * z + 14
        if rw + fw > 1500 and row:
            rows.append(row)
            row, rw = [], 0
        row.append(fid)
        rw += fw
    if row:
        rows.append(row)
    cw = max(sum(frames[f][2] * z + 14 for f in r) for r in rows) + 10
    ch = sum(max(frames[f][3] for f in r) * z + 24 for r in rows)
    cs = Image.new('RGB', (cw, ch), (40, 40, 40))
    d = ImageDraw.Draw(cs)
    yy = 0
    for r in rows:
        rh = max(frames[f][3] for f in r) * z + 24
        xx = 6
        for fid in r:
            x, y, fw, fh = frames[fid]
            cs.paste(atlas.crop((x, y, x + fw, y + fh)).resize((fw * z, fh * z), Image.NEAREST), (xx, yy + 4), atlas.crop((x, y, x + fw, y + fh)).resize((fw * z, fh * z), Image.NEAREST))
            d.text((xx, yy + 6 + fh * z), fid, fill=(255, 255, 255))
            xx += fw * z + 14
        yy += rh
    cs.save(os.path.join(out, 'contact.png'))
    print(f'{len(frames)} frames, background {bg}, wrote {out}/atlas.png frames.json atlas.b64 contact.png')


if __name__ == '__main__':
    main()
