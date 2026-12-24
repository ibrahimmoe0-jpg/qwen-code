'use strict';
// ---------- code-drawn pixel sprites (3/4 view, native 36x40, drawn at 2x) ----------
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${Math.round((n >> 16) * k)},${Math.round(((n >> 8) & 255) * k)},${Math.round((n & 255) * k)})`;
}
const S2W = 36,
  S2H = 40,
  S2G = 36,
  S2CX = 18;
function hexRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mul(c, k) {
  return c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
}
function mulHex(h, k) {
  const c = mul(hexRgb(h), k);
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}
function makePal(o) {
  const hair = o.hairColor || o.skin,
    belt = o.belt || mulHex(o.pants, 0.6),
    boots = o.boots || belt,
    accent = o.accent || belt;
  const m = {
    skin: o.skin,
    hair,
    top: o.top,
    pants: o.pants,
    belt,
    boots,
    accent,
    gem: o.gem || '#8040c0',
    coat: o.coat || o.top,
  };
  const pal = {};
  for (const k in m) {
    const c = hexRgb(m[k]);
    pal[k] = {
      base: c,
      shade: mul(c, 0.72),
      light: mul(c, 1.18),
      out: [
        Math.round(c[0] * 0.36),
        Math.round(c[1] * 0.32),
        Math.round(c[2] * 0.4),
      ],
    };
  }
  pal.dark = {
    base: [24, 16, 24],
    shade: [24, 16, 24],
    light: [48, 48, 48],
    out: [24, 16, 24],
  };
  pal.white = {
    base: [248, 248, 248],
    shade: [200, 200, 208],
    light: [255, 255, 255],
    out: [96, 96, 104],
  };
  return pal;
}
// z order: 1 legs, 2 torso, 3 arms, 4 head, 5 hair, 6 extras
function renderSprite2(spec, dir, frame) {
  const pal = makePal(spec),
    W = S2W,
    H = S2H,
    cx = S2CX,
    G = S2G;
  const col = new Array(W * H).fill(null),
    zb = new Uint8Array(W * H),
    mat = new Array(W * H).fill(null),
    noOut = new Uint8Array(W * H);
  const set = (x, y, m, z, t = 'base', flag = 0) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = y * W + x;
    col[i] = pal[m][t];
    zb[i] = z;
    mat[i] = m;
    noOut[i] = flag;
  };
  const clear = (x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = y * W + x;
    col[i] = null;
    zb[i] = 0;
    mat[i] = null;
  };
  const box = (x, y, w, h, m, z, shade = true) => {
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) {
        let t = 'base';
        if (shade && w >= 4 && h >= 4) {
          if (xx === x + w - 2 || yy === y + h - 2) t = 'shade';
          if ((xx === x + 1 && yy === y + 1) || (xx === x + 2 && yy === y + 1))
            t = 'light';
        }
        set(xx, yy, m, z, t);
      }
  };
  const ex = spec.extras || [];
  const wide = spec.wide ? 1 : 0,
    side = dir === 'side',
    up = dir === 'up';
  const tw = side ? 8 + 2 * wide : 11 + 4 * wide,
    hw = 9 + 2 * wide,
    lw = 4 + wide;
  let legL = 0,
    legR = 0,
    armL = 0,
    armR = 0,
    bob = 0,
    lean = 0,
    eyesClosed = false,
    punch = false,
    windup = false,
    spread = 0;
  if (frame === 'walkA') {
    legL = 1;
    legR = -1;
    armL = -1;
    armR = 1;
    spread = 1;
  } else if (frame === 'walkB') {
    legL = -1;
    legR = 1;
    armL = 1;
    armR = -1;
    spread = -1;
  } else if (frame === 'idle2') {
    bob = 1;
  } else if (frame === 'attack') {
    punch = true;
  } else if (frame === 'windup') {
    windup = true;
  } else if (frame === 'hurt') {
    lean = side ? -1 : 0;
    eyesClosed = true;
    armL = -2;
    armR = -2;
    bob = 1;
  }
  const th = 8,
    ty = 22 + bob,
    tx = cx - Math.floor(tw / 2) + lean,
    legTop = 30;
  // legs
  const leg = (x, dy, w) => {
    box(
      x,
      legTop + Math.min(0, dy),
      w,
      G - legTop + 1 + Math.abs(dy),
      'pants',
      1,
    );
    box(x - (w >= 5 ? 0 : 0), G - 1 + dy, w + 1, 3, 'boots', 1, false);
  };
  if (!side) {
    leg(cx - lw - 1, legL, lw);
    leg(cx + 1, legR, lw);
  } else {
    const bx = cx - 3 + lean,
      fx = cx - 1 + lean;
    box(bx - spread, legTop, lw, G - legTop + 1, 'pants', 1);
    box(bx - spread * 2, G - 1, lw + 1, 3, 'boots', 1, false);
    box(fx + spread, legTop, lw, G - legTop + 1, 'pants', 1);
    box(fx + spread * 2, G - 1, lw + 1, 3, 'boots', 1, false);
  }
  // coat (long jacket over the legs)
  if (ex.includes('coat')) {
    box(tx, ty + th - 2, tw, 9, 'coat', 2);
    for (let yy = ty + th - 2; yy < ty + th + 7; yy++)
      set(cx + lean, yy, 'coat', 2, 'shade');
  }
  // torso: shoulders a little wider, waist a little narrower
  box(tx, ty, tw, th, 'top', 2);
  box(tx - 1, ty, 1, 3, 'top', 2, false);
  box(tx + tw, ty, 1, 3, 'top', 2, false);
  clear(tx, ty + th - 1);
  clear(tx + tw - 1, ty + th - 1);
  box(tx + 1, ty + th - 2, tw - 2, 2, 'belt', 2, false);
  if (!up && !side && spec.accent) {
    box(cx - 1 + lean, ty, 3, 1, 'accent', 2, false);
  }
  if (ex.includes('armor')) {
    box(tx - 2, ty - 1, 4, 3, 'accent', 3, false);
    box(tx + tw - 2, ty - 1, 4, 3, 'accent', 3, false);
    box(tx + 1, ty + 2, tw - 2, 1, 'accent', 2, false);
  }
  if (ex.includes('gem') && !up) {
    box(cx - 1 + lean, ty + 2, 3, 2, 'gem', 3, false);
  }
  // arms
  const armW = 3,
    armH = 7,
    ay = ty + 1;
  const arm = (ax, dy, z) => {
    box(ax, ay + dy, armW, armH, 'top', z);
    box(ax, ay + dy + armH - 2, armW, 2, 'skin', z, false);
    if (spec.accent) box(ax, ay + dy + armH - 3, armW, 1, 'accent', z, false);
  };
  if (!side) {
    const lx = tx - armW - 1,
      rx = tx + tw + 1;
    if (punch) {
      arm(lx, armL, 3);
      box(rx - 1, ay, armW, 5, 'top', 3);
      box(rx - 2, ay + 5, 4, 4, 'skin', 3, false);
      if (spec.accent) box(rx - 2, ay + 4, 4, 1, 'accent', 3, false);
    } else if (windup) {
      arm(lx, armL, 3);
      box(rx - 1, ay - 2, armW, 4, 'top', 3);
      box(rx - 2, ay + 1, 4, 3, 'skin', 3, false);
    } else {
      arm(lx, armL, 3);
      arm(rx, armR, 3);
    }
  } else {
    const nx = cx - 1 + lean;
    if (punch) {
      const fy = ay + 1;
      box(nx, fy, 8, 3, 'top', 3);
      box(nx + 7, fy - 1, 3, 4, 'skin', 3, false);
      if (spec.accent) box(nx + 5, fy, 1, 3, 'accent', 3, false);
    } else if (windup) {
      box(nx - 3, ay + 1, 4, 3, 'top', 3);
      box(nx - 5, ay, 3, 4, 'skin', 3, false);
    } else {
      box(nx + armL, ay, armW, armH, 'top', 3);
      box(nx + armL, ay + armH - 2, armW, 2, 'skin', 3, false);
      if (spec.accent)
        box(nx + armL, ay + armH - 3, armW, 1, 'accent', 3, false);
    }
  }
  // head: oval
  const hx = cx - Math.floor(hw / 2) + lean,
    hy = 12 + bob,
    hh = 10;
  box(cx - 2 + lean, hy + hh, 5, 1, 'skin', 4, false);
  box(hx, hy, hw, hh, 'skin', 4);
  for (const [dx, dy] of [
    [0, 0],
    [1, 0],
    [hw - 2, 0],
    [hw - 1, 0],
    [0, 1],
    [hw - 1, 1],
    [0, hh - 1],
    [1, hh - 1],
    [hw - 2, hh - 1],
    [hw - 1, hh - 1],
    [0, hh - 2],
    [hw - 1, hh - 2],
  ])
    clear(hx + dx, hy + dy);
  if (!up) {
    if (side) {
      const eX = cx + 1 + lean,
        eY = hy + 4;
      if (eyesClosed) box(eX, eY + 1, 2, 1, 'dark', 4, false);
      else {
        set(eX, eY, 'white', 4, 'base', 1);
        set(eX + 1, eY, 'white', 4, 'base', 1);
        set(eX, eY + 1, 'dark', 4, 'base', 1);
        set(eX + 1, eY + 1, 'dark', 4, 'base', 1);
      }
      set(hx + hw, hy + 5, 'skin', 4, 'base');
      set(hx + hw - 1, hy + 1, 'skin', 4, 'base');
      set(hx + 1, hy + 4, 'skin', 4, 'shade', 1);
      set(hx + 1, hy + 5, 'skin', 4, 'shade', 1);
      set(cx + 2 + lean, hy + 7, 'dark', 4, 'base', 1);
    } else {
      const eY = hy + 4;
      for (const eX of [cx - 3 + lean, cx + 1 + lean]) {
        if (eyesClosed) {
          set(eX, eY + 1, 'dark', 4, 'base', 1);
          set(eX + 1, eY + 1, 'dark', 4, 'base', 1);
        } else {
          set(eX, eY, 'white', 4, 'base', 1);
          set(eX + 1, eY, 'white', 4, 'base', 1);
          set(eX, eY + 1, 'dark', 4, 'base', 1);
          set(eX + 1, eY + 1, 'dark', 4, 'base', 1);
        }
      }
      set(cx + lean, hy + 7, 'dark', 4, 'base', 1);
      if (ex.includes('mustache')) {
        box(cx - 2 + lean, hy + 6, 5, 1, 'white', 6, false);
      }
    }
    if (ex.includes('gem')) {
      box(cx - 1 + lean, hy + 1, 2, 1, 'gem', 6, false);
    }
    if (ex.includes('shades'))
      box(hx + 1, hy + 4, hw - 2, 2, 'pants', 6, false);
    if (ex.includes('antennae'))
      for (const ax of [hx + 2, hx + hw - 3]) {
        box(ax, hy - 5, 1, 5, 'skin', 6, false);
        box(ax - 1, hy - 7, 3, 2, 'skin', 6, false);
      }
    if (ex.includes('visor')) {
      box(hx + 1, hy + 3, hw - 2, 2, 'accent', 6, false);
    }
  }
  // hair / head gear
  const r = (x, y, w, h) => box(x, y, w, h, 'hair', 5, false);
  const style = spec.hair || 'bald',
    top = hy;
  if (style === 'spiky') {
    if (up) {
      r(hx - 1, top - 3, hw + 2, 11);
      r(hx - 3, top, 2, 6);
      r(hx + hw + 1, top, 2, 6);
      r(hx + 1, top - 6, 2, 4);
      r(hx + 4, top - 7, 3, 5);
      r(hx + hw - 3, top - 6, 2, 4);
    } else if (side) {
      r(hx - 2, top - 3, hw + 1, 5);
      r(hx - 4, top - 1, 3, 8);
      r(hx - 6, top + 2, 2, 5);
      r(hx - 1, top - 7, 2, 5);
      r(hx + 2, top - 8, 3, 6);
      r(hx + 5, top - 6, 2, 4);
      r(hx + hw - 2, top - 4, 2, 3);
      r(hx - 1, top + 2, 3, 2);
      r(hx + hw - 3, top + 2, 2, 1);
    } else {
      r(hx - 1, top - 3, hw + 2, 5);
      r(hx - 3, top - 1, 2, 6);
      r(hx + hw + 1, top - 1, 2, 6);
      r(hx - 1, top - 7, 2, 5);
      r(hx + 2, top - 9, 2, 7);
      r(hx + Math.floor(hw / 2), top - 10, 2, 8);
      r(hx + hw - 4, top - 9, 2, 7);
      r(hx + hw - 1, top - 7, 2, 5);
      r(hx - 1, top + 2, 2, 2);
      r(hx + hw - 1, top + 2, 2, 2);
      r(hx + 2, top + 2, 2, 1);
      r(hx + hw - 4, top + 2, 2, 1);
    }
  } else if (style === 'flame') {
    if (side) {
      r(hx - 2, top - 2, hw + 2, 4);
      r(hx - 3, top - 6, hw, 4);
      r(hx - 4, top - 10, hw - 2, 4);
      r(hx - 5, top - 13, hw - 4, 3);
    } else {
      r(hx - 1, top - 2, hw + 2, 4);
      r(hx, top - 6, hw, 4);
      r(hx + 1, top - 10, hw - 2, 4);
      r(hx + 2, top - 13, hw - 4, 3);
      if (!up) {
        r(cx - 1 + lean, top + 2, 2, 2);
      } else r(hx - 1, top + 2, hw + 2, 6);
    }
  } else if (style === 'cap') {
    r(hx - 1, top - 2, hw + 2, 5);
    if (!up) box(hx, top + 2, hw, 1, 'accent', 6, false);
  } else if (style === 'long') {
    r(hx - 1, top - 2, hw + 2, 5);
    if (up) {
      r(hx - 1, top + 3, hw + 2, 10);
    } else if (side) {
      r(hx - 3, top - 1, 4, 13);
      r(hx + hw - 3, top + 2, 3, 1);
    } else {
      r(hx - 2, top + 2, 2, 10);
      r(hx + hw, top + 2, 2, 10);
      r(hx - 1, top + 2, 2, 2);
      r(hx + hw - 1, top + 2, 2, 2);
    }
  } else if (style === 'bob') {
    r(hx - 1, top - 2, hw + 2, 5);
    r(hx - 2, top + 2, 2, 6);
    r(hx + hw, top + 2, 2, 6);
    if (up) r(hx - 1, top + 3, hw + 2, 5);
    else if (!side) {
      r(hx - 1, top + 3, 3, 1);
      r(hx + hw - 2, top + 3, 3, 1);
    }
    if (side) {
      r(hx - 3, top, 3, 8);
    }
  } else if (style === 'catears' || style === 'longears') {
    const eh = style === 'catears' ? 8 : 12,
      ey0 = top - eh + 2;
    for (const bx of side ? [hx - 2, hx + 3] : [hx - 2, hx + hw - 3]) {
      for (let k = 0; k < eh; k++) {
        const w = k < 2 ? 1 : k < 5 ? 2 : 3;
        r(bx + (3 - w), ey0 + k, w, 1);
      }
      if (eh > 8)
        for (let k = 3; k < eh - 2; k++)
          set(bx + 2, ey0 + k, 'hair', 5, 'light');
    }
    if (up) r(hx - 1, top - 1, hw + 2, 4);
  } else if (style === 'bearears') {
    r(hx - 3, top - 1, 4, 4);
    r(hx + hw - 1, top - 1, 4, 4);
    if (up) r(hx - 1, top - 1, hw + 2, 5);
  } else if (style === 'horns') {
    for (const sgn of [-1, 1]) {
      const bx = sgn < 0 ? hx - 2 : hx + hw;
      r(bx, top - 1, 2, 2);
      r(bx + sgn, top - 3, 2, 2);
      r(bx + sgn * 2, top - 5, 2, 3);
    }
    if (up) r(hx - 1, top - 1, hw + 2, 5);
  } else if (style === 'mohawk') {
    if (side) {
      r(hx + 1, top - 7, 4, 9);
      r(hx - 1, top - 2, 3, 5);
    } else {
      r(cx - 1 + lean, top - 8, 3, 10);
      r(cx - 2 + lean, top - 3, 5, 5);
    }
    if (up) r(hx - 1, top - 1, hw + 2, 6);
  } else if (style === 'robot') {
    r(hx - 1, top - 3, hw + 2, 6);
    box(hx - 1, top + 3, hw + 2, 1, 'accent', 6, false);
    set(cx + lean, top - 5, 'accent', 6, 'base');
    set(cx + lean, top - 4, 'hair', 6, 'base');
  }
  // outline pass: silhouette edges and edges against a part further back
  const out = new Array(W * H).fill(null);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!col[i]) continue;
      if (noOut[i]) {
        out[i] = col[i];
        continue;
      }
      let edge = false;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx,
          ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) {
          edge = true;
          break;
        }
        const j = ny * W + nx;
        if (!col[j] || zb[j] < zb[i]) {
          edge = true;
          break;
        }
      }
      out[i] = edge ? pal[mat[i]].out : col[i];
    }
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const im = g.createImageData(W, H);
  for (let i = 0; i < W * H; i++) {
    const p = out[i];
    if (!p) continue;
    im.data[i * 4] = p[0];
    im.data[i * 4 + 1] = p[1];
    im.data[i * 4 + 2] = p[2];
    im.data[i * 4 + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return c;
}

const S2SCALE = 2;
function makeSpec(o) {
  const big = (o.wide || 1) > 1;
  return {
    o: {
      ...o,
      wide: big,
      hair: o.hair || 'bald',
      extras: o.extras || [],
    },
    hair: o.hair || 'bald',
    extras: o.extras || [],
    scale: o.scale || 1,
    wide: 1,
    key: JSON.stringify([
      o.skin,
      o.top,
      o.pants,
      o.belt,
      o.boots,
      o.accent,
      o.hair,
      o.hairColor,
      o.gem,
      o.extras,
      big,
      o.coat,
    ]),
  };
}
const spriteCache = new Map();
function getSprite(spec, dir, frame, flash) {
  const key = spec.key + '|' + dir + '|' + frame + '|' + (flash ? 1 : 0);
  let c = spriteCache.get(key);
  if (c) return c;
  c = renderSprite2(spec.o, dir, frame);
  if (flash) {
    const g = c.getContext('2d');
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
  }
  spriteCache.set(key, c);
  return c;
}
