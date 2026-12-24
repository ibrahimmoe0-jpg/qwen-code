'use strict';
// ---------- map ----------
const T_GROUND = 0,
  T_ALT = 1,
  T_SOLID = 2,
  T_WATER = 3,
  T_WALL = 4;
let MAP = [],
  MW = 40,
  MH = 30;
function carve(x0, y0, x1, y1) {
  const dx = Math.sign(x1 - x0),
    dy = Math.sign(y1 - y0);
  let x = x0,
    y = y0;
  for (;;) {
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const xx = x + a,
          yy = y + b;
        if (
          xx > 0 &&
          yy > 0 &&
          xx < MW - 1 &&
          yy < MH - 1 &&
          MAP[yy][xx] >= T_SOLID
        )
          MAP[yy][xx] = T_GROUND;
      }
    if (x === x1 && y === y1) break;
    x += dx;
    y += dy;
  }
}
function genMap(saga) {
  const S = SAGAS[saga],
    R = mulberry(saga * 7919 + 13);
  if (S.layout) {
    MH = S.layout.length;
    MW = S.layout[0].length;
    MAP = S.layout.map((row) => [...row].map((ch) => +ch));
    return {
      spawn: { x: S.spawn[0], y: S.spawn[1] },
      bossPt: { x: S.bossPt[0], y: S.bossPt[1] },
      R,
    };
  }
  MW = S.mw;
  MH = S.mh;
  MAP = Array.from({ length: MH }, (_, y) =>
    Array.from({ length: MW }, (_, x) =>
      x === 0 || y === 0 || x === MW - 1 || y === MH - 1
        ? T_WALL
        : R() < 0.12
          ? T_ALT
          : T_GROUND,
    ),
  );
  const spawn = { x: 3, y: (MH / 2) | 0 },
    bossPt = { x: MW - 5, y: (MH / 2) | 0 };
  const n = Math.round(MW * MH * 0.07);
  for (let i = 0; i < n; i++) {
    const x = 1 + ((R() * (MW - 2)) | 0),
      y = 1 + ((R() * (MH - 2)) | 0),
      t = R() < 0.3 ? T_WATER : T_SOLID,
      sz = R() < 0.3 ? 2 : 1;
    for (let dy = 0; dy < sz; dy++)
      for (let dx = 0; dx < sz; dx++) {
        const xx = x + dx,
          yy = y + dy;
        if (xx >= MW - 1 || yy >= MH - 1) continue;
        if (
          Math.hypot(xx - spawn.x, yy - spawn.y) < 5 ||
          Math.hypot(xx - bossPt.x, yy - bossPt.y) < 5
        )
          continue;
        MAP[yy][xx] = t;
      }
  }
  const mx = 8 + ((R() * (MW - 16)) | 0),
    my = 3 + ((R() * (MH - 6)) | 0);
  carve(spawn.x, spawn.y, mx, spawn.y);
  carve(mx, spawn.y, mx, my);
  carve(mx, my, bossPt.x, my);
  carve(bossPt.x, my, bossPt.x, bossPt.y);
  return { spawn, bossPt, R };
}
function reachable(sx, sy) {
  const seen = new Set([sy * MW + sx]),
    q = [[sx, sy]];
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= MW || ny >= MH || MAP[ny][nx] >= T_SOLID)
        continue;
      const k = ny * MW + nx;
      if (!seen.has(k)) {
        seen.add(k);
        q.push([nx, ny]);
      }
    }
  }
  return seen;
}
function tileAt(px, py) {
  const tx = Math.floor(px / TS),
    ty = Math.floor(py / TS);
  if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return T_WALL;
  return MAP[ty][tx];
}
function blocked(px, py, fly) {
  const t = tileAt(px, py);
  return t === T_SOLID || t === T_WALL || (t === T_WATER && !fly);
}
function boxFree(x, y, fly) {
  return (
    !blocked(x - 9, y - 10, fly) &&
    !blocked(x + 9, y - 10, fly) &&
    !blocked(x - 9, y - 1, fly) &&
    !blocked(x + 9, y - 1, fly)
  );
}
function moveEnt(e, dx, dy, fly) {
  let moved = false;
  if (dx && boxFree(e.x + dx, e.y, fly)) {
    e.x += dx;
    moved = true;
  }
  if (dy && boxFree(e.x, e.y + dy, fly)) {
    e.y += dy;
    moved = true;
  }
  return moved;
}
