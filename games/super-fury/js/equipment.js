'use strict';
// ---------- equipment, weighted training and the shop ----------
// Stacking: flat bonuses add up; percentages add up (they never compound) and each total is then clamped
// to CAPS; a set applies only the highest tier it has reached.
const SLOTS = [
  ['head', 'HEAD', 'head'],
  ['body', 'BODY', 'body'],
  ['legs', 'LEGS', 'legs'],
  ['hands', 'HANDS', 'hands'],
  ['feet', 'FEET', 'feet'],
  ['acc1', 'CHARM', 'acc'],
  ['acc2', 'CHARM', 'acc'],
  ['gear', 'TRAINING', 'gear'],
];
const RARITY = [
  ['Common', '#c8c8d0'],
  ['Uncommon', '#60e060'],
  ['Rare', '#50a0ff'],
  ['Epic', '#c070ff'],
  ['Legendary', '#ffb030'],
  ['Mythical', '#ff5080'],
];
// [label, shown as a percentage, lower is better]
const MODS = {
  str: ['STR'],
  pow: ['POW'],
  end: ['END'],
  spd: ['SPD'],
  hp: ['MAX HP'],
  ki: ['MAX KI'],
  regen: ['HP/s'],
  agi: ['AGILITY', 1],
  move: ['MOVE', 1],
  haste: ['ATTACK SPEED', 1],
  exp: ['EXP', 1],
  zeni: ['ZENI', 1],
  melee: ['MELEE', 1],
  blast: ['KI DAMAGE', 1],
  charge: ['KI CHARGE', 1],
  crit: ['CRIT', 1],
  cost: ['KI COST', 1, 1],
  dash: ['DASH WAIT', 1, 1],
  tstr: ['STR TRAINING', 1],
  tend: ['DEF TRAINING', 1],
  tspd: ['AGI TRAINING', 1],
  tpow: ['KI TRAINING', 1],
  revive: ['REVIVE'],
};
const CAPS = {
  agi: [-0.3, 0.3],
  move: [-0.5, 0.3],
  haste: [-0.3, 0.3],
  exp: [0, 1],
  zeni: [0, 1],
  crit: [0, 0.5],
  cost: [-0.5, 1],
  dash: [-0.5, 0],
  tstr: [0, 1],
  tend: [0, 1],
  tspd: [0, 1],
  tpow: [0, 1],
};
const SETS = {
  gravity: {
    name: 'Gravity Training',
    2: { exp: 0.1 },
    3: { exp: 0.2, tstr: 0.15, tend: 0.15, tspd: 0.15, tpow: 0.15 },
  },
  tempest: {
    name: 'Tempest',
    2: { melee: 0.08 },
    3: { melee: 0.15, crit: 0.05 },
  },
};
// shop: first chapter that stocks the item; items without it are story rewards only
const ITEMS = {
  band: {
    name: 'Cloth Headband',
    slot: 'head',
    rarity: 0,
    price: 60,
    lvl: 1,
    shop: 0,
    mods: { crit: 0.03 },
    desc: 'Keeps the sweat out of your eyes. A little.',
  },
  circlet: {
    name: 'Focus Circlet',
    slot: 'head',
    rarity: 2,
    price: 800,
    lvl: 9,
    shop: 4,
    mods: { ki: 20, charge: 0.2 },
    desc: 'A cool metal band that steadies the mind while gathering ki.',
  },
  crown: {
    name: 'Crown of the Unbroken',
    slot: 'head',
    rarity: 5,
    price: 6000,
    lvl: 1,
    mods: { str: 3, pow: 3, end: 3, spd: 3 },
    desc: 'For whoever is still standing at the very end.',
  },
  gi: {
    name: 'Training Gi',
    slot: 'body',
    rarity: 0,
    price: 100,
    lvl: 1,
    shop: 0,
    mods: { end: 1, hp: 10 },
    desc: 'Plain, sturdy and easy to move in.',
  },
  wvest: {
    name: 'Weighted Vest',
    slot: 'body',
    rarity: 1,
    price: 300,
    lvl: 3,
    shop: 1,
    set: 'gravity',
    mods: { move: -0.1, agi: -0.05, exp: 0.2, tstr: 0.15, tend: 0.1 },
    desc: 'Sewn-in weights. Everything is harder, so everything teaches more.',
  },
  cuirass: {
    name: 'Battle Cuirass',
    slot: 'body',
    rarity: 1,
    price: 450,
    lvl: 5,
    shop: 2,
    mods: { end: 3, move: -0.03 },
    desc: 'Shaped plates over the chest. Solid, a touch stiff.',
  },
  hvest: {
    name: 'Heavy Weighted Vest',
    slot: 'body',
    rarity: 2,
    price: 900,
    lvl: 8,
    shop: 3,
    set: 'gravity',
    mods: { move: -0.2, agi: -0.1, exp: 0.35, tstr: 0.25, tend: 0.2 },
    desc: 'Twice the load of the first vest. Your legs will notice.',
  },
  robe: {
    name: 'Stargazer Robe',
    slot: 'body',
    rarity: 2,
    price: 1000,
    lvl: 9,
    shop: 4,
    mods: { ki: 30, cost: -0.1, end: 1 },
    desc: 'Woven to let ki flow with less waste.',
  },
  plate: {
    name: 'Tempest Plate',
    slot: 'body',
    rarity: 3,
    price: 2600,
    lvl: 13,
    shop: 6,
    set: 'tempest',
    mods: { end: 5, hp: 40, str: 2 },
    desc: 'Storm-forged armour for fighters who never back off.',
  },
  xvest: {
    name: 'Extreme Gravity Vest',
    slot: 'body',
    rarity: 3,
    price: 2400,
    lvl: 14,
    shop: 6,
    set: 'gravity',
    mods: { move: -0.3, agi: -0.15, exp: 0.5, tstr: 0.35, tend: 0.3 },
    desc: 'Like fighting at the bottom of the sea. The gains are enormous.',
  },
  pants: {
    name: 'Sparring Trousers',
    slot: 'legs',
    rarity: 0,
    price: 80,
    lvl: 1,
    shop: 0,
    mods: { spd: 1 },
    desc: 'Loose at the knee for quick footwork.',
  },
  leggings: {
    name: 'Reinforced Leggings',
    slot: 'legs',
    rarity: 1,
    price: 380,
    lvl: 5,
    shop: 2,
    mods: { end: 2, hp: 15 },
    desc: 'Padded where the kicks land.',
  },
  striders: {
    name: 'Windrunner Leggings',
    slot: 'legs',
    rarity: 2,
    price: 950,
    lvl: 10,
    shop: 5,
    mods: { spd: 3, move: 0.05 },
    desc: 'A feather-light weave that almost runs by itself.',
  },
  wraps: {
    name: 'Hand Wraps',
    slot: 'hands',
    rarity: 0,
    price: 90,
    lvl: 1,
    shop: 0,
    mods: { str: 1 },
    desc: 'Tight cloth wraps for a firmer fist.',
  },
  wbands: {
    name: 'Weighted Wristbands',
    slot: 'hands',
    rarity: 1,
    price: 250,
    lvl: 3,
    shop: 1,
    set: 'gravity',
    mods: { haste: -0.08, exp: 0.1, tstr: 0.15 },
    desc: 'Lead-lined bands. Punches come out slower and count for more.',
  },
  conduit: {
    name: 'Conduit Gloves',
    slot: 'hands',
    rarity: 2,
    price: 900,
    lvl: 9,
    shop: 4,
    mods: { pow: 3 },
    desc: 'Threaded palms that focus every blast.',
  },
  gauntlets: {
    name: 'Tempest Gauntlets',
    slot: 'hands',
    rarity: 3,
    price: 2200,
    lvl: 13,
    shop: 6,
    set: 'tempest',
    mods: { str: 4, haste: 0.05 },
    desc: 'Each punch lands like a thunderclap.',
  },
  shoes: {
    name: 'Light Shoes',
    slot: 'feet',
    rarity: 0,
    price: 90,
    lvl: 1,
    shop: 0,
    mods: { move: 0.04 },
    desc: 'Thin soles, quick steps.',
  },
  wboots: {
    name: 'Weighted Boots',
    slot: 'feet',
    rarity: 1,
    price: 250,
    lvl: 3,
    shop: 1,
    set: 'gravity',
    mods: { move: -0.08, exp: 0.1, tspd: 0.2 },
    desc: 'Iron in the soles. Every dash is leg day.',
  },
  greaves: {
    name: 'Tempest Greaves',
    slot: 'feet',
    rarity: 3,
    price: 2000,
    lvl: 13,
    shop: 6,
    set: 'tempest',
    mods: { end: 2, spd: 2, hp: 20 },
    desc: 'Heavy-looking boots that somehow never slow you down.',
  },
  sigil: {
    name: 'Lucky Sigil',
    slot: 'acc',
    rarity: 1,
    price: 420,
    lvl: 4,
    shop: 1,
    mods: { crit: 0.06 },
    desc: 'A stamped coin on a cord. Hits find weak spots more often.',
  },
  pendant: {
    name: "Prospector's Pendant",
    slot: 'acc',
    rarity: 1,
    price: 500,
    lvl: 4,
    shop: 1,
    mods: { zeni: 0.3 },
    desc: 'Beaten enemies seem to carry more zeni.',
  },
  belt: {
    name: "Brawler's Belt",
    slot: 'acc',
    rarity: 2,
    price: 900,
    lvl: 7,
    shop: 3,
    mods: { melee: 0.12 },
    desc: 'A wide leather belt that puts the hips behind every strike.',
  },
  amp: {
    name: 'Ki Amplifier',
    slot: 'acc',
    rarity: 2,
    price: 1100,
    lvl: 8,
    shop: 3,
    mods: { blast: 0.2, cost: 0.25 },
    desc: 'Stronger blasts and beams, paid for with extra ki.',
  },
  bracelet: {
    name: 'Quickstep Bracelet',
    slot: 'acc',
    rarity: 2,
    price: 1000,
    lvl: 1,
    mods: { dash: -0.3 },
    desc: 'A light band that has you ready to dash again sooner.',
  },
  mantle: {
    name: "Warden's Mantle",
    slot: 'acc',
    rarity: 3,
    price: 2000,
    lvl: 1,
    mods: { end: 3, regen: 1.5 },
    desc: 'A heavy cloak that slowly mends its wearer.',
  },
  ring: {
    name: "Sage's Ring",
    slot: 'acc',
    rarity: 3,
    price: 1800,
    lvl: 1,
    mods: { charge: 0.3, blast: 0.08 },
    desc: 'Ki gathers faster and strikes a little harder.',
  },
  charm: {
    name: 'Ember Charm',
    slot: 'acc',
    rarity: 4,
    price: 4000,
    lvl: 1,
    mods: { revive: 1 },
    desc: 'Once per chapter attempt it gets you back up at half health.',
  },
  ankle: {
    name: 'Ankle Weights',
    slot: 'gear',
    rarity: 0,
    price: 80,
    lvl: 1,
    shop: 1,
    mods: { move: -0.05, exp: 0.05, tspd: 0.1 },
    desc: 'Light weights for the first steps of weighted training.',
  },
  beads: {
    name: 'Focus Beads',
    slot: 'gear',
    rarity: 1,
    price: 400,
    lvl: 5,
    shop: 2,
    mods: { charge: -0.15, exp: 0.05, tpow: 0.25 },
    desc: 'Heavy beads that make gathering ki harder work.',
  },
  sgear: {
    name: 'Supreme Training Gear',
    slot: 'gear',
    rarity: 4,
    price: 5000,
    lvl: 16,
    shop: 8,
    mods: {
      move: -0.2,
      haste: -0.1,
      exp: 0.4,
      tstr: 0.3,
      tend: 0.3,
      tspd: 0.3,
      tpow: 0.3,
    },
    desc: 'A full harness of weights for those who train as hard as they fight.',
  },
};
// chapter index -> item handed over when that chapter is cleared
const REWARDS = {
  0: 'ankle',
  2: 'mantle',
  4: 'bracelet',
  6: 'charm',
  8: 'ring',
  10: 'crown',
};
const TRACKS = ['str', 'end', 'spd', 'pow'],
  TRAIN_NAME = { str: 'STR', end: 'DEF', spd: 'AGI', pow: 'KI' },
  TRAIN_CAP = 40, // training points each track can earn per chapter, before gear multipliers
  BAG_MAX = 24,
  RESPEC_COST = 200,
  MENU = { tab: 0, row: 0, pick: -1, note: '' };
function tracks(src, def) {
  const o = {};
  for (const k of TRACKS)
    o[k] = src && Number.isFinite(src[k]) && src[k] >= 0 ? src[k] : def;
  return o;
}
function gearTotals(eq) {
  const t = { sets: [] },
    count = {},
    add = (m) => {
      for (const k in m) t[k] += m[k];
    };
  for (const k in MODS) t[k] = 0;
  for (const [slot] of SLOTS) {
    const it = ITEMS[eq[slot]];
    if (!it) continue;
    add(it.mods);
    if (it.set) count[it.set] = (count[it.set] || 0) + 1;
  }
  for (const s in count) {
    const tier = Math.min(count[s], 3);
    if (tier > 1) add(SETS[s][tier]);
    t.sets.push([SETS[s].name, count[s], tier > 1]);
  }
  for (const k in CAPS) t[k] = clamp(t[k], CAPS[k][0], CAPS[k][1]);
  return t;
}
let GEAR = gearTotals({});
const stat = (k) => (P[k] + GEAR[k]) * (k === 'spd' ? 1 + GEAR.agi : 1),
  kiCost = (n) => Math.round(n * (1 + GEAR.cost)),
  trainNeed = (k) => 40 + 25 * P.trained[k],
  sellPrice = (id) => Math.floor(ITEMS[id].price / 2),
  bagCount = () => Object.values(P.bag).reduce((a, n) => a + n, 0);
function refreshGear() {
  GEAR = gearTotals(P.equip);
  P.maxHp += GEAR.hp - P.gearHp;
  P.maxKi += GEAR.ki - P.gearKi;
  P.gearHp = GEAR.hp;
  P.gearKi = GEAR.ki;
  P.hp = Math.min(P.hp, P.maxHp);
  P.ki = Math.min(P.ki, P.maxKi);
}
// a damaged or older save keeps only what this version knows
function cleanLoadout() {
  const eq = {},
    bag = {};
  for (const [slot, , type] of SLOTS) {
    const id = P.equip && P.equip[slot];
    if (ITEMS[id] && ITEMS[id].slot === type) eq[slot] = id;
  }
  for (const id in P.bag || {})
    if (Object.hasOwn(ITEMS, id) && P.bag[id] >= 1)
      bag[id] = Math.floor(P.bag[id]);
  P.equip = eq;
  P.bag = bag;
  P.zeni = Number.isFinite(P.zeni) && P.zeni >= 0 ? Math.floor(P.zeni) : 0;
  P.train = tracks(P.train, 0);
  P.trained = tracks(P.trained, 0);
  // progress past the next rank would keep the rank-up loop in train() busy forever
  for (const k of TRACKS) if (P.train[k] >= trainNeed(k)) P.train[k] = 0;
  P.alloc = tracks(P.alloc, 0);
  P.trainLeft = tracks(P.trainLeft, TRAIN_CAP);
  P.got = Array.isArray(P.got) ? P.got.filter(Number.isInteger) : [];
  P.gearHp = P.gearKi = 0;
  refreshGear();
}
function bagAdd(id, n) {
  P.bag[id] = (P.bag[id] || 0) + n;
  if (P.bag[id] <= 0) delete P.bag[id];
}
function raiseStat(k) {
  P[k]++;
  if (k === 'pow') {
    P.maxKi += 3;
    P.ki += 3;
  }
  if (k === 'end') {
    P.maxHp += 4;
    P.hp += 4;
  }
}
// permanent stat training: only real fights count, each chapter gives a fixed budget per track,
// and every rank costs more than the one before
function train(k, n) {
  n = Math.min(n, P.trainLeft[k]);
  if (n <= 0) return;
  P.trainLeft[k] -= n;
  P.train[k] += n * (1 + GEAR['t' + k]);
  while (P.train[k] >= trainNeed(k)) {
    P.train[k] -= trainNeed(k);
    P.trained[k]++;
    raiseStat(k);
    addText(P.x, P.y - 96, `${TRAIN_NAME[k]} +1 TRAINING`, '#80ffb0');
    sfx('levelup');
  }
}
function refuse(msg) {
  MENU.note = msg;
  beep(140, 0.1, 'square', 0.03);
  return false;
}
function equipItem(slot, id) {
  const cur = P.equip[slot],
    it = ITEMS[id];
  if (id) {
    if (!P.bag[id] || it.slot !== SLOTS.find((s) => s[0] === slot)[2])
      return false;
    if (P.lvl < it.lvl) return refuse(`${it.name} needs level ${it.lvl}`);
    bagAdd(id, -1);
    P.equip[slot] = id;
  } else {
    if (!cur) return false;
    if (bagCount() >= BAG_MAX) return refuse('The bag is full');
    delete P.equip[slot];
  }
  if (cur) bagAdd(cur, 1);
  refreshGear();
  beep(520, 0.08, 'triangle', 0.04);
  return true;
}
function buyItem(id) {
  const it = ITEMS[id];
  if (P.zeni < it.price) return refuse('Not enough zeni');
  if (bagCount() >= BAG_MAX) return refuse('The bag is full');
  P.zeni -= it.price;
  bagAdd(id, 1);
  MENU.note = `Bought ${it.name}`;
  beep(660, 0.08, 'triangle', 0.04);
  return true;
}
function sellItem(id) {
  if (!P.bag[id]) return false;
  bagAdd(id, -1);
  P.zeni += sellPrice(id);
  beep(440, 0.08, 'triangle', 0.04);
  return true;
}
function respec() {
  const n = TRACKS.reduce((a, k) => a + P.alloc[k], 0);
  if (!n) return refuse('No spent stat points to reset');
  if (P.zeni < RESPEC_COST) return refuse('Not enough zeni');
  P.zeni -= RESPEC_COST;
  for (const k of TRACKS) P[k] -= P.alloc[k];
  P.maxHp -= 4 * P.alloc.end;
  P.maxKi -= 3 * P.alloc.pow;
  P.hp = Math.min(P.hp, P.maxHp);
  P.ki = Math.min(P.ki, P.maxKi);
  P.pts += n;
  P.alloc = tracks(null, 0);
  MENU.note = `${n} stat points returned`;
  beep(660, 0.08, 'triangle', 0.04);
  return true;
}
// story rewards always fit, even in a full bag
function grantReward(saga) {
  const id = REWARDS[saga];
  if (!id || P.got.includes(saga)) return;
  P.got.push(saga);
  bagAdd(id, 1);
  G.newGear = ITEMS[id].name;
}
function emberRevive() {
  if (!GEAR.revive || G.revived) return false;
  G.revived = true;
  P.hp = Math.round(P.maxHp / 2);
  P.inv = 1.5;
  puff(P.x, P.y - 30, '#ffb030');
  showMsg('Ember Charm: back on your feet!', 3);
  sfx('levelup');
  return true;
}
