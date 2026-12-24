// Checks for the save slots, the title slot picker, play time and old or damaged saves.
// Usage: node games/super-fury/tests/saves.test.cjs   (needs Playwright with Chromium)
const path = require('path');
const { chromium } = require('playwright');

const url =
  'file://' + (process.env.GAME || path.join(__dirname, '..', 'index.html'));
const results = [];
const errors = [];
const check = (name, ok, detail) => results.push({ name, ok: !!ok, detail });

// helpers that every page gets
const HELPERS = () => {
  window.press = (...codes) => {
    for (const c of codes) pressed[c] = true;
    update(0);
    for (const c of codes) pressed[c] = false;
  };
  window.tap = (x, y) => {
    tapAt(x, y);
    update(0);
    for (const k in pressed) pressed[k] = false;
  };
  window.raw = (i) => localStorage.getItem(saveKey(i));
  // moves the game clock past the 0.4 s question guard
  window.skip = () => (G.t += 0.5);
  window.toTitle = () => {
    G.dialog = null;
    G.paused = false;
    G.state = 'title';
    PICK.open = false;
  };
  // one draw(); returns a lookup for the strings it put on the canvas
  window.drawn = () => {
    const seen = [];
    ctx.fillText = function (t, x, y) {
      seen.push([String(t), x, y, ctx.textAlign]);
      return CanvasRenderingContext2D.prototype.fillText.apply(this, arguments);
    };
    try {
      draw();
    } finally {
      delete ctx.fillText;
    }
    return {
      at: (t, x, y, align = 'left') =>
        seen.some(
          (s) => s[0] === t && s[1] === x && s[2] === y && s[3] === align,
        ),
      any: (re) => seen.some((s) => re.test(s[0])),
    };
  };
};

async function open(browser, { seed, init } = {}) {
  const context = await browser.newContext({
    viewport: { width: 760, height: 620 },
    hasTouch: true,
  });
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const ready = async () => {
    await page.waitForTimeout(500);
    await page.evaluate(HELPERS);
  };
  await page.goto(url);
  if (seed) {
    await page.evaluate(seed);
    await page.reload();
  }
  await ready();
  const run = async (fn, arg) => {
    for (const r of await page.evaluate(fn, arg)) results.push(r);
  };
  return { context, page, run, ready };
}

(async () => {
  const browser = await chromium.launch();

  // ---------- A: empty storage, slots, picker by keys and by tapAt ----------
  let { context, page, run, ready } = await open(browser);
  await run(() => {
    const out = [];
    const check = (name, ok, detail) => out.push({ name, ok: !!ok, detail });
    check(
      '1 clean browser: five empty slots, no save line on the title',
      SAVE_SLOTS === 5 &&
        SAVE.slots.length === 5 &&
        SAVE.slots.every((d) => d === null) &&
        SAVE.data === null &&
        SAVE.slot === 0 &&
        latestSave() === -1 &&
        saveKey(0) === 'superfury.save' &&
        saveKey(4) === 'superfury.save5' &&
        !drawn().any(/LATEST SAVE/),
      JSON.stringify(SAVE),
    );
    press('KeyC');
    check('2 C does nothing with no saves', G.state === 'title' && !PICK.open);
    press('Enter');
    check(
      '3 ENTER with no saves starts in slot 1 at once',
      G.state === 'play' && SAVE.slot === 0 && !PICK.open,
      `${G.state} ${SAVE.slot}`,
    );
    const d = JSON.parse(raw(0));
    check(
      '4 chapter start autosaves the current version with every key',
      d.v === SAVE_V &&
        d.saga === 0 &&
        d.playT === 0 &&
        Math.abs(Date.now() - d.at) < 5000 &&
        SAVE_KEYS.every((k) => k in d) &&
        SAVE_KEYS.includes('playT') &&
        SAVE.data === SAVE.slots[0],
      raw(0),
    );
    G.dialog = null;
    startSaga(2);
    G.dialog = null;
    check(
      '5 a later chapter start autosaves into the active slot only',
      JSON.parse(raw(0)).saga === 2 &&
        [1, 2, 3, 4].every((i) => raw(i) === null),
    );
    P.zeni = 78;
    press('Escape');
    const paused = G.paused;
    press('KeyQ');
    check(
      '6 pause is unchanged: Q saves to the active slot and quits',
      paused &&
        G.state === 'title' &&
        !G.paused &&
        JSON.parse(raw(0)).zeni === 78,
    );
    const one = raw(0);
    G.newGear = 'x';
    newGame(2);
    G.dialog = null;
    check(
      '7 newGame(2) writes slot 3 only and clears the new-gear note',
      SAVE.slot === 2 &&
        JSON.parse(raw(2)).saga === 0 &&
        raw(0) === one &&
        raw(1) === null &&
        G.newGear === null,
    );
    P.zeni = 500;
    P.playT = 50.7;
    P.trainLeft.str = 0;
    P.got = [0];
    P.hp = 0;
    G.state = 'gameover';
    press('KeyR');
    G.dialog = null;
    check(
      '8 dying keeps the player and autosaves it',
      G.state === 'play' &&
        P.zeni === 500 &&
        P.playT === 50.7 &&
        JSON.parse(raw(2)).zeni === 500 &&
        raw(0) === one,
    );
    G.newGear = 'x';
    loadSave(2);
    G.dialog = null;
    check(
      '9 load keeps budgets, floors the time, clears the new-gear note',
      P.trainLeft.str === 0 &&
        P.got.length === 1 &&
        P.playT === 50 &&
        P.zeni === 500 &&
        G.newGear === null,
      JSON.stringify([P.trainLeft, P.got, P.playT]),
    );
    const s = saveInfo(SAVE.slots[2]);
    check(
      '10 saveInfo reports chapter, level, time and date',
      s.saga === 0 &&
        s.lvl === 1 &&
        s.playT === 50 &&
        s.at === SAVE.slots[2].at,
      JSON.stringify(s),
    );
    SAVE.slots[0].at = SAVE.slots[2].at + 1;
    const a = latestSave();
    SAVE.slots[0].at = 1;
    const b = latestSave();
    delete SAVE.slots[0].at;
    delete SAVE.slots[2].at;
    const c = latestSave();
    SAVE.slots[2].at = 5;
    check(
      '11 latestSave: largest date, else the first used slot',
      a === 0 && b === 2 && c === 0 && latestSave() === 2,
      `${a} ${b} ${c}`,
    );
    check(
      '12 time and date formats',
      fmtTime(0) === '0:00:00' &&
        fmtTime(3725) === '1:02:05' &&
        fmtTime(1e12) === '999:59:59' &&
        /^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(fmtDate(Date.now())),
    );
    // picker by keys: slots 1 and 3 are used, 3 is the newest
    toTitle();
    press('Enter');
    check(
      '13 ENTER with saves opens CONTINUE on the newest slot',
      G.state === 'title' && PICK.open && PICK.tab === 1 && PICK.row === 2,
      JSON.stringify(PICK),
    );
    press('KeyK');
    const k = !PICK.open;
    press('KeyC');
    const cOpen = PICK.open && PICK.tab === 1 && PICK.row === 2;
    press('Escape');
    const esc = !PICK.open;
    press('Enter');
    press('Backspace');
    check(
      '14 C opens the same; K, ESC and Backspace close',
      k && cOpen && esc && !PICK.open,
    );
    press('Enter');
    press('KeyS');
    press('KeyS');
    press('KeyS');
    const wrap = PICK.row === 0;
    press('KeyW');
    const wrap2 = PICK.row === 4;
    press('KeyA');
    const t0 = PICK.tab === 0 && PICK.row === 1;
    press('KeyA');
    const t2 = PICK.tab === 2 && PICK.row === 2;
    press('ArrowRight');
    press('ArrowRight');
    check(
      '15 rows and tabs wrap; a tab change puts the cursor back',
      wrap && wrap2 && t0 && t2 && PICK.tab === 1 && PICK.row === 2,
      JSON.stringify([wrap, wrap2, t0, t2, PICK]),
    );
    press('KeyS');
    press('KeyS');
    const all = JSON.stringify(SAVE.slots.map((_, i) => raw(i)));
    press('Enter');
    const emptyContinue = G.state === 'title' && PICK.open && PICK.row === 4;
    press('KeyD');
    press('KeyS');
    press('KeyS');
    press('Enter');
    check(
      '16 ENTER on an empty slot does nothing in CONTINUE and DELETE',
      emptyContinue &&
        PICK.tab === 2 &&
        PICK.row === 4 &&
        !PICK.ask &&
        G.state === 'title' &&
        JSON.stringify(SAVE.slots.map((_, i) => raw(i))) === all,
      JSON.stringify(PICK),
    );
    toTitle();
    press('Enter');
    press('Enter');
    check(
      '17 ENTER, ENTER resumes the newest run and creates nothing',
      G.state === 'play' &&
        SAVE.slot === 2 &&
        P.zeni === 500 &&
        !PICK.open &&
        raw(1) === null &&
        raw(3) === null &&
        raw(4) === null,
      `${G.state} ${SAVE.slot} ${P.zeni}`,
    );
    // overwrite question
    toTitle();
    const before = raw(2);
    press('Enter');
    press('KeyA');
    press('KeyS');
    press('Enter');
    const asked = PICK.ask && !PICK.yes && PICK.tab === 0 && PICK.row === 2;
    const early = () => {
      press('KeyD');
      press('Enter');
      tap(430, 384);
      return PICK.ask && !PICK.yes && raw(2) === before;
    };
    let guarded = early();
    // still inside the guard just before 0.4 s, outside it just after
    G.t += 0.39;
    guarded = guarded && early();
    G.t += 0.02;
    press('Enter');
    check(
      '18 NEW GAME on a used slot asks on NO; input in the first 0.4 s is ignored; NO keeps the save',
      asked &&
        guarded &&
        !PICK.ask &&
        PICK.open &&
        raw(2) === before &&
        G.state === 'title',
      JSON.stringify([asked, guarded, PICK]),
    );
    press('Enter');
    skip();
    press('KeyK');
    const kNo = !PICK.ask && PICK.open && raw(2) === before;
    press('Enter');
    skip();
    press('KeyD');
    const onYes = PICK.yes;
    press('Enter');
    check(
      '19 K means no; a direction then ENTER overwrites with a fresh run',
      kNo &&
        onYes &&
        G.state === 'play' &&
        SAVE.slot === 2 &&
        P.zeni === 0 &&
        P.playT === 0 &&
        P.lvl === 1 &&
        JSON.parse(raw(2)).zeni === 0,
    );
    toTitle();
    press('Enter');
    press('KeyA');
    press('Enter');
    check(
      '20 ENTER, left, ENTER starts in the first empty slot with no question',
      G.state === 'play' && SAVE.slot === 1 && raw(1) !== null,
      `${G.state} ${SAVE.slot}`,
    );
    // delete: slots 1, 2, 3 are used and slot 2 is the newest
    toTitle();
    const keep = [raw(0), raw(2)];
    press('Enter');
    press('KeyD');
    const seat = PICK.tab === 2 && PICK.row === 1;
    press('Enter');
    const delAsked = PICK.ask && !PICK.yes;
    skip();
    press('Enter');
    const no = !PICK.ask && raw(1) !== null;
    press('Enter');
    skip();
    press('KeyA');
    press('Enter');
    check(
      '21 DELETE asks on NO: NO keeps, YES empties that slot only and the picker stays open',
      seat &&
        delAsked &&
        no &&
        SAVE.slots[1] === null &&
        raw(1) === null &&
        raw(0) === keep[0] &&
        raw(2) === keep[1] &&
        PICK.open &&
        PICK.tab === 2 &&
        PICK.row === 1 &&
        !PICK.ask &&
        G.state === 'title',
      JSON.stringify(PICK),
    );
    // touch through tapAt: slots 1 and 3 are used, 3 is the newest
    toTitle();
    tap(360, 240);
    const opened = PICK.open && PICK.tab === 1 && PICK.row === 2;
    tap(150, 92);
    const tab0 = PICK.tab === 0 && PICK.row === 1;
    tap(300, 92);
    const tab1 = PICK.tab === 1 && PICK.row === 2;
    tap(400, 92);
    const tab2 = PICK.tab === 2 && PICK.row === 2;
    tap(300, 130);
    const sel = PICK.row === 0 && !PICK.ask;
    tap(300, 130);
    const ask = PICK.ask && !PICK.yes;
    skip();
    tap(300, 130);
    const rowIsNo = !PICK.ask && raw(0) === keep[0];
    tap(300, 130);
    skip();
    tap(290, 386);
    const noBtn = !PICK.ask && raw(0) === keep[0];
    tap(700, 240);
    check(
      '22 taps: title opens, tabs re-seat, rows select then confirm, anything but YES is no, outside closes',
      opened &&
        tab0 &&
        tab1 &&
        tab2 &&
        sel &&
        ask &&
        rowIsNo &&
        noBtn &&
        !PICK.open,
      JSON.stringify([opened, tab0, tab1, tab2, sel, ask, rowIsNo, noBtn]),
    );
    tap(360, 240);
    tap(400, 92);
    tap(300, 130);
    tap(300, 130);
    skip();
    tap(430, 381);
    const gone = SAVE.slots[0] === null && raw(0) === null && PICK.open;
    tap(300, 92);
    tap(300, 230);
    check(
      '23 taps: YES deletes; a tap on the selected row in CONTINUE loads it',
      gone && G.state === 'play' && SAVE.slot === 2,
      `${gone} ${G.state} ${SAVE.slot}`,
    );

    // what the screens show: slot 2 holds chapter 4, level 7, 1:02:05; slot 3 is older
    G.dialog = null;
    newGame(1);
    G.dialog = null;
    P.lvl = 7;
    P.playT = 3725.4;
    startSaga(3);
    SAVE.slots[2].at = SAVE.slots[1].at - 60000;
    const played =
      'Played ' +
      new Date(SAVE.slots[1].at).toLocaleString('sv-SE').slice(0, 16);
    toTitle();
    let v = drawn();
    check(
      '24 the title names the newest save',
      v.at('LATEST SAVE  Slot 2: Chapter 4, Lv 7', 360, 426, 'center') &&
        v.at('SUPER FURY', 360, 165, 'center'),
    );
    press('Enter');
    v = drawn();
    const line = `Chapter 4  ${SAGAS[3].name}`;
    check(
      '25 the picker shows tabs and, per slot, chapter, level, play time and date, or empty',
      v.at('NEW GAME', 124, 96) &&
        v.at('CONTINUE', 250, 96) &&
        v.at('DELETE', 376, 96) &&
        v.at('SLOT 1', 130, 136) &&
        v.at('empty', 206, 136) &&
        v.at('>', 114, 184) &&
        v.at('SLOT 2', 130, 184) &&
        v.at(line, 206, 184) &&
        v.at('Lv 7 · Time 1:02:05', 206, 200) &&
        v.at(played, 604, 200, 'right') &&
        /^Played \d{4}-\d\d-\d\d \d\d:\d\d$/.test(played) &&
        v.at('SLOT 3', 130, 232) &&
        v.at(`Chapter 1  ${SAGAS[0].name}`, 206, 232) &&
        v.at('Lv 1 · Time 0:00:00', 206, 248) &&
        v.at('SLOT 5', 130, 328) &&
        v.at('empty', 206, 328) &&
        !v.any(/SUPER FURY|LATEST SAVE|will be lost/),
      played,
    );
    press('KeyD');
    press('Enter');
    v = drawn();
    const delQ =
      v.at('Delete slot 2?', 360, 294, 'center') &&
      v.at(
        'Chapter 4, Lv 7, 1:02:05 played will be lost',
        360,
        318,
        'center',
      ) &&
      v.at('NO', 290, 386, 'center') &&
      v.at('YES', 430, 386, 'center') &&
      v.at('>', 268, 386, 'center');
    skip();
    press('Enter');
    press('KeyD');
    press('KeyS');
    press('KeyS');
    press('Enter');
    skip();
    press('KeyD');
    v = drawn();
    check(
      '26 the questions name the slot and what would be lost, and mark the answer',
      delQ &&
        v.at('Overwrite slot 3?', 360, 294, 'center') &&
        v.at(
          'Chapter 1, Lv 1, 0:00:00 played will be lost',
          360,
          318,
          'center',
        ) &&
        v.at('>', 404, 386, 'center'),
      JSON.stringify(PICK),
    );
    // the ending: playing slot 2
    press('KeyK');
    press('KeyD');
    press('Enter');
    G.dialog = null;
    const three = raw(2);
    P.zeni = 321;
    G.state = 'finisher';
    G.timer = 4;
    update(0.1);
    const won = G.state === 'win';
    press('Enter');
    const back = G.state === 'title' && !PICK.open;
    press('Enter');
    check(
      '27 the ending saves into the active slot; ENTER then leads to the title and the picker',
      won &&
        back &&
        SAVE.slot === 1 &&
        JSON.parse(raw(1)).zeni === 321 &&
        raw(2) === three &&
        G.state === 'title' &&
        PICK.open &&
        PICK.tab === 1 &&
        PICK.row === 1,
      `${won} ${back} ${SAVE.slot} ${G.state}`,
    );
    toTitle();
    return out;
  });

  // ---------- B: real touch events: a double tap must never destroy a save ----------
  const box = await page.locator('canvas').boundingBox();
  // one real tap, then two frames so the game loop has read it
  const touch = async (x, y) => {
    await page.touchscreen.tap(
      box.x + (x * box.width) / 720,
      box.y + (y * box.height) / 480,
    );
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        ),
    );
  };
  // waits on the game clock until an open question accepts input
  const guardOver = () =>
    page.waitForFunction(() => !PICK.ask || G.t - PICK.askT >= 0.4);
  const state = () =>
    page.evaluate(() => ({
      pick: { ...PICK },
      state: G.state,
      slot: SAVE.slot,
      raws: SAVE.slots.map((_, i) => raw(i)),
    }));
  await page.evaluate(() => {
    for (const i of [0, 1, 2]) {
      newGame(i);
      G.dialog = null;
      P.lvl = 20 + i;
      saveGame();
    }
    // saves made in the same millisecond tie, and a tie goes to the lowest slot
    SAVE.slots.forEach((d, i) => d && (d.at = i + 1));
    toTitle();
  });
  const full = (await state()).raws;
  const same = (s) => JSON.stringify(s.raws) === JSON.stringify(full);
  await touch(360, 424);
  let s = await state();
  check(
    '28 real tap on the title opens CONTINUE on the newest slot',
    s.pick.open && s.pick.tab === 1 && s.pick.row === 2,
    JSON.stringify(s.pick),
  );
  await touch(400, 92);
  for (let k = 0; k < 3; k++) await touch(450, 232);
  s = await state();
  check(
    '29 real triple tap on the preselected row in DELETE deletes nothing',
    same(s) && s.pick.open && s.pick.tab === 2 && s.pick.row === 2,
    JSON.stringify(s.pick),
  );
  for (let k = 0; k < 4; k++) {
    await guardOver();
    await touch(450, 232);
  }
  s = await state();
  check('30 slow taps on the same row never reach YES', same(s) && s.pick.open);
  await page.evaluate(() => {
    openPicker(0);
    PICK.row = 2;
  });
  for (let k = 0; k < 3; k++) await touch(450, 232);
  for (let k = 0; k < 4; k++) {
    await guardOver();
    await touch(450, 232);
  }
  s = await state();
  check(
    '31 the same taps on a used row in NEW GAME overwrite nothing',
    same(s) && s.state === 'title',
    JSON.stringify(s.pick),
  );
  await page.evaluate(() => {
    openPicker(2);
    PICK.row = 2;
  });
  await touch(450, 232);
  const asking = (await state()).pick.ask;
  await touch(430, 381);
  const early = same(await state());
  await guardOver();
  await touch(430, 381);
  s = await state();
  check(
    '32 a real tap on YES is ignored during the wait and deletes that slot only after it',
    asking &&
      early &&
      s.raws[2] === null &&
      s.raws[0] === full[0] &&
      s.raws[1] === full[1],
    `${asking} ${early}`,
  );
  await page.evaluate(() => {
    openPicker(1);
    PICK.row = 0;
  });
  await touch(600, 320);
  s = await state();
  check(
    '33 a tap on a row under the hidden GUARD button selects the row',
    s.pick.open && s.pick.row === 4 && s.state === 'title',
    JSON.stringify(s.pick),
  );

  // ---------- C: gamepad, play time ----------
  await page.evaluate(() => {
    toTitle();
    window.padBtns = [];
    navigator.getGamepads = () => [
      {
        connected: true,
        axes: [0, 0],
        buttons: Array.from({ length: 17 }, (_, i) => ({
          pressed: window.padBtns.includes(i),
        })),
      },
    ];
    window.padPress = (...btns) => {
      window.padBtns = btns;
      pollGamepad();
      update(0);
      for (const k in pressed) pressed[k] = false;
      window.padBtns = [];
      pollGamepad();
    };
  });
  await run(() => {
    const out = [];
    const check = (name, ok, detail) => out.push({ name, ok: !!ok, detail });
    // slots 1 and 2 are used, slot 2 is the newest
    padPress(9);
    const opened = PICK.open && PICK.tab === 1 && PICK.row === 1;
    padPress(1);
    const closed = !PICK.open;
    padPress(9);
    padPress(0);
    check(
      '34 pad: Start opens CONTINUE on the newest slot, B closes, Start then A loads it',
      opened && closed && G.state === 'play' && SAVE.slot === 1 && P.lvl === 21,
      `${opened} ${closed} ${G.state} ${SAVE.slot}`,
    );
    toTitle();
    padPress(9);
    padPress(14);
    const seat = PICK.tab === 0 && PICK.row === 2;
    padPress(13);
    padPress(12);
    padPress(0);
    check(
      '35 pad: Start, d-pad left, A starts a new run in the first empty slot',
      seat && G.state === 'play' && SAVE.slot === 2 && P.lvl === 1,
      `${seat} ${G.state} ${SAVE.slot}`,
    );
    G.dialog = null;
    return out;
  });
  const clock = () => page.evaluate(() => [P.playT, G.t]);
  const tick = async () => {
    const a = await clock();
    await page.waitForFunction((t) => G.t > t + 0.1, a[1]);
    const b = await clock();
    return [b[0] - a[0], b[1] - a[1]];
  };
  const play = await tick();
  await page.evaluate(() => showDialog([[Object.keys(CAST)[0], 'a line']]));
  const dialog = await tick();
  await page.evaluate(() => {
    G.dialog = null;
    G.menu = true;
  });
  const menu = await tick();
  await page.evaluate(() => {
    G.menu = false;
    G.state = 'gameover';
  });
  const over = await tick();
  await page.evaluate(() => (G.paused = true));
  const paused = await tick();
  await page.evaluate(() => toTitle());
  const title = await tick();
  const runs = (t) => Math.abs(t[0] - t[1]) < 1e-6 && t[0] > 0.05;
  check(
    '36 play time advances exactly with the game clock in play, in dialogs, the menu and game over, not when paused or on the title',
    runs(play) &&
      runs(dialog) &&
      runs(menu) &&
      runs(over) &&
      paused[0] === 0 &&
      title[0] === 0,
    JSON.stringify([play, dialog, menu, over, paused, title]),
  );
  await context.close();

  // ---------- D: old and damaged saves ----------
  ({ context, page, run } = await open(browser, {
    seed: () => {
      localStorage.setItem(
        'superfury.save',
        JSON.stringify({
          v: 4,
          saga: 8,
          kills: 99,
          lvl: 14,
          exp: 0,
          expNext: 500,
          pts: 0,
          str: 9,
          pow: 9,
          end: 9,
          spd: 9,
          maxHp: 300,
          maxKi: 120,
          maxForm: 3,
          zeni: 250,
        }),
      );
      localStorage.setItem('superfury.save2', '{not json');
      localStorage.setItem('superfury.save3', '[1,2]');
      localStorage.setItem(
        'superfury.save4',
        '{"v":5,"saga":99,"lvl":5000,"playT":1e12,"at":1e300}',
      );
      localStorage.setItem(
        'superfury.save5',
        '{"v":5,"saga":"zz","lvl":{},"playT":-5,"at":"yesterday","form":5,"dashCd":9,"hero":"x"}',
      );
    },
  }));
  await run(() => {
    const out = [];
    const check = (name, ok, detail) => out.push({ name, ok: !!ok, detail });
    const info = SAVE.slots.map((d) => {
      const s = d && saveInfo(d);
      return s && [s.saga, s.lvl, s.playT, s.at];
    });
    check(
      '37 an old save is slot 1; unreadable slots read as empty; damaged values are made safe',
      JSON.stringify(info) ===
        JSON.stringify([
          [8, 14, 0, 0],
          null,
          null,
          [10, 999, 1e12, 0],
          [0, 1, 0, 0],
        ]) &&
        latestSave() === 0 &&
        raw(1) === '{not json',
      JSON.stringify(info),
    );
    let threw = '',
      shown = false;
    try {
      shown = drawn().at(
        'LATEST SAVE  Slot 1: Chapter 9, Lv 14',
        360,
        426,
        'center',
      );
      press('Enter');
      const v = drawn();
      shown =
        shown &&
        PICK.row === 0 &&
        v.at(`Chapter 9  ${SAGAS[8].name}`, 206, 136) &&
        v.at('Lv 14 · Time 0:00:00', 206, 152) &&
        v.at('empty', 206, 184) &&
        v.at('empty', 206, 232) &&
        v.at(`Chapter 11  ${SAGAS[10].name}`, 206, 280) &&
        v.at('Lv 999 · Time 999:59:59', 206, 296) &&
        v.at(`Chapter 1  ${SAGAS[0].name}`, 206, 328) &&
        v.at('Lv 1 · Time 0:00:00', 206, 344) &&
        !v.any(/^Played/);
      for (const t of [0, 1, 2]) {
        openPicker(t);
        draw();
        for (const r of [0, 3, 4]) {
          Object.assign(PICK, { row: r, ask: true });
          draw();
        }
      }
    } catch (e) {
      threw = e.message;
    }
    check(
      '38 title and picker draw old and damaged slots with safe values and without throwing',
      shown && !threw,
      `${shown} ${threw}`,
    );
    PICK.open = false;
    const old = raw(0);
    check(
      '39 nothing is rewritten before the player loads',
      old.includes('"v":4'),
    );
    loadSave(0);
    G.dialog = null;
    const d = JSON.parse(raw(0));
    check(
      '40 the old save loads and is stored as the current, newer version',
      G.saga === 8 &&
        P.lvl === 14 &&
        P.zeni === 250 &&
        G.kills === 99 &&
        P.playT === 0 &&
        d.v === SAVE_V &&
        d.v > JSON.parse(old).v &&
        d.at > 0 &&
        d.playT === 0,
      raw(0),
    );
    loadSave(3);
    G.dialog = null;
    const a = G.saga === 10 && P.playT === 1e12;
    loadSave(4);
    G.dialog = null;
    check(
      '41 damaged slots load; keys outside SAVE_KEYS are not copied',
      a &&
        G.saga === 0 &&
        P.playT === 0 &&
        P.form === 0 &&
        P.dashCd === 0 &&
        P.hero === 'goku' &&
        G.state === 'play',
      `${a} ${G.saga} ${P.form} ${P.dashCd} ${P.hero}`,
    );
    check(
      '42 savedSaga maps every version and clamps',
      savedSaga({ saga: 2 }) === 4 &&
        savedSaga({ v: 2, saga: 3 }) === 4 &&
        savedSaga({ v: 3, saga: 6 }) === 6 &&
        savedSaga({ v: 4, saga: -3 }) === 0 &&
        savedSaga({ v: 5, saga: 6.9 }) === 6 &&
        savedSaga({ v: 5, saga: 'zz' }) === 0 &&
        savedSaga({ v: 5, saga: 99 }) === SAGAS.length - 1,
    );
    check(
      '43 cleanTime',
      cleanTime(12.9) === 12 &&
        cleanTime(-1) === 0 &&
        cleanTime('7') === 0 &&
        cleanTime(NaN) === 0 &&
        cleanTime(Infinity) === 0 &&
        cleanTime(undefined) === 0,
    );
    SAVE.data = { v: 3, saga: 2, lvl: 6, str: 9, maxHp: 172, uiMastered: 1 };
    continueGame();
    G.dialog = null;
    check(
      '44 the test hook SAVE.data = ...; continueGame() still loads into the active slot',
      G.saga === 2 &&
        P.str === 9 &&
        P.uiMastered === true &&
        SAVE.slot === 4 &&
        JSON.parse(raw(4)).saga === 2,
    );
    return out;
  });
  await context.close();

  // ---------- E: hot reload, with a stand-in for the host's window.claude.hot ----------
  ({ context, page, ready } = await open(browser, {
    init: () => {
      window.claude = window.claude || { hot: {} };
      window.claude.hot.snapshot = (fn) => (window.hotSnapshot = fn);
    },
  }));
  const snap = await page.evaluate(() => {
    newGame(0);
    G.dialog = null;
    newGame(3);
    G.dialog = null;
    P.zeni = 40;
    startSaga(2);
    const live = hotSnapshot();
    G.dialog = null;
    G.state = 'title';
    return { live, title: hotSnapshot(), one: raw(0) };
  });
  check(
    '45 the hot-reload snapshot carries the save and its slot, and no save on the title',
    snap.live.slot === 3 &&
      snap.live.save.saga === 2 &&
      snap.live.save.zeni === 40 &&
      snap.title.save === null,
    JSON.stringify(snap.live),
  );
  // the reloaded page gets the snapshot as hot.data; init scripts run in no
  // fixed order, so neither of the two replaces window.claude
  await page.addInitScript((data) => {
    window.claude = window.claude || { hot: {} };
    window.claude.hot.data = data;
  }, snap.live);
  await page.reload();
  await ready();
  const hot = await page.evaluate(() => ({
    state: G.state,
    slot: SAVE.slot,
    saga: G.saga,
    zeni: P.zeni,
    one: raw(0),
  }));
  check(
    '46 a hot reload resumes the run and keeps writing to the slot it was playing',
    hot.state === 'play' &&
      hot.slot === 3 &&
      hot.saga === 2 &&
      hot.zeni === 40 &&
      hot.one === snap.one,
    JSON.stringify(hot),
  );
  await context.close();

  // ---------- F: hand-damaged saves that used to stop the game, and the picker's edges ----------
  ({ context, page, run } = await open(browser, {
    seed: () => {
      const bad = '{"toString":0}';
      // newest slot: values that throw when read as numbers
      localStorage.setItem(
        'superfury.save2',
        `{"v":${bad},"saga":${bad},"lvl":${bad},"at":2e12}`,
      );
      localStorage.setItem(
        'superfury.save3',
        `{"v":5,"saga":1,"at":1e12,"kills":"x","lvl":null,"exp":1e21,"expNext":-1,` +
          `"pts":"x","str":${bad},"maxHp":"x","maxKi":1e999,"maxForm":99,"zeni":1e999,` +
          `"train":{"str":1e300},"bag":{"constructor":3,"toString":2},"got":[[[1]],2,"x"]}`,
      );
    },
  }));
  await run(() => {
    const out = [];
    const check = (name, ok, detail) => out.push({ name, ok: !!ok, detail });
    const s = saveInfo(SAVE.slots[1]);
    let v = drawn();
    press('Enter');
    const picker = drawn();
    check(
      '47 values that cannot be read as numbers show as chapter 2, level 1, also for the newest save',
      s.saga === 1 &&
        s.lvl === 1 &&
        latestSave() === 1 &&
        v.at('LATEST SAVE  Slot 2: Chapter 2, Lv 1', 360, 426, 'center') &&
        PICK.open &&
        PICK.row === 1 &&
        picker.any(/^Lv 1 · Time 0:00:00$/),
      JSON.stringify(s),
    );
    loadSave(2);
    G.dialog = null;
    const base = newPlayer();
    const safe =
      P.lvl === 1 &&
      P.exp === 0 &&
      P.expNext === base.expNext &&
      P.pts === 0 &&
      P.str === base.str &&
      P.maxHp === base.maxHp &&
      P.maxKi === base.maxKi &&
      P.maxForm === FORM.length - 1 &&
      P.zeni === 0 &&
      G.kills === 0 &&
      P.train.str === 0 &&
      Object.keys(P.bag).length === 0 &&
      JSON.stringify(P.got) === '[2]';
    // each of these used to hang or throw with the values above
    gainExp(1);
    train('str', 1);
    saveGame();
    G.menu = true;
    MENU.tab = 3;
    v = drawn();
    G.menu = false;
    check(
      '48 damaged numbers load as defaults; a kill, a trained hit, a save and the SELL tab all work',
      safe && P.exp === 1 && P.lvl === 1 && JSON.parse(raw(2)).zeni === 0,
      JSON.stringify([
        P.lvl,
        P.exp,
        P.expNext,
        P.pts,
        P.str,
        P.maxHp,
        P.maxKi,
      ]) + JSON.stringify([P.maxForm, P.zeni, G.kills, P.train, P.bag, P.got]),
    );
    // the picker opens on the newest save, which is still slot 2
    toTitle();
    press('Enter');
    press('KeyD');
    press('Enter');
    const asked = PICK.ask && PICK.tab === 2 && PICK.row === 1;
    press('KeyK');
    const cancelled = !PICK.ask && PICK.open && raw(1) !== null;
    press('Enter');
    skip();
    press('KeyD', 'Enter');
    const moved = PICK.ask && PICK.yes && raw(1) !== null;
    press('KeyK');
    check(
      '49 a cancel inside the 0.4 s closes the question; a direction and ENTER in one frame only move the cursor',
      asked && cancelled && moved && !PICK.ask && raw(1) !== null,
      JSON.stringify([asked, cancelled, moved, PICK]),
    );
    for (let i = 0; i < SAVE_SLOTS; i++) {
      newGame(i);
      G.dialog = null;
    }
    toTitle();
    openPicker(0);
    const first = PICK.row === 0;
    press('Enter');
    check(
      '50 NEW GAME with five used slots starts on slot 1 and asks',
      first && PICK.ask && !PICK.yes && G.state === 'title',
      JSON.stringify(PICK),
    );
    press('KeyK');
    openPicker(1);
    const rows = [];
    for (let i = 0; i < SAVE_SLOTS; i++)
      for (const y of [116 + 48 * i, 116 + 48 * i + 47]) {
        PICK.row = (i + 1) % SAVE_SLOTS;
        tap(300, y);
        rows.push(PICK.row === i);
      }
    PICK.row = 0;
    tap(300, 115);
    tap(300, 356);
    check(
      '51 taps: the first and last line of each row select it, the gaps above and below select nothing',
      rows.every(Boolean) && PICK.row === 0 && PICK.open && G.state === 'title',
      JSON.stringify(rows) + JSON.stringify(PICK),
    );
    openPicker(2);
    PICK.row = 4;
    const misses = [];
    for (const [x, y] of [
      [430, 371],
      [430, 397],
      [379, 384],
      [481, 384],
      [430, 340],
    ]) {
      press('Enter');
      skip();
      const asking = PICK.ask;
      tap(x, y);
      misses.push(asking && !PICK.ask && raw(4) !== null);
    }
    press('Enter');
    skip();
    tap(430, 372);
    check(
      '52 taps: only the YES label answers yes; a tap beside it or on slot 5 above it means no',
      misses.every(Boolean) && raw(4) === null && raw(3) !== null,
      JSON.stringify(misses),
    );
    return out;
  });
  await context.close();
  await browser.close();

  let failed = errors.length;
  for (const r of results) {
    if (!r.ok) failed++;
    console.log(
      `${r.ok ? 'ok  ' : 'FAIL'} ${r.name}${r.ok ? '' : `  -> ${r.detail}`}`,
    );
  }
  for (const e of errors) console.log('PAGE ERROR', e);
  console.log(
    `${results.length - results.filter((r) => !r.ok).length}/${results.length} checks passed`,
  );
  process.exit(failed ? 1 : 0);
})();
