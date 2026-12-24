'use strict';
// ---------- sprite sheets (optional, supplied by the player) ----------
// SHEETS[key] = { png | src, frames: { id: [x, y, w, h] }, anim: {...} }; see docs/ASSETS.md.
// With no sheets registered every fighter is drawn in code.
const SHEETS = {};
// optional portrait strip: an image of 64px tiles and the tile index per name
const PORTRAIT_SRC = '';
const PORTRAIT = {};
for (const k in SHEETS) {
  const sh = SHEETS[k],
    src = sh.from && SHEETS[sh.from];
  if (src)
    for (const fld of ['frames', 'anim', 'dance', 'sideLeft'])
      if (!(fld in sh)) sh[fld] = src[fld];
}
const GOKU_SCALE = 2;
// enemy skins drawn from the base Goku sheet
const SKINS = {
  black: {
    gi: true,
    hair: { mode: 'black', fill: [255, 128, 192], edge: [200, 70, 140] },
  },
  blackclone: { gi: true },
  phantom: {
    gi: true,
    hair: { mode: 'black', fill: [120, 170, 255], edge: [60, 90, 200] },
  },
};
const gokuAtlas = [],
  skinAtlas = {},
  sheetAtlas = {},
  sheetWhite = {},
  sheetImg = {},
  portraitAtlas = {};
let gokuReady = false,
  portraitsReady = false;
function frameList(frames) {
  return Array.isArray(frames)
    ? frames.map((r, i) => [i, r])
    : Object.keys(frames).map((k) => [+k, frames[k]]);
}
function buildAtlas(img, frames, spec) {
  const w = img.width,
    h = img.height,
    c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const cx = c.getContext('2d');
  cx.drawImage(img, 0, 0);
  if (!spec) return c;
  const src = cx.getImageData(0, 0, w, h),
    d = src.data,
    out = new Uint8ClampedArray(d);
  const at = (x, y, fx, fy, fw, fh) => {
    if (x < fx || y < fy || x >= fx + fw || y >= fy + fh) return null;
    const i = (y * w + x) * 4;
    return d[i + 3] ? [d[i], d[i + 1], d[i + 2]] : null;
  };
  const isBlack = (p) => p && p[0] === 0 && p[1] === 0 && p[2] === 0;
  const isYel = (p) =>
    p && p[0] >= 240 && p[1] >= 160 && p[2] <= 230 && p[0] - p[2] >= 16;
  const isTan = (p) =>
    p &&
    p[0] >= 120 &&
    p[0] <= 230 &&
    p[1] >= 70 &&
    p[1] <= 180 &&
    p[2] >= 20 &&
    p[2] <= 110 &&
    p[0] > p[1] &&
    p[1] > p[2];
  const isWhite = (p) => p && p[0] === 248 && p[1] === 248 && p[2] === 248;
  const put = (i, t) => {
    out[i] = t[0];
    out[i + 1] = t[1];
    out[i + 2] = t[2];
  };
  for (const [id, [fx, fy, fw, fh]] of frameList(frames)) {
    if (!fw) continue;
    let hair = null;
    if (spec.hair && spec.hair.mode === 'black') {
      // hair = black components that reach the upper part of the frame; soles and pupils are left alone
      hair = new Set();
      const seen = new Set();
      for (let y = fy; y < fy + fh; y++)
        for (let x = fx; x < fx + fw; x++) {
          const k0 = y * w + x;
          if (seen.has(k0) || !isBlack(at(x, y, fx, fy, fw, fh))) continue;
          const comp = [],
            stack = [[x, y]];
          seen.add(k0);
          let top = y;
          while (stack.length) {
            const [cx0, cy0] = stack.pop();
            comp.push(cy0 * w + cx0);
            top = Math.min(top, cy0);
            for (const [nx, ny] of [
              [cx0 + 1, cy0],
              [cx0 - 1, cy0],
              [cx0, cy0 + 1],
              [cx0, cy0 - 1],
            ]) {
              const k = ny * w + nx;
              if (!seen.has(k) && isBlack(at(nx, ny, fx, fy, fw, fh))) {
                seen.add(k);
                stack.push([nx, ny]);
              }
            }
          }
          if (top < fy + fh * (spec.hair.top || 0.45))
            for (const k of comp) hair.add(k);
        }
    } else if (spec.hair && spec.hair.mode === 'yellowhair') {
      // hair = yellow or tan regions that contain yellow; the face is tan too but an outline keeps it apart
      hair = new Set();
      const seen = new Set();
      const cand = (p) => isYel(p) || isTan(p);
      for (let y = fy; y < fy + fh; y++)
        for (let x = fx; x < fx + fw; x++) {
          const k0 = y * w + x;
          if (seen.has(k0) || !cand(at(x, y, fx, fy, fw, fh))) continue;
          const comp = [],
            stack = [[x, y]];
          seen.add(k0);
          let top = y,
            hasY = false;
          while (stack.length) {
            const [cx0, cy0] = stack.pop();
            comp.push(cy0 * w + cx0);
            top = Math.min(top, cy0);
            if (isYel(at(cx0, cy0, fx, fy, fw, fh))) hasY = true;
            for (const [nx, ny] of [
              [cx0 + 1, cy0],
              [cx0 - 1, cy0],
              [cx0, cy0 + 1],
              [cx0, cy0 - 1],
            ]) {
              const k = ny * w + nx;
              if (!seen.has(k) && cand(at(nx, ny, fx, fy, fw, fh))) {
                seen.add(k);
                stack.push([nx, ny]);
              }
            }
          }
          if (hasY && top < fy + fh * 0.5) for (const k of comp) hair.add(k);
        }
    }
    for (let y = fy; y < fy + fh; y++)
      for (let x = fx; x < fx + fw; x++) {
        const p = at(x, y, fx, fy, fw, fh);
        if (!p) continue;
        const i = (y * w + x) * 4,
          [r, g, b] = p;
        if (hair && hair.has(y * w + x) && spec.hair.mode === 'yellowhair') {
          const T = spec.hair.tiers;
          put(
            i,
            isYel(p)
              ? b >= 130
                ? T[0]
                : g >= 240
                  ? T[1]
                  : g >= 200
                    ? T[2]
                    : T[3]
              : r >= 200
                ? T[2]
                : r >= 150
                  ? T[3]
                  : T[4],
          );
        } else if (hair && hair.has(y * w + x)) {
          const nb = [
            at(x + 1, y, fx, fy, fw, fh),
            at(x - 1, y, fx, fy, fw, fh),
            at(x, y + 1, fx, fy, fw, fh),
            at(x, y - 1, fx, fy, fw, fh),
          ];
          if (nb.some(isWhite)) continue;
          put(i, nb.some((n) => !isBlack(n)) ? spec.hair.edge : spec.hair.fill);
        } else if (
          spec.hair &&
          spec.hair.mode === 'gold' &&
          r >= 240 &&
          g >= 190 &&
          b <= 220
        ) {
          const T = spec.hair.tiers;
          put(i, b <= 20 ? T[0] : b <= 80 ? T[1] : b <= 150 ? T[2] : T[3]);
        } else if (spec.map && spec.map[r + ',' + g + ',' + b]) {
          put(i, spec.map[r + ',' + g + ',' + b]);
        } else if (spec.gi && b <= 24 && r >= 100 && g / r < 0.55) {
          const v = Math.round(28 + (r - 112) * 0.5);
          put(i, [v, v, v + 10]);
        } else if (spec.gi && b >= 120 && r <= 70 && g <= 40) {
          const v = 90 + Math.round((b - 128) * 0.75);
          put(i, [v, v, v + 10]);
        }
      }
  }
  cx.putImageData(new ImageData(out, w, h), 0, 0);
  return c;
}
function whiteOf(img) {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const cx = c.getContext('2d');
  cx.drawImage(img, 0, 0);
  const im = cx.getImageData(0, 0, c.width, c.height),
    d = im.data;
  for (let i = 0; i < d.length; i += 4)
    if (d[i + 3]) d[i] = d[i + 1] = d[i + 2] = 255;
  cx.putImageData(im, 0, 0);
  return c;
}
function buildAllAtlases() {
  FORM.forEach((f, i) => {
    gokuAtlas[i] = buildAtlas(
      sheetImg[f.sheet],
      SHEETS[f.sheet].frames,
      f.recolor,
    );
  });
  for (const k in SKINS)
    skinAtlas[k] = buildAtlas(sheetImg.goku, SHEETS.goku.frames, SKINS[k]);
  for (const k in SHEETS) {
    sheetAtlas[k] = buildAtlas(
      sheetImg[k],
      SHEETS[k].frames,
      SHEETS[k].recolor || null,
    );
    try {
      sheetWhite[k] = whiteOf(sheetImg[k]);
    } catch (e) {
      sheetWhite[k] = sheetAtlas[k];
    }
  }
  gokuReady = true;
}
let sheetsLoaded = 0;
const sheetKeys = Object.keys(SHEETS).filter((k) => !SHEETS[k].from);
for (const k of sheetKeys) {
  const img = new Image();
  img.onload = () => {
    if (++sheetsLoaded === sheetKeys.length) {
      for (const a in SHEETS)
        if (SHEETS[a].from) sheetImg[a] = sheetImg[SHEETS[a].from];
      buildAllAtlases();
    }
  };
  img.src = SHEETS[k].png || SHEETS[k].src;
  sheetImg[k] = img;
}
function hueShift(img, hue, desat) {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const cx = c.getContext('2d');
  cx.drawImage(img, 0, 0);
  const im = cx.getImageData(0, 0, c.width, c.height),
    d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const r = d[i] / 255,
      g = d[i + 1] / 255,
      b = d[i + 2] / 255,
      mx = Math.max(r, g, b),
      mn = Math.min(r, g, b),
      l = (mx + mn) / 2,
      sat = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1));
    let hh = 0;
    if (mx !== mn)
      hh =
        mx === r
          ? ((g - b) / (mx - mn) + 6) % 6
          : mx === g
            ? (b - r) / (mx - mn) + 2
            : (r - g) / (mx - mn) + 4;
    hh *= 60;
    if (hh < 35 || hh > 62 || sat < 0.5 || l < 0.3) continue;
    const s2 = desat ? 0.08 : sat,
      c2 = (1 - Math.abs(2 * l - 1)) * s2,
      hp = hue / 60,
      x2 = c2 * (1 - Math.abs((hp % 2) - 1)),
      m = l - c2 / 2;
    const [r2, g2, b2] =
      hp < 1
        ? [c2, x2, 0]
        : hp < 2
          ? [x2, c2, 0]
          : hp < 3
            ? [0, c2, x2]
            : hp < 4
              ? [0, x2, c2]
              : hp < 5
                ? [x2, 0, c2]
                : [c2, 0, x2];
    d[i] = Math.round((r2 + m) * 255);
    d[i + 1] = Math.round((g2 + m) * 255);
    d[i + 2] = Math.round((b2 + m) * 255);
  }
  cx.putImageData(im, 0, 0);
  return c;
}
const portraitImg = new Image();
portraitImg.onload = () => {
  portraitAtlas.base = portraitImg;
  portraitAtlas.god = hueShift(portraitImg, 355, false);
  portraitAtlas.blue = hueShift(portraitImg, 212, false);
  portraitsReady = true;
};
if (PORTRAIT_SRC) portraitImg.src = PORTRAIT_SRC;
function drawPortrait(who, x, y, size) {
  let tile = PORTRAIT[who],
    src = portraitAtlas.base;
  if (who === 'goku') {
    const f = FORM[P.form].name;
    tile =
      f === 'SUPER SAIYAN'
        ? PORTRAIT.ssj
        : f === 'SUPER SAIYAN 3'
          ? PORTRAIT.ssj3
          : f === 'SUPER SAIYAN GOD' || f === 'SUPER SAIYAN BLUE'
            ? PORTRAIT.ssj
            : PORTRAIT.goku;
    if (f === 'SUPER SAIYAN GOD') src = portraitAtlas.god;
    if (f === 'SUPER SAIYAN BLUE') src = portraitAtlas.blue;
  }
  ctx.drawImage(src, tile * 64, 0, 64, 64, x, y, size, size);
}
function drawSheetFrame(sheet, atlas, id, x, y, flip, scale, flash) {
  const rect = SHEETS[sheet].frames[id];
  if (!rect || !rect[2]) return;
  const [fx, fy, fw, fh] = rect;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(flip ? -scale : scale, scale);
  ctx.drawImage(
    flash ? sheetWhite[sheet] : atlas,
    fx,
    fy,
    fw,
    fh,
    -Math.round(fw / 2),
    -fh,
    fw,
    fh,
  );
  ctx.restore();
}
// the player is Goku except where a chapter hands the controls to someone else
const HERO_SHEETS = { gohan: ['gohan', 'gohanssj'] };
function heroSheet(form = P.form) {
  const hs = HERO_SHEETS[P.hero];
  return hs ? hs[Math.min(form, hs.length - 1)] : FORM[form].sheet;
}
function heroMaxForm() {
  const hs = HERO_SHEETS[P.hero];
  return hs ? Math.min(P.maxForm, hs.length - 1) : P.maxForm;
}
function setHero(h) {
  if (P.hero !== h) {
    P.form = 0;
    P.transformT = 0;
  }
  P.hero = h;
}
function drawGokuFrame(id, x, y, flip, scale, form, flash) {
  drawSheetFrame(
    heroSheet(form),
    HERO_SHEETS[P.hero] ? sheetAtlas[heroSheet(form)] : gokuAtlas[form],
    id,
    x,
    y,
    flip,
    scale,
    flash,
  );
}
const cycle = (list, t, fps) => list[Math.floor(t * fps) % list.length];
function gokuFrameId() {
  const A = SHEETS[heroSheet()].anim,
    d = P.dir;
  if (G.state === 'gameover') return A.lying;
  if (P.transformT > 0) {
    const T = A.transform;
    return T[
      Math.min(T.length - 1, Math.floor((1 - P.transformT / 0.9) * T.length))
    ];
  }
  if (P.stun > 0) return A.dizzy[d];
  if (P.hurtT > 0) return A.hurt[d];
  if (P.flying || P.dashT > 0) return cycle(A.fly[d], G.t, 8);
  if (P.guarding) return A.kiCharge[d];
  if (P.attackT > 0) {
    if (P.attackKind === 'kame') return A.kameFire[d];
    if (P.attackKind === 'ki') return A.kiFire[d];
    return P.attackT > P.attackDur * 0.6 ? A.windup[d] : A.hit[d][P.combo];
  }
  if (P.kHold > 0.25) return A.kameCharge[d];
  if (P.charging) return A.charge[d];
  if (P.kDown) return A.kiCharge[d];
  if (P.moving)
    return cycle(P.running ? A.run[d] : A.walk[d], P.walkT, P.running ? 12 : 9);
  return cycle(A.idle[d], G.t, 2);
}
function enemyFrameId(e, A = SHEETS.goku.anim) {
  const d = e.dir;
  if (e.hurtT > 0) return A.hurt[d];
  if (e.state === 'windup') return A.windup[d];
  if (e.state === 'strike') return A.hit[d][0];
  if (e.state === 'special') {
    if (e.move === 'charge') return cycle(A.run[d], e.walkT, 10);
    if (e.move === 'reach') return A.hit[d][2];
    if (e.move === 'teleportStrike')
      return e.telegraph ? A.windup[d] : A.hit[d][1];
    return e.telegraph ? A.kiCharge[d] : A.kiFire[d];
  }
  if (e.moving) return cycle(A.walk[d], e.walkT, 9);
  return cycle(A.idle[d], G.t, 2);
}
function aimVec() {
  return P.dir === 'side'
    ? [P.flip ? -1 : 1, 0]
    : [0, P.dir === 'down' ? 1 : -1];
}
const gokuSpecs = FORM.map((f) =>
  makeSpec(standIn(f.aura ? f.aura[0] : '#e8e8f0')),
);
