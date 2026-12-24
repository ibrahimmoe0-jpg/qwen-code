'use strict';
// ---------- scenery ----------
// Tile and prop art is painted once per theme at half resolution, then
// blitted, so the map costs one drawImage per tile.
const INK = '#1a1020',
  PAINT = {},
  SCN = {},
  SCENES = {};
let SCENE, BIG, MINI;
function R(g, x, y, w, h, c) {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function blob(g, cx, cy, rx, ry, c) {
  g.fillStyle = c;
  cx = Math.round(cx);
  cy = Math.round(cy);
  ry = Math.round(ry);
  for (let y = -ry; y <= ry; y++) {
    const hw = Math.round(rx * Math.sqrt(1 - (y / (ry + 0.5)) ** 2));
    g.fillRect(cx - hw, cy + y, hw * 2 + 1, 1);
  }
}
function lump(g, parts, c) {
  for (const [x, y, rx, ry] of parts) blob(g, x, y, rx + 1, ry + 1, INK);
  for (const [x, y, rx, ry] of parts) blob(g, x, y, rx, ry, c);
}
function shadow(g, w, h) {
  blob(g, w / 2, h - 3, w * 0.4, 2, 'rgba(10,6,24,0.3)');
}
function artCanvas(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w * 2;
  c.height = h * 2;
  const g = c.getContext('2d');
  g.scale(2, 2);
  paint(g);
  return c;
}
function buildScenery(name) {
  const T = THEME[name],
    D = SCN[name],
    r = mulberry(name.length * 977 + name.charCodeAt(0)),
    set = (n, w, h, ...layers) =>
      Array.from({ length: n }, (_, i) =>
        artCanvas(w, h, (g) => {
          for (const [kind, opt] of layers)
            PAINT[kind](g, { T, r, i, w, h, ...opt });
        }),
      );
  return {
    ground: set(6, 24, 24, D.ground),
    alt: set(3, 24, 24, D.ground, D.alt),
    water: set(3, 24, 24, D.water),
    bank: set(3, 24, 4, ['bank', { pit: D.still }]),
    top: set(3, 24, 24, D.wall),
    face: set(3, 24, 24, [D.wall[0], { ...D.wall[1], face: true }]),
    objs: D.objs.flatMap(([kind, n, opt]) => set(n, 24, 36, [kind, opt])),
    big: set(2, 48, 60, D.big),
    foam: D.still ? null : shade(T.water, 1.5),
  };
}
function setScene() {
  const name = SAGAS[G.saga].theme,
    T = THEME[name],
    s = Math.min(3, Math.floor(88 / MW));
  SCENE = SCENES[name] || (SCENES[name] = buildScenery(name));
  BIG = new Uint8Array(MW * MH);
  MINI = document.createElement('canvas');
  MINI.width = MW * s;
  MINI.height = MH * s;
  const g = MINI.getContext('2d'),
    tint = [
      shade(T.ground, 0.55),
      shade(T.ground, 0.55),
      shade(T.solid, 0.8),
      shade(T.water, 0.9),
      '#0c0a18',
    ];
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++) {
      const k = y * MW + x;
      g.fillStyle = tint[MAP[y][x]];
      g.fillRect(x * s, y * s, s, s);
      if (
        x < MW - 1 &&
        y < MH - 1 &&
        [k, k + 1, k + MW, k + MW + 1].every(
          (c) => !BIG[c] && MAP[(c / MW) | 0][c % MW] === T_SOLID,
        )
      ) {
        BIG[k] = 1;
        BIG[k + 1] = BIG[k + MW] = BIG[k + MW + 1] = 2;
      }
    }
}
function drawAmbient() {
  const f = SCN[SAGAS[G.saga].theme].fx;
  if (!f) return;
  for (let i = 0; i < f.n; i++) {
    const k = 0.6 + (i % 5) * 0.2,
      x = i * 137.5 + G.t * f.vx * k + Math.sin(G.t + i) * 8 - G.camX,
      y = i * 71.3 + G.t * f.vy * k - G.camY;
    px(
      ((x % W) + W) % W,
      ((y % H) + H) % H,
      2,
      2,
      f.colors[i % f.colors.length],
    );
  }
}
PAINT.grass = (g, { T, r, i }) => {
  R(g, 0, 0, 24, 24, T.ground);
  for (let k = 0; k < 6 + (i % 3) * 2; k++) {
    const x = (r() * 22) | 0,
      y = 1 + ((r() * 22) | 0);
    if (k < 2)
      blob(
        g,
        clamp(x + 1, 3, 20),
        Math.min(y + 1, 22),
        3,
        1,
        shade(T.ground, 0.94),
      );
    R(g, x, y, 1, 2, T.alt);
    R(g, x + 1, y - 1, 1, 2, shade(T.ground, 1.12));
    if (k < 3) R(g, x + 2, y, 1, 2, T.alt);
  }
};
PAINT.planks = (g, { T, r }) => {
  const dk = shade(T.ground, 0.7);
  for (let y = 0; y < 24; y += 8) {
    const j = 1 + ((r() * 8) | 0),
      w = r() < 0.5 ? 0 : 8 + ((r() * 6) | 0);
    R(g, 0, y, 24, 8, shade(T.ground, [1, 0.96, 1.03][y / 8]));
    R(g, j, y, w, 8, shade(T.ground, 0.93 + r() * 0.14));
    R(g, 0, y, 24, 1, shade(T.ground, 1.12));
    R(g, 0, y + 7, 24, 1, dk);
    R(g, (r() * 14) | 0, y + 3 + ((r() * 3) | 0), 6, 1, shade(T.ground, 0.88));
    for (const x of [j, j + w]) {
      R(g, x, y + 1, 1, 6, dk);
      R(g, x + 2, y + 2, 1, 1, shade(T.ground, 0.6));
    }
  }
};
PAINT.speck = (g, { T, r, n = 6, arc }) => {
  // fixed brightness step, so the flecks also show on dark ground
  const d = 14 / parseInt(T.ground.slice(1, 3), 16),
    hi = shade(T.ground, 1 + 2 * d);
  R(g, 0, 0, 24, 24, T.ground);
  for (let k = 0; k < n * 2; k++)
    R(
      g,
      (r() * 24) | 0,
      (r() * 24) | 0,
      1,
      1,
      shade(T.ground, k & 1 ? 1 - d : 1 + d),
    );
  for (let k = 0; k < n; k++) {
    const x = (r() * 18) | 0,
      y = 1 + ((r() * 21) | 0);
    if (arc) {
      R(g, x + 1, y, 4, 1, T.alt);
      R(g, x, y + 1, 1, 1, T.alt);
      R(g, x + 5, y + 1, 1, 1, T.alt);
    } else if (k & 1) {
      R(g, x, y, 2, 1, hi);
      R(g, x + 1, y + 1, 2, 1, T.alt);
    } else {
      R(g, x, y, 2, 1, T.alt);
      R(g, x + 3, y + 2, 1, 1, hi);
    }
  }
};
PAINT.slab = (g, { T, r, rows = 1 }) => {
  const bh = 24 / rows;
  for (let k = 0; k < rows; k++)
    for (let x = k % 2 ? -12 : 0; x < 24; x += 24) {
      const y = k * bh;
      R(g, x, y, 24, bh, k % 2 ? T.ground : shade(T.ground, 0.96 + r() * 0.08));
      R(g, x, y, 24, 1, shade(T.ground, 1.1));
      R(g, x, y, 1, bh, shade(T.ground, 1.1));
      R(g, x, y + bh - 1, 24, 1, T.alt);
      R(g, x + 23, y, 1, bh, T.alt);
    }
  for (let k = 0; k < 3; k++) {
    const x = 2 + ((r() * 8) | 0) + (r() < 0.5 ? 12 : 0);
    R(g, x, 2 + ((r() * (bh - 5)) | 0) + (k % rows) * bh, 2, 1, T.alt);
  }
};
PAINT.marble = (g, { T, r }) => {
  for (let q = 0; q < 4; q++) {
    const qx = (q & 1) * 12,
      qy = (q >> 1) * 12,
      c = q % 3 ? T.alt : T.ground,
      d = r() < 0.5 ? 1 : -1,
      x = qx + 5 - d * 3 + ((r() * 3) | 0),
      y = qy + 2 + ((r() * 3) | 0);
    R(g, qx, qy, 12, 12, c);
    R(g, qx, qy, 12, 1, shade(T.ground, 1.06));
    R(g, qx + 11, qy, 1, 12, shade(T.alt, 0.9));
    R(g, qx, qy + 11, 12, 1, shade(T.alt, 0.9));
    if (r() < 0.3)
      for (let k = 0; k < 5; k++)
        R(g, x + k * d, y + k + (k > 2), 2, 1, shade(c, 0.9));
  }
};
PAINT.flowers = (g, { T, r }) => {
  const a0 = r() * 6;
  for (let k = 0; k < 5; k++) {
    const d = 2 + k * 1.5 + r(),
      x = (11 + Math.cos(a0 + k * 2.4) * d) | 0,
      y = (10 + Math.sin(a0 + k * 2.4) * d * 0.8) | 0,
      c = ['#ffffff', '#ffb0d0', '#fff0a0'][(r() * 3) | 0];
    R(g, x - 1, y + 3, 5, 1, T.alt);
    R(g, x, y + 2, 3, 1, T.alt);
    R(g, x + 1, y, 1, 3, c);
    R(g, x, y + 1, 3, 1, c);
    R(g, x + 1, y + 1, 1, 1, '#f0a020');
  }
};
PAINT.pebbles = (g, { T, r }) => {
  for (let k = 0; k < 5; k++) {
    const x = 2 + ((r() * 17) | 0),
      y = 3 + ((r() * 16) | 0),
      w = 2 + (k % 3),
      h = 1 + (w > 2);
    R(g, x + 1, y + 1, w, h, 'rgba(10,6,24,0.2)');
    R(g, x, y, w, h, T.solidShade);
    R(g, x, y, w - 1, 1, T.solid);
  }
};
PAINT.cracks = (g, { T, r, i, c = shade(T.alt, 0.75) }) => {
  const n = 5 + ((r() * 4) | 0);
  let a = 2 + ((r() * (21 - 2 * n)) | 0),
    b = 4 + ((r() * (i > 1 ? 5 : 15)) | 0);
  for (let k = 0; k < n; k++) {
    if (i & 1) R(g, b, a, 1, 2, c);
    else R(g, a, b, 2, 1, c);
    a += 2;
    b = clamp(b + ((r() * 3) | 0) - 1 + (i > 1), 2, 21);
  }
};
PAINT.confetti = (g, { r }) => {
  for (let k = 0; k < 9; k++)
    R(
      g,
      2 + ((r() * 20) | 0),
      2 + ((r() * 20) | 0),
      1 + (k & 1),
      1,
      ['#f06080', '#ffe050', '#60c0ff', '#80e060'][k % 4],
    );
};
PAINT.inlay = (g, { T }) => {
  for (let k = 0; k < 6; k++)
    for (const [x, y] of [
      [11 - k, 6 + k],
      [12 + k, 6 + k],
      [11 - k, 17 - k],
      [12 + k, 17 - k],
    ])
      R(g, x, y, 1, 1, y > 11 ? '#b08828' : '#e8c858');
  R(g, 10, 10, 4, 4, T.water);
  R(g, 10, 10, 2, 1, '#ffffff');
};
PAINT.puddle = (g, { T, r, i }) => {
  const p = [
    [12, 12, 4 + i, 3],
    [i & 1 ? 15 : 9, 9 + r() * 2, 3, 2],
    [i & 1 ? 9 : 15, 14 + r() * 2, 2 + r() * 2, 1],
  ];
  for (const [c, d] of [
    [T.alt, 1],
    [shade(T.water, 1.1), 0],
    [T.water, -1],
  ])
    for (const [x, y, rx, ry] of p) blob(g, x, y, rx + d, ry + d, c);
  R(g, 9, 11, 3, 1, '#ffffff');
  R(g, 13, 13, 2, 1, '#ffffff');
};
PAINT.water = (g, { T, i }) => {
  const hi = shade(T.water, 1.3);
  R(g, 0, 0, 24, 24, T.water);
  for (let k = 0; k < 3; k++) {
    const x = (k * 9 + i * 5) % 17,
      y = 2 + k * 8,
      m = 4 - (k % 2) * 2;
    blob(g, 6 + ((x + 9) % 12), y + 4, 5, 1, shade(T.water, 0.94));
    R(g, x + 2, y, m, 1, hi);
    R(g, x, y + 1, 2, 1, hi);
    R(g, x + m + 2, y + 1, 2, 1, hi);
    if (k === i) R(g, x + 2, y, 2, 1, shade(T.water, 1.6));
  }
};
PAINT.pit = (g, { T, r, i }) => {
  R(g, 0, 0, 24, 24, T.water);
  for (let k = 0; k < 5; k++) {
    const x = 1 + ((r() * 22) | 0),
      y = 1 + ((r() * 22) | 0);
    if (!k && !i) {
      R(g, x - 1, y, 3, 1, '#6070a0');
      R(g, x, y - 1, 1, 3, '#6070a0');
    }
    R(
      g,
      x,
      y,
      1,
      1,
      ['#ffffff', '#9ab0d0', '#c8a0ff', '#6070a0', '#4a5078'][k],
    );
  }
};
PAINT.bank = (g, { T, r, pit }) => {
  R(g, 0, 0, 24, 1, shade(T.ground, 0.8));
  R(g, 0, 1, 24, 3, shade(T.ground, 0.5));
  for (let k = 0; k < 4; k++) {
    R(g, (r() * 22) | 0, 1, 2, 1, shade(T.ground, 0.8));
    R(g, (r() * 22) | 0, 2, 2, 1, shade(T.ground, 0.4));
  }
  R(g, 0, 3, 24, 1, pit ? shade(T.ground, 0.3) : shade(T.water, 1.5));
};
PAINT.hedge = (g, { T, r, face }) => {
  R(g, 0, 0, 24, 24, T.wall);
  if (face) {
    R(g, 0, 16, 24, 8, shade(T.wall, 0.6));
    R(g, 0, 23, 24, 1, shade(T.wall, 0.35));
    for (let k = 0; k < 5; k++)
      blob(g, r() * 24, 19 + r() * 2, 2, 1, shade(T.wall, 0.8));
  }
  for (let k = 0; k < (face ? 12 : 16); k++) {
    const x = (k % 4) * 6 + ((k >> 2) % 2) * 3 + ((r() * 3) | 0),
      y = 2 + (k >> 2) * 6 + ((r() * 3) | 0);
    blob(g, x + 1, y + 1, 2, 1, shade(T.wall, 0.7));
    blob(g, x, y, 2, 1, shade(T.wall, 1.4));
    R(g, x - 1, y - 1, 2, 1, shade(T.wall, 1.8));
  }
};
PAINT.brick = (g, { T, r, face }) => {
  const course = (y, h, k) => {
    for (let x = (y / (h + 1)) % 2 ? -6 : 0; x < 24; x += 12) {
      R(
        g,
        x + 1,
        y,
        11,
        h,
        shade(T.wall, k + (x < 0 || x > 12 ? 0.05 : r() * 0.1)),
      );
      R(g, x + 1, y, 11, 1, shade(T.wall, k * 1.18));
    }
  };
  R(g, 0, 0, 24, 24, shade(T.wall, 0.9));
  for (let y = 0; y < (face ? 6 : 24); y += 6) course(y, 5, 1.25);
  if (!face) return;
  R(g, 0, 5, 24, 1, shade(T.wall, 1.7));
  R(g, 0, 6, 24, 1, T.wall);
  R(g, 0, 7, 24, 17, shade(T.wall, 0.55));
  for (let y = 8; y < 24; y += 4) course(y, 3, 1.22 - y * 0.02);
};
PAINT.cliff = (g, { T, r, face, cap }) => {
  R(g, 0, 0, 24, 24, cap || T.wall);
  for (let k = 0; k < (cap || face ? 3 : 5); k++) {
    const x = 5 + r() * 13,
      y = 3 + r() * (face ? 2 : 17),
      w = 2 + ((r() * 3) | 0);
    blob(g, x + 1, y + 1, w, w >> 1, shade(T.wall, 0.7));
    blob(g, x, y, w, w >> 1, shade(T.wall, 1.25));
    R(g, x - 1, y - (w >> 1), 2, 1, shade(T.wall, 1.6));
    if (cap) R(g, (r() * 22) | 0, (r() * 23) | 0, 2, 1, shade(cap, 0.9));
  }
  if (!face) return;
  for (let x = 0; x < 24; ) {
    const w = 2 + ((r() * 3) | 0),
      k = 0.7 + r() * 0.4,
      y = 9 + ((r() * 9) | 0),
      d = 7 + ((r() * 3) | 0);
    R(g, x, 7, w, 17, shade(T.wall, k));
    R(g, x, y, w, 24 - y, shade(T.wall, k * 0.8));
    R(g, x, y, w, 1, shade(T.wall, k * 1.3));
    if (cap) {
      R(g, x, 0, w, d, cap);
      R(g, x, d - 1, w, 1, shade(cap, 0.82));
    }
    x += w;
  }
  R(g, 0, 21, 24, 3, 'rgba(0,0,0,0.3)');
  if (!cap) R(g, 0, 7, 24, 1, shade(T.wall, 1.6));
};
PAINT.hull = (g, { T, r, face }) => {
  const k = face ? 1 : 1.5;
  R(g, 0, 0, 24, 24, shade(T.wall, k * 0.65));
  for (let x = 0; x < 24; x += 6) {
    const y = 3 + ((r() * 8) | 0),
      h = 6 + ((r() * 6) | 0);
    R(g, x + 1, 0, 5, 24, shade(T.wall, k));
    R(g, x + 1, y, 5, h, shade(T.wall, k * (0.88 + r() * 0.24)));
    R(g, x + 1, y + h, 5, 1, shade(T.wall, k * 0.65));
    R(g, x + 3, y + h + 2, 1, 1, shade(T.wall, k * 0.65));
  }
  if (face) {
    R(g, 0, 0, 24, 6, shade(T.wall, 1.5));
    R(g, 0, 0, 24, 1, shade(T.wall, 1.9));
    R(g, 0, 6, 24, 1, shade(T.wall, 0.55));
    R(g, 0, 7, 24, 2, 'rgba(0,0,0,0.2)');
    R(g, 0, 21, 24, 3, shade(T.wall, 0.55));
  }
};
PAINT.space = (g, o) => {
  PAINT.pit(g, { ...o, T: { water: o.T.wall } });
  if (o.face) {
    R(g, 0, 20, 24, 4, shade(o.T.ground, 0.6));
    R(g, 0, 20, 24, 1, shade(o.T.ground, 1.15));
    R(g, 0, 23, 24, 1, shade(o.T.ground, 0.45));
  }
};
function clump(g, parts, c, hi) {
  for (const [x, y, rx, ry] of parts) blob(g, x, y, rx + 1, ry + 1, INK);
  for (const [x, y, rx, ry, e, lit] of parts) {
    blob(g, x, y, rx, ry, shade(c, 0.72));
    blob(g, x - e, y - e, rx - e, ry - e, c);
    if (lit) blob(g, x - rx * 0.3, y - ry * 0.4, rx * 0.5, ry * 0.4, hi);
  }
}
PAINT.rock = (g, { T, r, w, h, c = T.solid, d = T.solidShade }) => {
  const by = h - 4,
    stone = (x, rx, H) => {
      const a = 0.3 + r() * 0.3,
        b = 0.15 + r() * 0.25;
      for (let pass = 0; pass < 2; pass++)
        for (let y = 0; y <= H; y++) {
          const t = y / H,
            tuck = 0.8 + (1 - t) * 2,
            l = Math.round(rx * Math.min(1, a + t * 1.5, tuck)),
            q = Math.round(rx * Math.min(1, b + t * 1.3, tuck)),
            m = Math.round(rx * (b + t * 0.2)),
            Y = by - H + y;
          if (!pass) R(g, x - l - 1, Y - 1, l + q + 3, 3, INK);
          else {
            R(
              g,
              x - l,
              Y,
              l + m,
              1,
              t < 0.3 ? shade(c, 1.3) : t > 0.85 ? d : c,
            );
            R(g, x + m, Y, q - m + 1, 1, d);
          }
        }
      if (rx > 6)
        for (let i = 0; i < 3; i++)
          R(g, x - rx * 0.1 - i, by - H * (0.7 - i * 0.14), 1, H * 0.14 + 1, d);
    };
  shadow(g, w, h);
  for (const [x, rx, H] of w > 24
    ? [
        [13, 9, 25],
        [-4, 15, 33],
        [12, 10, 16],
        [-15, 6, 9],
      ]
    : [
        [0, 9, 14],
        [r() < 0.5 ? -7 : 6, 3, 4],
      ])
    stone(w / 2 + x, rx, H + ((r() * 3) | 0));
};
PAINT.tree = (g, { r, w, h, leaf = '#3f9a44', dot = '#8fe070', snow }) => {
  const s = w / 24,
    cx = w / 2,
    by = h - 4,
    P = [];
  shadow(g, w, h);
  for (const [f, y] of [
    [0, 13 * s],
    [1, s],
  ]) {
    R(g, cx - 2 * s - f - 1, by - y, 4 * s + 2 * f + 2, y + 1, INK);
    R(g, cx - 2 * s - f, by - y, 4 * s + 2 * f, y, '#7a5234');
    R(g, cx, by - y, 2 * s + f, y, '#5a3a24');
  }
  R(g, cx - 2 * s, by - 13 * s, 2 * s, 6 * s, '#5a3a24');
  R(g, cx - s, by - 5 * s, 1, 2 * s, '#5a3a24');
  for (const [y, rx, ry, ...xs] of s > 1
    ? [
        [23, 9, 7, -10, 10],
        [32, 8, 7, -14, 0, 14],
        [41, 9, 7, -7, 8],
        [47, 8, 6, 0],
      ]
    : [
        [11, 5, 4, -4, 4],
        [17, 5, 5, -5, 5],
        [22, 7, 5, 0],
      ])
    for (const x of xs)
      P.push([
        cx + x,
        by - y + ((r() * 3) | 0) - 1,
        rx,
        ry,
        x > 0 ? 2 : 1,
        snow || (x <= 0 && y > 12 * s),
      ]);
  clump(g, P, leaf, snow ? '#f4f8fc' : shade(leaf, 1.22));
  for (let k = 0; k < 6 * s; k++) {
    const [x, y, a, b] = P[(r() * P.length) | 0];
    R(g, x + (r() - 0.5) * a, y + (r() - 0.5) * b, s, 1, dot);
  }
};
PAINT.bush = (g, { r, w, h, leaf = '#3f9a44', dot = '#f04060', pot }) => {
  const cx = w / 2,
    by = h - (pot ? 9 : 4),
    P = [
      [cx + 4, by - 4, 5, 4, 2],
      [cx - 4, by - 4, 5, 4, 1, 1],
      [cx + 1, by - 8, 5, 4, 1, 1],
    ];
  shadow(g, w, h);
  if (pot) {
    R(g, cx - 5, by + 1, 10, 6, INK);
    R(g, cx - 4, by + 2, 8, 4, pot);
    R(g, cx + 1, by + 2, 3, 4, shade(pot, 0.75));
    R(g, cx - 6, by - 1, 12, 4, INK);
    R(g, cx - 5, by, 10, 2, shade(pot, 1.25));
  }
  clump(g, P, leaf, shade(leaf, 1.22));
  for (let k = 0; k < 4; k++) {
    const [x, y, a, b] = P[(r() * 3) | 0];
    R(g, x + (r() - 0.5) * a, y + (r() - 0.5) * b, 1, 1, dot);
  }
};
function shard(g, x, by, hw, H, c, k) {
  for (let pass = 0; pass < 2; pass++)
    for (let y = 0; y <= H; y++) {
      const t = 1 - y / H,
        X = x + Math.round(y * k * 0.12),
        a = Math.round(hw * 1.3 * Math.min(1, t * 4)),
        b = Math.round(hw * 0.7 * Math.min(1, t * 2)),
        L = k > 0 ? a : b;
      if (!pass) R(g, X - L - 1, by - y - 1, a + b + 3, 2, INK);
      else {
        R(
          g,
          X - L,
          by - y,
          L,
          1,
          shade(c, t < (k > 0 ? 0.25 : 0.5) ? 1.5 : 1.1),
        );
        R(g, X, by - y, 1, 1, shade(c, 1.5));
        R(g, X + 1, by - y, a + b - L, 1, shade(c, 0.72));
        if (L > 2 && t > 0.4 && t < 0.5)
          R(g, X - L + 1, by - y, 1, 1, '#ffffff');
      }
    }
}
PAINT.crystal = (g, { T, r, w, h, c = T.solid }) => {
  const s = w / 24,
    L = [
      [-6, 2, 11, -1],
      [6, 2, 14, 1],
      [-1, 3, 19 + ((r() * 6) | 0), r() < 0.5 ? -1 : 1],
      [3, 2, 9, -1],
    ];
  shadow(g, w, h);
  if (s > 1) L.push([-9.5, 1, 4, -1], [9, 1, 5, 1], [-3.5, 1.5, 6, 1]);
  for (const [dx, hw, H, k] of L)
    shard(g, w / 2 + dx * s, h - 4, hw * s, H * s, c, k);
};
PAINT.pillar = (g, { T, r, w, h, broken }) => {
  const cx = w / 2,
    by = h - 3,
    top = broken ? by - 13 - ((r() * 6) | 0) : 7,
    hh = by - 3 - top,
    flip = broken && r() < 0.5,
    cut = [...Array(10)].map((_, i) =>
      broken ? ((flip ? 9 - i : i) * 0.6 + r() * 2) | 0 : 0,
    ),
    hi = shade(T.solid, 1.2),
    mid = shade(T.solid, 0.88),
    tone = [
      T.solid,
      hi,
      hi,
      T.solid,
      mid,
      T.solid,
      T.solid,
      mid,
      T.solidShade,
      T.solidShade,
    ];
  shadow(g, w, h);
  R(g, cx - 8, by - 4, 16, 5, INK);
  R(g, cx - 7, by - 3, 14, 3, T.solidShade);
  R(g, cx - 7, by - 3, 14, 1, T.solid);
  R(g, cx - 7, by - 6, 14, 2, INK);
  cut.forEach((d, i) => R(g, cx - 6 + i, top + d - 1, 3, hh - d + 1, INK));
  cut.forEach((d, i) => {
    R(g, cx - 5 + i, top + d, 1, hh - d, tone[i]);
    if (broken) R(g, cx - 5 + i, top + d, 1, 1, shade(T.solid, 1.45));
  });
  R(g, cx - 6, by - 5, 12, 1, hi);
  R(g, cx - 6, by - 4, 12, 1, T.solidShade);
  if (broken) {
    const x = flip ? cx - 11 : cx + 6;
    R(g, x, by - 3, 5, 4, INK);
    R(g, x + 1, by - 2, 3, 2, T.solid);
    R(g, x + 1, by - 2, 3, 1, hi);
  } else {
    R(g, cx - 8, top - 5, 16, 5, INK);
    R(g, cx - 7, top - 4, 14, 3, shade(T.solid, 1.25));
    R(g, cx - 7, top - 2, 14, 1, T.solid);
    R(g, cx - 7, top - 1, 14, 3, INK);
    R(g, cx - 6, top, 12, 1, hi);
    R(g, cx - 6, top + 1, 12, 1, T.solidShade);
  }
};
PAINT.table = (g, { T, r, w, h }) => {
  const s = w / 24,
    cx = w / 2,
    rx = 10 * s - 1,
    ty = h - 4 - 10 * s,
    n = 2 + 2 * s,
    a0 = r(),
    fold = shade(T.solidShade, 0.85);
  shadow(g, w, h);
  R(g, cx - rx - 1, ty, rx * 2 + 3, 7 * s, INK);
  lump(
    g,
    [
      [cx, ty + 7 * s, rx, 3 * s],
      [cx, ty, rx, 4 * s],
    ],
    T.solidShade,
  );
  R(g, cx - rx, ty, rx * 2 + 1, 7 * s, T.solidShade);
  for (let x = cx - 7 * s; x < cx + rx - s; x += 4 * s) {
    R(g, x, ty, s, 9 * s, fold);
    R(g, x + s, ty, s, 9 * s, T.solid);
  }
  blob(g, cx, ty + 1, rx, 4 * s, fold);
  blob(g, cx, ty, rx, 4 * s, T.solid);
  for (let k = 0; k < n; k++) {
    const a = 3.1416 + ((k + 0.2 + a0 * 0.6) * 6.2832) / n,
      x = cx + Math.round(Math.cos(a) * 6.5 * s),
      y = ty + Math.round(Math.sin(a) * 2.2 * s),
      c = ['#f06080', '#ffe050', '#80c040', '#c87838'][
        (k + ((a0 * 8) | 0)) % 4
      ];
    if (k === n / 2) {
      lump(
        g,
        [
          [cx, ty - s, 3 * s - 1, s],
          [cx, ty - 3 * s, 2 * s - 1, s],
        ],
        '#fff0d8',
      );
      R(g, cx - 2 * s + 1, ty - s, 4 * s - 1, s, '#f8a0b8');
      R(g, cx, ty - 4 * s, s, s, '#e04060');
    }
    blob(g, x, y, 2 * s, s, '#9aa0b8');
    R(g, x - s, y - s, 2 * s + 1, 2 * s, c);
    R(g, x - s, y - s, s, s, shade(c, 1.3));
  }
};
PAINT.crate = (g, { r, w, h, c = '#b8864a' }) => {
  const by = h - 3;
  shadow(g, w, h);
  for (const [x, y, z] of r() < 0.5
    ? [[4, by - 16, 16]]
    : [
        [4, by - 16, 16],
        [7, by - 26, 11],
      ]) {
    R(g, x, y, z, z + 1, INK);
    R(g, x + 1, y + 1, z - 2, z - 1, c);
    R(g, x + 1, y + 1, z - 2, 4, shade(c, 1.25));
    R(g, x + 1, y + 5, z - 2, 1, shade(c, 0.65));
    R(g, x + 1, y + z - 1, z - 2, 1, shade(c, 0.65));
    for (let k = 1; k < 3; k++)
      R(g, x + Math.round((z * k) / 3), y + 6, 1, z - 7, shade(c, 0.8));
  }
};
PAINT.rubble = (g, { T, r, w, h }) => {
  const s = w / 24,
    by = h - 3,
    n = 5 + 2 * s;
  shadow(g, w, h);
  R(g, w / 2 - 2 * s, by - 18 * s, 1, 9 * s, '#9a5a3a');
  R(g, w / 2 - 2 * s, by - 18 * s, 2 * s, 1, '#9a5a3a');
  R(g, w / 2 + 3 * s, by - 15 * s, 1, 7 * s, '#9a5a3a');
  for (let k = 0; k < n + 2; k++) {
    const t = Math.min(1, k / (n - 1)),
      q = k < n ? s : s * 0.45,
      bw = ((4 + r() * 5) * q) | 0,
      bh = ((3 + r() * 3) * q) | 0,
      m = 1 + bh / 2,
      x =
        clamp(
          w / 2 +
            (((k * 0.618 + r() * 0.3) % 1) - 0.5) * w * (0.25 + 0.75 * t) -
            bw / 2,
          m,
          w - bw - m,
        ) | 0,
      y = (by - bh - (1 - t) * 10 * s) | 0,
      lean = (((r() * 3) | 0) - 1) / 2,
      c = 1 + r() * 0.4;
    for (let pass = 0; pass < 2; pass++)
      for (let j = 0; j < bh; j++) {
        const xx = x + Math.round(j * lean);
        if (!pass) {
          R(g, xx - 1, y + j, bw + 2, 1, INK);
          R(g, xx, y + j - 1, bw, 3, INK);
        } else {
          R(g, xx, y + j, bw, 1, shade(T.solid, j < bh / 3 ? c + 0.6 : c));
          R(g, xx + bw - (bw >> 2), y + j, bw >> 2, 1, shade(T.solid, c - 0.3));
        }
      }
  }
};
PAINT.lamp = (g, { w, h, c = '#d8b040' }) => {
  const cx = w / 2,
    by = h - 3;
  shadow(g, w, h);
  R(g, cx - 4, by - 3, 9, 4, INK);
  R(g, cx - 3, by - 2, 7, 2, c);
  R(g, cx - 3, by - 2, 7, 1, shade(c, 1.3));
  R(g, cx - 2, by - 22, 5, 20, INK);
  R(g, cx - 1, by - 22, 3, 20, c);
  R(g, cx - 1, by - 22, 1, 20, shade(c, 1.3));
  R(g, cx + 1, by - 22, 1, 20, shade(c, 0.7));
  blob(g, cx, by - 25, 6, 6, 'rgba(255,240,170,0.3)');
  lump(g, [[cx, by - 25, 3, 3]], '#fff4b0');
  R(g, cx - 1, by - 27, 1, 1, '#ffffff');
  R(g, cx - 3, by - 22, 7, 3, INK);
  R(g, cx - 2, by - 21, 5, 1, c);
};
PAINT.fountain = (g, { T, w, h }) => {
  const cx = w / 2,
    by = h - 5,
    wet = shade(T.water, 1.35),
    foam = shade(T.water, 1.9);
  shadow(g, w, h);
  lump(g, [[cx, by - 14, 21, 13]], T.solidShade);
  blob(g, cx - 1, by - 17, 20, 11, shade(T.solid, 1.25));
  blob(g, cx, by - 16, 20, 11, T.solid);
  blob(g, cx, by - 16, 16, 8, shade(T.solidShade, 0.7));
  blob(g, cx, by - 15, 15, 7, T.water);
  blob(g, cx - 3, by - 17, 8, 3, wet);
  blob(g, cx, by - 15, 5, 2, foam);
  R(g, cx + 6, by - 11, 4, 1, wet);
  R(g, cx - 12, by - 13, 3, 1, wet);
  R(g, cx - 3, by - 34, 6, 20, INK);
  R(g, cx - 2, by - 33, 4, 18, T.solid);
  R(g, cx - 2, by - 33, 1, 18, shade(T.solid, 1.25));
  R(g, cx + 1, by - 33, 1, 18, T.solidShade);
  lump(g, [[cx, by - 35, 7, 2]], T.solid);
  R(g, cx - 4, by - 33, 9, 1, T.solidShade);
  blob(g, cx, by - 36, 5, 1, wet);
  R(g, cx, by - 44, 1, 8, '#ffffff');
  for (const d of [-1, 1]) {
    R(g, cx + d * 2, by - 42, 1, 2, foam);
    R(g, cx + d * 3, by - 40, 1, 3, foam);
    R(g, cx + d * 7, by - 34, 1, 17, foam);
    blob(g, cx + d * 7, by - 16, 2, 1, foam);
  }
};
PAINT.obelisk = (g, { T, w, h, glow }) => {
  const s = w / 24,
    cx = w / 2,
    by = h - 3,
    H = h - 8 - 3 * s,
    Hs = H - 5 * s;
  shadow(g, w, h);
  R(g, cx - 8 * s, by - 3 * s, 16 * s, 3 * s + 1, INK);
  R(g, cx - 8 * s + 1, by - 3 * s + 1, 16 * s - 2, 3 * s - 1, T.solidShade);
  R(g, cx - 8 * s + 1, by - 3 * s + 1, 16 * s - 2, 1, T.solid);
  for (let pass = 0; pass < 2; pass++)
    for (let y = 0; y < H; y++) {
      const half =
          y < 2 * s
            ? 7 * s
            : Math.round(
                y < Hs
                  ? (5.5 - (2 * y) / Hs) * s
                  : (3.5 * s * (H - y)) / (H - Hs),
              ),
        yy = by - 3 * s - y,
        k = y >= Hs ? 1.2 : y % (8 * s) === 8 * s - 1 ? 0.8 : 1;
      if (!pass) R(g, cx - half - 1, yy - 1, half * 2 + 2, 2, INK);
      else {
        R(g, cx - half, yy, half, 1, shade(T.solid, 1.2 * k));
        R(g, cx, yy, half, 1, shade(T.solidShade, k));
      }
    }
  if (glow) {
    R(
      g,
      cx - 2,
      by - 3 * s - H * 0.7 - 1,
      4,
      H * 0.4 + 2,
      'rgba(255,255,255,0.25)',
    );
    R(g, cx - 1, by - 3 * s - H * 0.7, 2, H * 0.4, glow);
  }
};
const PETALS = { n: 12, vx: 14, vy: 10, colors: ['#ffffff', '#ffd0e0'] },
  MOTES = { n: 14, vx: 4, vy: -9, colors: ['#ffffff', '#c8b0ff'] };
SCN.kingkai = {
  ground: ['grass'],
  alt: ['flowers'],
  water: ['water'],
  wall: ['hedge'],
  objs: [
    ['rock', 2],
    ['tree', 2],
    ['bush', 1],
  ],
  big: ['tree'],
  fx: PETALS,
};
SCN.party = {
  ground: ['planks'],
  alt: ['confetti'],
  water: ['water'],
  wall: ['hull'],
  objs: [
    ['table', 3],
    ['crate', 2],
  ],
  big: ['table'],
};
SCN.beerus = {
  ground: ['speck'],
  alt: ['pebbles'],
  water: ['water'],
  wall: ['cliff'],
  objs: [
    ['crystal', 2],
    ['rock', 2],
  ],
  big: ['crystal'],
  fx: MOTES,
};
SCN.ice = {
  ground: ['speck', { arc: true, n: 4 }],
  alt: ['puddle'],
  water: ['water'],
  wall: ['cliff', { cap: '#f4f8fc' }],
  objs: [
    ['rock', 2],
    ['crystal', 2, { c: '#a8d8f0' }],
    ['tree', 1, { leaf: '#4a7a70', dot: '#f4f8fc', snow: true }],
  ],
  big: ['crystal', { c: '#a8d8f0' }],
  fx: { n: 40, vx: -18, vy: 34, colors: ['#ffffff'] },
};
SCN.arena = {
  ground: ['slab'],
  alt: ['cracks'],
  water: ['water'],
  wall: ['brick'],
  objs: [
    ['pillar', 2],
    ['pillar', 1, { broken: true }],
  ],
  big: ['obelisk'],
  fx: { n: 10, vx: 22, vy: 3, colors: ['#fff4d8'] },
};
SCN.kai = {
  ground: ['grass'],
  alt: ['flowers'],
  water: ['water'],
  wall: ['hedge'],
  objs: [
    ['pillar', 1],
    ['tree', 2, { leaf: '#f0a0c0', dot: '#ffffff' }],
    ['bush', 1],
  ],
  big: ['tree', { leaf: '#f0a0c0', dot: '#ffffff' }],
  fx: PETALS,
};
SCN.ruins = {
  ground: ['speck', { n: 10 }],
  alt: ['cracks'],
  water: ['water'],
  wall: ['brick'],
  objs: [
    ['rubble', 3],
    ['pillar', 1, { broken: true }],
  ],
  big: ['rubble'],
  fx: { n: 18, vx: -8, vy: 16, colors: ['#9a9aa4', '#c86a40'] },
};
SCN.palace = {
  ground: ['marble'],
  alt: ['inlay'],
  water: ['water'],
  wall: ['brick'],
  objs: [
    ['pillar', 2],
    ['lamp', 1],
    ['bush', 1, { pot: '#b0a0c8' }],
  ],
  big: ['fountain'],
  fx: MOTES,
};
SCN.void = {
  ground: ['slab', { rows: 2 }],
  alt: ['cracks', { c: '#9fd8ff' }],
  water: ['pit'],
  wall: ['space'],
  still: true,
  objs: [
    ['rock', 2],
    ['obelisk', 1, { glow: '#9fd8ff' }],
  ],
  big: ['rock'],
  fx: MOTES,
};
