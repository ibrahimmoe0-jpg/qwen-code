'use strict';
// ---------- save / continue ----------
const SAVE = { data: null };
try {
  SAVE.data = JSON.parse(localStorage.getItem('superfury.save') || 'null');
} catch (e) {}
function saveGame() {
  const d = {
    v: 4,
    saga: G.saga,
    kills: G.kills,
    uiMastered: !!P.uiMastered,
  };
  for (const k of [
    'lvl',
    'exp',
    'expNext',
    'pts',
    'str',
    'pow',
    'end',
    'spd',
    'maxHp',
    'maxKi',
    'maxForm',
    'zeni',
    'bag',
    'equip',
    'train',
    'trained',
    'alloc',
    'trainLeft',
    'got',
  ])
    d[k] = P[k];
  // stats are saved without gear; loading puts the gear bonuses back on
  d.maxHp -= P.gearHp;
  d.maxKi -= P.gearKi;
  const json = JSON.stringify(d);
  SAVE.data = JSON.parse(json);
  try {
    localStorage.setItem('superfury.save', json);
  } catch (e) {}
}
function continueGame() {
  const d = SAVE.data;
  P = newPlayer();
  for (const k in d) if (k in P) P[k] = d[k];
  cleanLoadout();
  P.hp = P.maxHp;
  P.ki = P.maxKi;
  G.kills = d.kills || 0;
  applyMastery();
  startSaga(Math.min(savedSaga(d), SAGAS.length - 1));
}
function savedSaga(d) {
  if (d.v >= 3) return d.saga || 0;
  if (d.v === 2) return (d.saga || 0) + 1;
  return ([0, 2, 3, 5, 8][d.saga || 0] || 0) + 1;
}
