// Scripted full playthrough: teleports next to each target and attacks; checks every chapter can be completed.
// Usage: node games/super-fury/tests/playthrough.cjs   (needs Playwright with Chromium; takes several minutes)
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 760, height: 620 },
    deviceScaleFactor: 1,
  });
  const errors = [],
    warns = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push('CONSOLE ' + m.text());
    if (m.type() === 'warning' && !/willReadFrequently/.test(m.text()))
      warns.push(m.text());
  });
  await page.goto(
    'file://' +
      (process.env.GAME || require('path').join(__dirname, '..', 'index.html')),
  );
  await page.waitForTimeout(900);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  await page.evaluate(() => {
    const P = __P();
    P.str = 60;
    P.pow = 60;
    P.end = 40;
    P.maxHp = 4000;
    P.hp = 4000;
    P.maxKi = 900;
    P.ki = 900;
  });
  let lastSaga = -1,
    sagaStart = Date.now();
  const sagaTimes = [];
  for (let step = 0; step < 6000; step++) {
    const st = await page.evaluate(() => {
      const G = __G,
        P = __P();
      if (G.dialog) return 'dialog';
      if (G.state !== 'play') return G.state;
      P.ki = P.maxKi;
      P.hp = P.maxHp;
      if (G.tut && G.tut.step >= 0 && G.tut.step < TUT.length) {
        const st = G.tut.step;
        if (st === 0) return 'tut0';
        if (st === 4) {
          const e = G.enemies[0];
          if (e) {
            P.x = e.x - 40;
            P.y = e.y;
            setFacing(P, 1, 0);
          }
          return G.tut.guarded ? 'fight:' + (e ? e.def.name : 'none') : 'tut4';
        }
        if (st === 5) return 'tut5';
        if (st === 6) return 'tut6';
        if (st === 7) return 'tut7';
      }
      let t = G.boss || G.enemies.find((e) => !e.hidden);
      if (t) {
        const dx = t.x - P.x,
          dy = t.y - P.y,
          d = Math.hypot(dx, dy) || 1;
        P.x = t.x - (dx / d) * 36;
        P.y = t.y - (dy / d) * 36;
        setFacing(P, dx, dy);
        return 'fight:' + t.def.name;
      }
      if (G.bossReady) {
        P.x = G.bossPt.x;
        P.y = G.bossPt.y;
        return 'tomarker';
      }
      return 'idle';
    });
    const saga = await page.evaluate(() => __G.saga);
    if (saga !== lastSaga) {
      if (lastSaga >= 0)
        sagaTimes.push([lastSaga, Math.round((Date.now() - sagaStart) / 1000)]);
      console.log('step', step, 'saga', saga);
      lastSaga = saga;
      sagaStart = Date.now();
    }
    if (st === 'dialog') {
      await page.keyboard.press('Enter');
      await page.waitForTimeout(60);
      continue;
    }
    if (st === 'tut0') {
      await page.keyboard.down('KeyD');
      await page.waitForTimeout(400);
      await page.keyboard.up('KeyD');
      continue;
    }
    if (st === 'tut4') {
      await page.keyboard.down('ShiftLeft');
      await page.waitForTimeout(900);
      await page.keyboard.up('ShiftLeft');
      continue;
    }
    if (st === 'tut5') {
      await page.keyboard.press('KeyT');
      await page.waitForTimeout(150);
      continue;
    }
    if (st === 'tut6') {
      await page.evaluate(() => {
        const P = __P();
        if (!P.flying) {
          P.flying = true;
          P.groundX = P.x;
          P.groundY = P.y;
        }
        for (let y = 0; y < MH; y++)
          for (let x = 0; x < MW; x++)
            if (MAP[y][x] === T_WATER) {
              P.x = (x + 0.5) * TS;
              P.y = (y + 0.7) * TS;
              return;
            }
      });
      await page.waitForTimeout(100);
      await page.evaluate(() => {
        const P = __P();
        P.flying = false;
        P.x = P.groundX;
        P.y = P.groundY;
      });
      continue;
    }
    if (st === 'tut7') {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(100);
      await page.keyboard.press('Tab');
      await page.waitForTimeout(100);
      continue;
    }
    if (st === 'clear') {
      await page.waitForTimeout(3200);
      continue;
    }
    if (st === 'finisher') {
      await page.waitForTimeout(4500);
      continue;
    }
    if (st === 'win' || st === 'gameover' || st === 'title') {
      console.log('end state', st, 'at step', step);
      break;
    }
    if (st.startsWith('fight')) {
      if (step % 3 === 0) {
        await page.keyboard.down('KeyK');
        await page.waitForTimeout(30);
        await page.keyboard.up('KeyK');
      } else await page.keyboard.press('KeyJ');
      await page.waitForTimeout(50);
      continue;
    }
    await page.waitForTimeout(60);
  }
  const s = await page.evaluate(() => ({
    state: __G.state,
    saga: __G.saga,
    lvl: __P().lvl,
    maxForm: __P().maxForm,
    kills: __G.kills,
    uiMastered: __P().uiMastered,
  }));
  console.log('final', JSON.stringify(s));
  console.log('sagaTimes', JSON.stringify(sagaTimes));
  console.log('warns:', warns);
  console.log('errors:', errors);
  await browser.close();
  process.exit(s.state === 'win' && !errors.length ? 0 : 1);
})();
