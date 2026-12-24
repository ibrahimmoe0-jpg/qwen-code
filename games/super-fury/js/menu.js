'use strict';
// ---------- menu ----------
const TABS = ['STATUS', 'EQUIPMENT', 'BUY', 'SELL'],
  TAB_X = [56, 130, 230, 280],
  STATS = [
    ['str', 'STRENGTH', 'melee damage'],
    ['pow', 'POWER', 'ki damage, max ki'],
    ['end', 'ENDURANCE', 'damage taken, max HP'],
    ['spd', 'SPEED', 'movement, attack rate'],
  ],
  HINTS = [
    '1-4 or ENTER: spend a point    A/D: next tab    TAB: close',
    'ENTER: change    K: take off    A/D: next tab    TAB: close',
    'ENTER: buy    A/D: next tab    TAB: close',
    'ENTER: sell one    A/D: next tab    TAB: close',
  ],
  GOOD = '#60e060',
  BAD = '#ff6060',
  rowY = (i) => 100 + i * 26,
  scrollTop = (sel, n) => clamp(sel - 4, 0, Math.max(0, n - 8));
// 8x8 glyph per slot type, tinted with the item's rarity colour
const ICONS = {
  head: [
    '..####..',
    '.######.',
    '########',
    '########',
    '##....##',
    '#......#',
    '........',
    '........',
  ],
  body: [
    '##....##',
    '###..###',
    '########',
    '.######.',
    '.######.',
    '.######.',
    '.######.',
    '.######.',
  ],
  legs: [
    '.######.',
    '.######.',
    '.######.',
    '.##..##.',
    '.##..##.',
    '.##..##.',
    '.##..##.',
    '.##..##.',
  ],
  hands: [
    '..#.#.#.',
    '..#.#.#.',
    '#.#####.',
    '#######.',
    '#######.',
    '.######.',
    '..####..',
    '..####..',
  ],
  feet: [
    '..###...',
    '..###...',
    '..###...',
    '..###...',
    '..####..',
    '..######',
    '..######',
    '........',
  ],
  acc: [
    '..####..',
    '.#....#.',
    '#......#',
    '#......#',
    '#......#',
    '#......#',
    '.#....#.',
    '..####..',
  ],
  gear: [
    '........',
    '##....##',
    '##....##',
    '########',
    '########',
    '##....##',
    '##....##',
    '........',
  ],
};
function itemIcon(x, y, type, color) {
  px(x, y, 20, 20, '#000');
  px(x + 1, y + 1, 18, 18, '#221c3a');
  ICONS[type].forEach((row, j) => {
    for (let i = 0; i < 8; i++)
      if (row[i] === '#') px(x + 2 + i * 2, y + 2 + j * 2, 2, 2, color);
  });
}
// bag items that go in a slot, led by null (take it off) when the slot is filled
function fits(slot) {
  const type = SLOTS.find((s) => s[0] === slot)[2];
  return [
    ...(P.equip[slot] ? [null] : []),
    ...Object.keys(P.bag).filter((id) => ITEMS[id].slot === type),
  ];
}
// the slot a bag or shop item would go into: the first free one of its type, else the first
function targetSlot(it) {
  const s = SLOTS.filter((s) => s[2] === it.slot).map((s) => s[0]);
  return s.find((k) => !P.equip[k]) || s[0];
}
function menuRows() {
  if (MENU.tab === 0) return STATS.map((s) => s[0]);
  if (MENU.tab === 1)
    return MENU.pick < 0 ? SLOTS.map((s) => s[0]) : fits(SLOTS[MENU.row][0]);
  if (MENU.tab === 2)
    return [
      ...Object.keys(ITEMS).filter((id) => ITEMS[id].shop <= G.saga),
      'respec',
    ];
  return Object.keys(P.bag);
}
function spendPoint(k) {
  if (P.pts <= 0) return;
  P.pts--;
  P.alloc[k]++;
  raiseStat(k);
  beep(520, 0.08, 'triangle', 0.04);
}
function handleMenu() {
  const up = pressed.KeyW || pressed.ArrowUp,
    down = pressed.KeyS || pressed.ArrowDown,
    side =
      (pressed.KeyD || pressed.ArrowRight ? 1 : 0) -
      (pressed.KeyA || pressed.ArrowLeft ? 1 : 0),
    ok = pressed.Enter || pressed.KeyJ,
    back = pressed.KeyK || pressed.Backspace,
    picking = MENU.pick >= 0,
    cur = picking ? 'pick' : 'row';
  if (up || down || side || ok || back) MENU.note = '';
  if (side && !picking) {
    MENU.tab = (MENU.tab + side + TABS.length) % TABS.length;
    MENU.row = 0;
  }
  const rows = menuRows(),
    n = rows.length;
  MENU[cur] = n ? (MENU[cur] + (down ? 1 : 0) - (up ? 1 : 0) + n) % n : 0;
  const sel = rows[MENU[cur]];
  if (MENU.tab === 0) {
    // only ENTER and the digits spend points, so a stray punch press cannot
    for (let i = 0; i < 4; i++)
      if (pressed['Digit' + (i + 1)]) spendPoint(STATS[i][0]);
    if (pressed.Enter) spendPoint(sel);
  } else if (MENU.tab === 1) {
    const slot = SLOTS[MENU.row][0];
    if (picking) {
      if (back || (ok && equipItem(slot, sel))) MENU.pick = -1;
    } else if (ok) {
      if (fits(slot).length) MENU.pick = 0;
      else refuse('Nothing in the bag fits this slot');
    } else if (back) equipItem(slot, null);
  } else if (ok && sel) {
    if (MENU.tab === 3) sellItem(sel);
    else if (sel === 'respec') respec();
    else buyItem(sel);
  }
}
function menuTap(x, y) {
  const picking = MENU.pick >= 0,
    cur = picking ? 'pick' : 'row',
    r = Math.round((y - 96) / 26);
  if (x < 40 || x > 680 || y < 34 || y > 446) pressed.Tab = true;
  else if (y < 72) {
    if (!picking) {
      MENU.tab = Math.max(0, TAB_X.filter((t) => x >= t - 8).length - 1);
      MENU.row = 0;
    }
  } else if (MENU.tab === 0) {
    const i = Math.round((y - 124) / 34);
    if (i >= 0 && i < 4) pressed['Digit' + (i + 1)] = true;
  } else if (picking && x < 350) MENU.pick = -1;
  else if (r >= 0 && r < 8) {
    const rows = menuRows(),
      i = scrollTop(MENU[cur], rows.length) + r;
    if (i === MENU[cur]) pressed.Enter = true;
    else if (i < rows.length) MENU[cur] = i;
  }
}
function modParts(m) {
  const out = [];
  for (const k in MODS) {
    const v = m[k],
      [label, pct, lower] = MODS[k];
    if (!v || Math.abs(v) < 1e-9) continue;
    out.push([
      k === 'revive'
        ? label
        : `${label} ${v > 0 ? '+' : ''}${pct ? Math.round(v * 100) + '%' : Math.round(v * 10) / 10}`,
      v > 0 !== !!lower,
    ]);
  }
  return out;
}
function drawParts(parts, x, y) {
  const x0 = x;
  for (const [s, good] of parts) {
    const w = s.length * 6.6 + 14;
    if (x + w > 672) {
      x = x0;
      y += 14;
    }
    text(s, x, y, 11, good ? GOOD : BAD);
    x += w;
  }
}
// item card; with a slot it also shows what equipping `id` there would change
function drawDetail(it, slot, id) {
  px(52, 314, 616, 2, '#4a4468');
  if (!it) return;
  text(it.name, 56, 336, 14, RARITY[it.rarity][1]);
  text(
    `${RARITY[it.rarity][0]} · Lv ${it.lvl}${it.set ? ` · ${SETS[it.set].name} set` : ''}`,
    664,
    336,
    10,
    P.lvl < it.lvl ? BAD : '#aaa',
    'right',
  );
  text(it.desc, 56, 352, 11, '#c8c8d0', 'left', false);
  drawParts(modParts(it.mods), 56, 370);
  if (slot) {
    const then = gearTotals({ ...P.equip, [slot]: id }),
      d = {};
    for (const k in MODS) d[k] = then[k] - GEAR[k];
    const parts = modParts(d);
    text(parts.length ? 'Change:' : 'No change', 56, 404, 10, '#aaa');
    drawParts(parts, 112, 404);
  }
}
function drawList(rows, sel, x, label) {
  const top = scrollTop(sel, rows.length);
  rows.slice(top, top + 8).forEach((r, i) => {
    const y = rowY(i),
      [name, color, type, info, infoColor] = label(r);
    if (top + i === sel) text('>', x - 10, y, 14, '#ffe050');
    itemIcon(x + 2, y - 14, type, color);
    text(name, x + 28, y, 13, color);
    text(info, 664, y, 12, infoColor, 'right');
  });
  if (top + 8 < rows.length) text('more', 664, 304, 9, '#aaa', 'right');
}
function drawStatusTab() {
  text(`Points to spend: ${P.pts}`, 56, 92, 13, P.pts ? '#ffe050' : '#fff');
  STATS.forEach(([k, name, desc], i) => {
    const y = 124 + i * 34,
      g = Math.round((stat(k) - P[k]) * 10) / 10;
    if (i === MENU.row) text('>', 44, y, 14, '#ffe050');
    text(`[${i + 1}]`, 56, y, 14, '#8060ff');
    text(name, 92, y, 14);
    text(String(P[k]), 194, y, 15, '#ffe050');
    if (g) text(`${g > 0 ? '+' : ''}${g}`, 226, y, 12, g > 0 ? GOOD : BAD);
    text(desc, 92, y + 13, 10, '#aaa', 'left', false);
  });
  text(
    `MAX HP ${P.maxHp}${GEAR.hp ? ` (${GEAR.hp} from gear)` : ''}`,
    56,
    272,
    12,
  );
  text(
    `MAX KI ${P.maxKi}${GEAR.ki ? ` (${GEAR.ki} from gear)` : ''}`,
    56,
    290,
    12,
  );
  const fx = {};
  for (const k in MODS) if (MODS[k][1] || k === 'regen') fx[k] = GEAR[k];
  for (const k of TRACKS) fx['t' + k] = 0;
  text('GEAR EFFECTS', 56, 318, 10, '#aaa');
  const parts = modParts(fx);
  if (parts.length) drawParts(parts, 56, 334);
  else text('none', 56, 334, 11, '#6a6488');
  GEAR.sets.forEach(([name, n, on], i) =>
    text(`${name} set ${n}/3`, 56 + i * 220, 408, 11, on ? GOOD : '#aaa'),
  );
  text('TRAINING', 440, 92, 13, '#80ffb0');
  TRACKS.forEach((k, i) => {
    const y = 120 + i * 44,
      m = GEAR['t' + k];
    text(`${TRAIN_NAME[k]} +${P.trained[k]}`, 440, y, 12);
    text(`x${(1 + m).toFixed(2)}`, 664, y, 11, m ? GOOD : '#aaa', 'right');
    bar(440, y + 6, 224, 8, P.train[k], trainNeed(k), '#80ffb0');
    text(
      P.trainLeft[k] > 0
        ? `${P.trainLeft[k]} more this chapter`
        : 'done for this chapter',
      440,
      y + 27,
      9,
      '#aaa',
      'left',
      false,
    );
  });
}
function drawEquipTab() {
  const picking = MENU.pick >= 0,
    slot = SLOTS[MENU.row][0];
  SLOTS.forEach(([s, label, type], i) => {
    const it = ITEMS[P.equip[s]],
      y = rowY(i),
      color = it ? RARITY[it.rarity][1] : '#4a4468';
    if (i === MENU.row) text('>', 44, y, 14, picking ? '#8a84a8' : '#ffe050');
    itemIcon(56, y - 14, type, color);
    text(label, 84, y, 9, '#aaa');
    text(it ? it.name : '-', 138, y, 13, color);
  });
  text(`Bag ${bagCount()}/${BAG_MAX}`, 664, 86, 10, '#aaa', 'right');
  if (!picking) return drawDetail(ITEMS[P.equip[slot]]);
  const c = fits(slot),
    id = c[MENU.pick];
  drawList(c, MENU.pick, 372, (r) =>
    r
      ? [
          ITEMS[r].name,
          RARITY[ITEMS[r].rarity][1],
          ITEMS[r].slot,
          P.lvl < ITEMS[r].lvl ? `Lv ${ITEMS[r].lvl}` : '',
          BAD,
        ]
      : ['Take off', '#aaa', SLOTS[MENU.row][2], '', '#aaa'],
  );
  drawDetail(ITEMS[id || P.equip[slot]], slot, id);
}
function drawShopTab(selling) {
  const rows = menuRows(),
    sel = rows[MENU.row],
    it = ITEMS[sel];
  if (!rows.length) text('The bag is empty', 56, rowY(0), 13, '#aaa');
  drawList(rows, MENU.row, 56, (r) => {
    const o = ITEMS[r];
    if (!o)
      return [
        'Reset spent stat points',
        '#fff',
        'gear',
        `${RESPEC_COST} Z`,
        P.zeni < RESPEC_COST ? BAD : '#ffd040',
      ];
    return selling
      ? [
          `${o.name} x${P.bag[r]}`,
          RARITY[o.rarity][1],
          o.slot,
          `+${sellPrice(r)} Z`,
          '#ffd040',
        ]
      : [
          o.name,
          RARITY[o.rarity][1],
          o.slot,
          `${o.price} Z`,
          P.zeni < o.price ? BAD : '#ffd040',
        ];
  });
  if (it) drawDetail(it, selling ? null : targetSlot(it), sel);
  else {
    drawDetail();
    if (sel)
      text(
        'Hands back every stat point you spent so you can place them again.',
        56,
        352,
        11,
        '#c8c8d0',
        'left',
        false,
      );
  }
}
function drawMenu() {
  panel(40, 34, 640, 412);
  TABS.forEach((t, i) =>
    text(t, TAB_X[i], 60, 14, i === MENU.tab ? '#ffe050' : '#8a84a8'),
  );
  text(`${P.zeni} Z`, 664, 60, 14, '#ffd040', 'right');
  px(52, 68, 616, 2, '#4a4468');
  if (MENU.tab === 0) drawStatusTab();
  else if (MENU.tab === 1) drawEquipTab();
  else drawShopTab(MENU.tab === 3);
  text(
    MENU.note || (MENU.pick >= 0 ? 'ENTER: equip    K: back' : HINTS[MENU.tab]),
    W / 2,
    436,
    11,
    MENU.note ? '#ffe050' : '#aaa',
    'center',
    !!MENU.note,
  );
}
