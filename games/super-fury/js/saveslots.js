'use strict';
// ---------- save slot picker on the title screen ----------
const PICK = { open: false, tab: 1, row: 0, ask: false, yes: false, askT: 0 },
  PICK_TABS = ['NEW GAME', 'CONTINUE', 'DELETE'],
  PICK_TAB_X = [124, 250, 376],
  PICK_HINT = ['ENTER: start here', 'ENTER: load', 'ENTER: delete'],
  ASK_WAIT = 0.4;
// opens the picker on a tab, or changes tab: the cursor always goes to the slot that tab most likely means
function openPicker(tab) {
  const row = Math.max(0, tab === 0 ? SAVE.slots.indexOf(null) : latestSave());
  Object.assign(PICK, { open: true, tab, row, ask: false });
}
function handlePicker() {
  const up = pressed.KeyW || pressed.ArrowUp,
    down = pressed.KeyS || pressed.ArrowDown,
    side =
      (pressed.KeyD || pressed.ArrowRight ? 1 : 0) -
      (pressed.KeyA || pressed.ArrowLeft ? 1 : 0),
    ok = pressed.Enter || pressed.KeyJ,
    back = pressed.KeyK || pressed.Backspace || pressed.Escape;
  if (PICK.ask) {
    if (back) PICK.ask = false;
    // a press that was already on its way when the question opened must not answer it
    else if (G.t - PICK.askT < ASK_WAIT) return;
    // a frame that moves the cursor never answers as well
    else if (up || down || side) PICK.yes = !PICK.yes;
    else if (ok && PICK.yes) pickerDo();
    else if (ok) PICK.ask = false;
  } else if (back) PICK.open = false;
  else if (side) openPicker((PICK.tab + side + 3) % 3);
  else {
    PICK.row =
      (PICK.row + (down ? 1 : 0) - (up ? 1 : 0) + SAVE_SLOTS) % SAVE_SLOTS;
    const used = !!SAVE.slots[PICK.row];
    if (ok && used && PICK.tab !== 1)
      Object.assign(PICK, { ask: true, yes: false, askT: G.t });
    else if (ok && (used || PICK.tab === 0)) pickerDo();
  }
}
function pickerDo() {
  const i = PICK.row;
  PICK.ask = false;
  if (PICK.tab === 2) return deleteSave(i);
  PICK.open = false;
  if (PICK.tab === 0) newGame(i);
  else loadSave(i);
}
function pickerTap(x, y) {
  if (PICK.ask) {
    if (G.t - PICK.askT < ASK_WAIT) return;
    PICK.yes = Math.abs(x - 430) <= 50 && Math.abs(y - 384) <= 12;
    pressed.Enter = true;
  } else if (x < 100 || x > 620 || y < 70 || y > 410) pressed.KeyK = true;
  else if (y < 110) openPicker(x < 236 ? 0 : x < 362 ? 1 : 2);
  else {
    const i = Math.floor((y - 116) / 48);
    if (i === PICK.row) pressed.Enter = true;
    else if (i >= 0 && i < SAVE_SLOTS) PICK.row = i;
  }
}
function drawPicker() {
  panel(100, 70, 520, 340);
  PICK_TABS.forEach((t, i) =>
    text(t, PICK_TAB_X[i], 96, 14, i === PICK.tab ? '#ffe050' : '#8a84a8'),
  );
  px(112, 104, 496, 2, '#4a4468');
  for (let i = 0; i < SAVE_SLOTS; i++) {
    const y = 116 + i * 48,
      d = SAVE.slots[i];
    if (i === PICK.row) {
      px(108, y, 504, 44, 'rgba(128,96,255,0.25)');
      text('>', 114, y + 20, 14, '#ffe050');
    }
    text(`SLOT ${i + 1}`, 130, y + 20, 14, d ? '#fff' : '#6a6488');
    if (!d) {
      text('empty', 206, y + 20, 13, '#6a6488');
      continue;
    }
    const s = saveInfo(d);
    text(
      `Chapter ${s.saga + 1}  ${SAGAS[s.saga].name}`,
      206,
      y + 20,
      13,
      '#ffe050',
    );
    text(
      `Lv ${s.lvl} · Time ${fmtTime(s.playT)}`,
      206,
      y + 36,
      11,
      '#aaa',
      'left',
      false,
    );
    if (s.at)
      text(`Played ${fmtDate(s.at)}`, 604, y + 36, 11, '#aaa', 'right', false);
  }
  text(
    `${PICK_HINT[PICK.tab]}    A/D: tab    K: back`,
    W / 2,
    392,
    11,
    '#aaa',
    'center',
    false,
  );
  if (!PICK.ask) return;
  const s = saveInfo(SAVE.slots[PICK.row]);
  // the box sits low so that YES is below the slot rows: tapping a row twice can never reach it
  px(108, 260, 504, 144, '#0b0a12');
  panel(108, 260, 504, 144);
  text(
    `${PICK.tab === 2 ? 'Delete' : 'Overwrite'} slot ${PICK.row + 1}?`,
    W / 2,
    294,
    16,
    '#ff6060',
    'center',
  );
  text(
    `Chapter ${s.saga + 1}, Lv ${s.lvl}, ${fmtTime(s.playT)} played will be lost`,
    W / 2,
    318,
    11,
    '#ddd',
    'center',
    false,
  );
  text('NO', 290, 386, 15, PICK.yes ? '#8a84a8' : '#ffe050', 'center');
  text('YES', 430, 386, 15, PICK.yes ? '#ffe050' : '#8a84a8', 'center');
  text('>', PICK.yes ? 404 : 268, 386, 15, '#ffe050', 'center');
}
