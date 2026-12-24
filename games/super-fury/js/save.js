'use strict';
// ---------- save slots / continue ----------
const SAVE_V = 5,
  SAVE_SLOTS = 5,
  // slot 1 keeps the key of the old single save, so that save is slot 1 as it stands
  saveKey = (i) => 'superfury.save' + (i ? i + 1 : ''),
  SAVE = { slot: 0, data: null, slots: [] },
  // the plain numbers of a save; cleanSave() puts a damaged one back to its default
  NUM_KEYS = [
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
  ],
  SAVE_KEYS = [
    ...NUM_KEYS,
    'zeni',
    'bag',
    'equip',
    'train',
    'trained',
    'alloc',
    'trainLeft',
    'got',
    'playT',
  ];
for (let i = 0; i < SAVE_SLOTS; i++) SAVE.slots[i] = readSave(i);
function readSave(i) {
  try {
    const d = JSON.parse(localStorage.getItem(saveKey(i)) || 'null');
    return d && typeof d === 'object' && !Array.isArray(d) ? d : null;
  } catch (e) {
    return null;
  }
}
function saveGame() {
  const d = {
    v: SAVE_V,
    saga: G.saga,
    kills: G.kills,
    uiMastered: !!P.uiMastered,
    at: Date.now(),
  };
  for (const k of SAVE_KEYS) d[k] = P[k];
  // stats are saved without gear; loading puts the gear bonuses back on
  d.maxHp -= P.gearHp;
  d.maxKi -= P.gearKi;
  const json = JSON.stringify(d);
  SAVE.data = SAVE.slots[SAVE.slot] = JSON.parse(json);
  try {
    localStorage.setItem(saveKey(SAVE.slot), json);
  } catch (e) {}
}
function continueGame() {
  const d = SAVE.data;
  P = newPlayer();
  for (const k of SAVE_KEYS) if (k in d) P[k] = d[k];
  P.uiMastered = !!d.uiMastered;
  cleanSave();
  P.hp = P.maxHp;
  P.ki = P.maxKi;
  G.kills = cleanTime(d.kills);
  applyMastery();
  startSaga(savedSaga(d));
}
// the one place loaded data is repaired; each unit appends its own repair here
function cleanSave() {
  const base = newPlayer();
  for (const k of NUM_KEYS)
    if (!(Number.isFinite(P[k]) && P[k] >= 0)) P[k] = base[k];
  // values that would make the level-up loop run forever, or pick a form that does not exist
  if (P.expNext < 1) P.expNext = base.expNext;
  if (P.exp >= P.expNext) P.exp = 0;
  P.maxForm = Math.min(P.maxForm, FORM.length - 1);
  cleanLoadout();
  P.playT = cleanTime(P.playT);
}
function cleanTime(v) {
  return Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;
}
// a stored whole number, read without coercing whatever else a damaged save holds there
function cleanInt(v) {
  return Number.isFinite(v) ? Math.floor(v) : 0;
}
function savedSaga(d) {
  const s = cleanInt(d.saga),
    v = cleanInt(d.v);
  return clamp(
    v >= 3 ? s : v === 2 ? s + 1 : ([0, 2, 3, 5, 8][s] || 0) + 1,
    0,
    SAGAS.length - 1,
  );
}
// what the title and the slot picker show for a save: never trusts the stored values
function saveInfo(d) {
  return {
    saga: savedSaga(d),
    lvl: clamp(cleanInt(d.lvl), 1, 999),
    playT: cleanTime(d.playT),
    at: Number.isFinite(d.at) && d.at > 0 && d.at <= 8.64e15 ? d.at : 0,
  };
}
function latestSave() {
  let best = -1,
    at = -1;
  SAVE.slots.forEach((d, i) => {
    const t = d ? saveInfo(d).at : -1;
    if (t > at) {
      best = i;
      at = t;
    }
  });
  return best;
}
function newGame(i) {
  SAVE.slot = i;
  G.newGear = null;
  G.msgT = G.unlockT = 0;
  startGame();
}
function loadSave(i) {
  SAVE.slot = i;
  SAVE.data = SAVE.slots[i];
  G.newGear = null;
  G.msgT = G.unlockT = 0;
  continueGame();
}
function deleteSave(i) {
  SAVE.slots[i] = null;
  try {
    localStorage.removeItem(saveKey(i));
  } catch (e) {}
}
function fmtTime(s) {
  const t = Math.min(s, 3599999),
    p = (n) => String(Math.floor(n) % 60).padStart(2, '0');
  return `${Math.floor(t / 3600)}:${p(t / 60)}:${p(t)}`;
}
function fmtDate(ms) {
  const d = new Date(ms),
    p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
