// No-cheat balance run: an in-page bot with tile pathfinding plays the whole campaign in fast-forward.
// Usage: node games/super-fury/tests/bot.cjs   (needs Playwright with Chromium; GEARBOT=1 makes it buy and wear weighted gear)
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 760, height: 520 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  await page.addInitScript(() => {
    window.__cbs = [];
    window.__ts = 0;
    window.requestAnimationFrame = (cb) => {
      window.__cbs.push(cb);
      return 1;
    };
  });
  await page.goto(
    'file://' +
      (process.env.GAME ||
        require('path').join(__dirname, '..', 'index.html')) +
      (process.env.GEARBOT ? '#gear' : ''),
  );
  await page.waitForTimeout(900);
  await page.evaluate(() => {
    AUDIO.music = false;
    AUDIO.sfx = false;
    window.__gear = location.hash === '#gear';
    draw = () => {};
    pollGamepad = () => {};
    window.__stats = {
      deaths: [],
      sagaTimes: {},
      lastSaga: -1,
      sagaStart: 0,
      stuck: 0,
      lastPos: [0, 0],
      side: 1,
      stuckRounds: 0,
      faceFix: 0,
    };
    window.__step = (n) => {
      for (let i = 0; i < n; i++) {
        const cb = window.__cbs.shift();
        window.__ts += 16.67;
        if (cb) cb(window.__ts);
        if (i % 3 === 0) window.__bot();
      }
    };
    let lastEnter = 0,
      lastJ = 0,
      lastK = 0,
      lastT = 0,
      guardUntil = 0,
      wander = 0,
      wanderDir = [0, 0],
      lastFly = 0,
      kameUntil = 0;
    window.__pathStep = (tx, ty) => {
      const P = __P();
      const sx = Math.floor(P.x / TS),
        sy = Math.floor((P.y - 6) / TS),
        gx = Math.floor(tx / TS),
        gy = Math.floor((ty - 6) / TS);
      if (sx === gx && sy === gy) return [tx, ty, true];
      if (
        gx < 0 ||
        gy < 0 ||
        gx >= MW ||
        gy >= MH ||
        MAP[gy][gx] >= 2 ||
        sx < 0 ||
        sy < 0 ||
        sx >= MW ||
        sy >= MH
      )
        return null;
      const prev = new Int32Array(MW * MH).fill(-1);
      const gk = gy * MW + gx;
      prev[gk] = gk;
      const q = [gk];
      let head = 0;
      while (head < q.length) {
        const k = q[head++];
        const x = k % MW,
          y = (k / MW) | 0;
        if (x === sx && y === sy) break;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = x + dx,
            ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= MW || ny >= MH || MAP[ny][nx] >= 2)
            continue;
          const nk = ny * MW + nx;
          if (prev[nk] !== -1) continue;
          prev[nk] = k;
          q.push(nk);
        }
      }
      const sk = sy * MW + sx;
      if (prev[sk] === -1) return null;
      const nk = prev[sk];
      return [((nk % MW) + 0.5) * TS, (((nk / MW) | 0) + 0.5) * TS + 8, false];
    };
    window.__bot = () => {
      const S = window.__stats,
        now = window.__ts / 1000,
        P = __P();
      for (const k of [
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'Space',
        'ShiftLeft',
        'KeyK',
      ])
        pad[k] = false;
      if (G.state === 'title') {
        if (now - lastEnter > 0.3) {
          pressed.Enter = true;
          lastEnter = now;
        }
        return;
      }
      if (G.saga !== S.lastSaga) {
        if (S.lastSaga >= 0)
          S.sagaTimes[S.lastSaga] = Math.round(now - S.sagaStart);
        S.lastSaga = G.saga;
        S.sagaStart = now;
      }
      if (G.state === 'gameover') {
        if (now - lastEnter > 0.5) {
          S.deaths.push({ saga: G.saga, lvl: P.lvl, t: Math.round(now) });
          const r = S.deaths.slice(-2);
          const same =
            r.length === 2 && r[0].saga === G.saga && r[0].lvl === P.lvl;
          pressed[same ? 'KeyR' : 'Enter'] = true;
          lastEnter = now;
        }
        return;
      }
      if (G.state !== 'play') return;
      if (window.__gear && !G.dialog) {
        for (const [slot, id] of [
          ['body', 'wvest'],
          ['hands', 'wbands'],
          ['feet', 'wboots'],
          ['gear', 'ankle'],
          ['body', 'hvest'],
        ]) {
          const it = ITEMS[id];
          if (
            P.equip[slot] !== id &&
            !(slot === 'body' && P.equip.body === 'hvest') &&
            it.shop <= G.saga &&
            P.lvl >= it.lvl &&
            P.zeni >= it.price
          ) {
            buyItem(id);
            equipItem(slot, id);
            window.__stats.gear = (window.__stats.gear || []).concat([
              [id, G.saga, P.lvl],
            ]);
          }
        }
      }
      if (G.dialog) {
        if (now - lastEnter > 0.25) {
          pressed.Enter = true;
          lastEnter = now;
        }
        return;
      }
      if (G.menu) {
        pressed.Tab = true;
        return;
      }
      if (G.tut && G.tut.step >= 0 && G.tut.step < TUT.length) {
        const st = G.tut.step;
        if (st === 0) {
          pad.KeyD = true;
          return;
        }
        if (st === 5) {
          if (now - lastT > 1) {
            pressed.KeyT = true;
            lastT = now;
          }
          return;
        }
        if (st === 6) {
          if (!P.flying) {
            if (P.ki < 15) {
              pad.Space = true;
              return;
            }
            if (now - lastFly > 1) {
              pressed.KeyF = true;
              lastFly = now;
            }
            return;
          }
          let best = null,
            bd = 1e9;
          for (let y = 0; y < MH; y++)
            for (let x = 0; x < MW; x++)
              if (MAP[y][x] === T_WATER) {
                const d = Math.hypot(
                  (x + 0.5) * TS - P.x,
                  (y + 0.5) * TS - P.y,
                );
                if (d < bd) {
                  bd = d;
                  best = [(x + 0.5) * TS, (y + 0.5) * TS + 8];
                }
              }
          if (best) {
            const mx = best[0] - P.x,
              my = best[1] - P.y;
            if (Math.abs(mx) > 5) {
              pad.KeyA = mx < 0;
              pad.KeyD = mx > 0;
            }
            if (Math.abs(my) > 5) {
              pad.KeyW = my < 0;
              pad.KeyS = my > 0;
            }
          }
          return;
        }
        if (st === 7) {
          pressed.Tab = true;
          return;
        }
        if (st === 4 && !G.tut.guarded) {
          const e = G.enemies.find((e) => !e.def.boss);
          if (!e) return;
          const dx = e.x - P.x,
            dy = e.y - P.y,
            d = Math.hypot(dx, dy);
          const wp = window.__pathStep(e.x, e.y);
          if (P.flying) {
            if (d < 100 && tileAt(P.x, P.y) !== T_WATER && now - lastFly > 1) {
              pressed.KeyF = true;
              lastFly = now;
              return;
            }
            pad.KeyA = dx < 0;
            pad.KeyD = dx > 0;
            pad.KeyW = dy < 0;
            pad.KeyS = dy > 0;
            return;
          }
          if (P.ki < 10) {
            pad.Space = true;
            return;
          }
          if (!wp && d > 56) {
            if (P.ki < 30) {
              pad.Space = true;
              return;
            }
            if (now - lastFly > 2) {
              pressed.KeyF = true;
              lastFly = now;
            }
            return;
          }
          if (d > 56) {
            let mx = dx,
              my = dy;
            if (wp && !wp[2]) {
              mx = wp[0] - P.x;
              my = wp[1] - P.y;
            }
            pad.KeyA = mx < -5;
            pad.KeyD = mx > 5;
            pad.KeyW = my < -5;
            pad.KeyS = my > 5;
          } else pad.ShiftLeft = true;
          return;
        }
      }
      if (G.paused) {
        pressed.Escape = true;
        return;
      }
      while (P.pts > 0) {
        const k = ['str', 'end', 'pow', 'spd'][
          (P.str + P.end + P.pow + P.spd) % 4
        ];
        P[k]++;
        P.pts--;
        if (k === 'pow') P.maxKi += 3;
        if (k === 'end') P.maxHp += 4;
      }
      let target = null,
        best = 1e9;
      for (const e of G.enemies) {
        if (e.hidden) continue;
        const d = Math.hypot(e.x - P.x, e.y - P.y);
        if (d < best) {
          best = d;
          target = e;
        }
      }
      const bossTrip = !target && G.bossReady;
      const tx = target ? target.x : bossTrip ? G.bossPt.x : P.x,
        ty = target ? target.y : bossTrip ? G.bossPt.y : P.y;
      const dx = tx - P.x,
        dy = ty - P.y,
        d = Math.hypot(dx, dy);
      if (
        G.boss &&
        P.form < P.maxForm &&
        P.ki >= (P.form === 0 ? 30 : P.maxKi * 0.7) &&
        now - lastT > 5
      ) {
        pressed.KeyT = true;
        lastT = now;
      }
      if (now < kameUntil) {
        pad.KeyK = true;
        return;
      }
      if (
        G.boss &&
        target &&
        P.ki >= 40 &&
        d > 90 &&
        d < 300 &&
        Math.abs(dy) < 14 &&
        now - lastK > 2.5 &&
        P.attackT <= 0
      ) {
        kameUntil = now + 0.75;
        lastK = now;
        pad.KeyK = true;
        return;
      }
      if (
        target &&
        d < 70 &&
        (target.state === 'windup' || target.telegraph) &&
        P.ki > 8 &&
        P.attackT <= 0
      )
        guardUntil = now + 0.45;
      if (now < guardUntil) {
        pad.ShiftLeft = true;
        return;
      }
      if (G.boss && target && P.hp < P.maxHp * 0.35) {
        if (d < 200) {
          pad.KeyA = dx > 0;
          pad.KeyD = dx < 0;
          pad.KeyW = dy > 0;
          pad.KeyS = dy < 0;
          if (P.ki >= 10 && now - lastK > 0.6 && Math.abs(dy) < 16) {
            pressed.KeyK = true;
            lastK = now;
          }
          return;
        }
        if (P.ki < P.maxKi * 0.5) {
          pad.Space = true;
          return;
        }
      }
      const meleeOk = target && !target.def.meleeImmune,
        wantDist = target ? (meleeOk ? 34 : 110) : 8;
      const moved = Math.hypot(P.x - S.lastPos[0], P.y - S.lastPos[1]);
      S.lastPos = [P.x, P.y];
      if (d > wantDist + 4 && moved < 0.5) S.stuck++;
      else S.stuck = 0;
      if (moved > 2) S.stuckRounds = 0;
      if (S.stuck > 20 && now > wander) {
        S.side = S.side === 1 ? -1 : 1;
        wander = now + 1.2;
        wanderDir = [
          (-Math.sign(dy) || 1) * S.side,
          (Math.sign(dx) || 1) * S.side,
        ];
        S.stuckRounds++;
        if (S.stuckRounds > 6 && now - lastFly > 3 && !P.flying && P.ki > 20) {
          pressed.KeyF = true;
          lastFly = now;
          S.stuckRounds = 0;
        }
        S.stuck = 0;
      }
      if (now < wander) {
        pad.KeyA = wanderDir[0] < 0;
        pad.KeyD = wanderDir[0] > 0;
        pad.KeyW = wanderDir[1] < 0;
        pad.KeyS = wanderDir[1] > 0;
        return;
      }
      if (
        P.flying &&
        target &&
        d < 120 &&
        tileAt(P.x, P.y) !== T_WATER &&
        now - lastFly > 1
      ) {
        pressed.KeyF = true;
        lastFly = now;
      }
      if (d > wantDist) {
        let mx = dx,
          my = dy;
        const wp = target || bossTrip ? window.__pathStep(tx, ty) : null;
        if (wp) {
          if (!wp[2]) {
            mx = wp[0] - P.x;
            my = wp[1] - P.y;
          }
        } else if (target && !P.flying && P.ki < 30) {
          pad.Space = true;
          return;
        } else if (target && !P.flying && now - lastFly > 2) {
          pressed.KeyF = true;
          lastFly = now;
        }
        if (Math.abs(mx) > 5) {
          pad.KeyA = mx < 0;
          pad.KeyD = mx > 0;
        }
        if (Math.abs(my) > 5) {
          pad.KeyW = my < 0;
          pad.KeyS = my > 0;
        }
      } else if (target) {
        if (P.flying) {
          if (tileAt(P.x, P.y) === T_WATER) {
            pad.KeyA = dx < 0;
            pad.KeyD = dx > 0;
            pad.KeyW = dy < 0;
            pad.KeyS = dy > 0;
          } else if (now - lastFly > 1) {
            pressed.KeyF = true;
            lastFly = now;
          }
          return;
        }
        if (Math.abs(dy) > 14) {
          pad.KeyW = dy < 0;
          pad.KeyS = dy > 0;
        }
        const dot = (dx * P.fx + dy * P.fy) / (d || 1);
        if (meleeOk && dot <= 0.35 && S.faceFix < 2) {
          S.faceFix++;
          const h = Math.abs(dx) > Math.abs(dy);
          if (d < 2) pad.KeyS = true;
          else {
            pad.KeyA = h && dx < 0;
            pad.KeyD = h && dx > 0;
            pad.KeyW = !h && dy < 0;
            pad.KeyS = !h && dy > 0;
          }
          return;
        }
        S.faceFix = 0;
        if (meleeOk) {
          if (now - lastJ > 0.22) {
            pressed.KeyJ = true;
            lastJ = now;
          }
        } else if (P.ki >= 10 && now - lastK > 0.45) {
          pressed.KeyK = true;
          lastK = now;
        } else if (P.ki < 10) {
          pad.Space = true;
        }
      }
      if (!target && !bossTrip && P.ki < P.maxKi * 0.6) pad.Space = true;
      if (
        target &&
        d > 160 &&
        P.ki >= 40 &&
        now - lastK > 1.2 &&
        Math.abs(dy) < 12
      ) {
        pressed.KeyK = true;
        lastK = now;
      }
    };
  });
  const t0 = Date.now();
  let done = false;
  for (let round = 0; round < 760 && !done; round++) {
    await page.evaluate(() => window.__step(600));
    const st = await page.evaluate(() => ({
      state: __G.state,
      saga: __G.saga,
      lvl: __P().lvl,
      t: Math.round(window.__ts / 1000),
      deaths: window.__stats.deaths.length,
      hp: Math.round(__P().hp),
      step: __G.tut ? __G.tut.step : null,
      left: __G.enemies.filter((e) => !e.def.boss).length,
      fly: __P().flying,
      ki: Math.round(__P().ki),
      form: __P().form,
      g: __G.tut ? __G.tut.guarded : null,
      x: Math.round(__P().x),
      y: Math.round(__P().y),
      dlg: !!__G.dialog,
      menu: __G.menu,
    }));
    if (round % 18 === 0) console.log(JSON.stringify(st));
    if (st.state === 'win') {
      done = true;
      console.log('WIN', JSON.stringify(st));
    }
    if (Date.now() - t0 > 560000) {
      console.log('time cap', JSON.stringify(st));
      break;
    }
  }
  const res = await page.evaluate(() => ({
    deaths: window.__stats.deaths,
    sagaTimes: window.__stats.sagaTimes,
    lvl: __P().lvl,
    str: __P().str,
    end: __P().end,
    maxHp: __P().maxHp,
  }));
  console.log('RESULT', JSON.stringify(res));
  console.log('errors', errors);
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})();
