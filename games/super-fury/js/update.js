'use strict';
// ---------- update ----------
function updatePlayer(dt) {
  const f = dt * 60;
  P.walkT += dt;
  P.moving = false;
  P.guarding = false;
  if (P.inv > 0) P.inv -= dt;
  if (P.hurtT > 0) P.hurtT -= dt;
  if (P.dashCd > 0) P.dashCd -= dt;
  if (P.comboT > 0) P.comboT -= dt;
  else P.combo = 0;
  if (GEAR.regen && P.hp > 0) P.hp = Math.min(P.maxHp, P.hp + GEAR.regen * dt);
  moveEnt(P, P.vx * f, P.vy * f, P.flying);
  P.vx *= Math.pow(0.8, f);
  P.vy *= Math.pow(0.8, f);
  if (P.form > 0) {
    P.ki -= FORM[P.form].drain * dt;
    if (P.ki <= 0) {
      P.ki = 0;
      P.form = 0;
      showMsg('Out of ki — reverted to base form');
    }
  }
  if (P.flying) {
    P.ki -= 4 * dt;
    if (P.ki <= 0) {
      P.ki = 0;
      land();
    }
  }
  if (!P.flying && tileAt(P.x, P.y) !== T_WATER) {
    P.groundX = P.x;
    P.groundY = P.y;
  }
  if (P.stun > 0) {
    P.stun -= dt;
    return;
  }
  if (P.transformT > 0) {
    P.transformT -= dt;
    P.dashT = 0;
    P.inv = Math.max(P.inv, 0.1);
    if (Math.random() < 0.5)
      spark(P.x + rnd(-20, 20), P.y - rnd(0, 60), FORM[P.form].hair);
    return;
  }
  if (pressed.KeyT) {
    const next = P.form + 1 > heroMaxForm() ? 0 : P.form + 1;
    if (next === 0) {
      P.form = 0;
      showMsg('Powered down');
    } else if (P.ki >= 20) {
      P.form = next;
      P.transformT = 0.9;
      showMsg(FORM[next].name + '!', 1.5);
      sfx('transform');
      G.shake = 6;
      puff(P.x, P.y - 30, FORM[next].hair);
    } else showMsg('Not enough ki to transform (need 20)');
  }
  if (pressed.KeyF) {
    if (P.flying) land();
    else if (P.ki >= 5) {
      P.flying = true;
      showMsg('Flying — crosses water, drains ki', 1.5);
      beep(500, 0.15, 'triangle', 0.03);
    } else showMsg('Not enough ki to fly');
  }
  P.guarding =
    !!keys.ShiftLeft && !P.flying && P.ki > 0 && P.attackT <= 0 && P.dashT <= 0;
  if (P.guarding) {
    P.ki = Math.max(0, P.ki - 4 * dt);
    P.kHold = 0;
    P.kDown = false;
    P.charging = false;
    return;
  }
  if (P.dashT > 0) {
    P.dashT -= dt;
    moveEnt(P, P.fx * 9 * f, P.fy * 9 * f, P.flying);
    if (Math.random() < 0.8)
      spark(
        P.x - P.fx * 10,
        P.y - rnd(5, 40),
        P.form > 0 ? FORM[P.form].hair : '#fff',
      );
  } else if (P.attackT > 0) {
    P.attackT -= dt;
    if (!P.hitDone && P.attackT < P.attackDur - 0.08) {
      P.hitDone = true;
      let hit = false;
      for (const e of G.enemies) {
        const dx = e.x - P.x,
          dy = e.y - P.y,
          d = Math.hypot(dx, dy);
        if (
          !e.hidden &&
          d < 38 + e.spec.scale * 14 &&
          (dx * P.fx + dy * P.fy) / (d || 1) > 0.3
        ) {
          hit = true;
          dmgEnemy(e, meleeDmg(), P.combo === 2 ? 8 : 3, 'melee');
        }
      }
      if (!hit) beep(180, 0.05, 'square', 0.015);
    }
  } else {
    const kame = P.kHold > 0.25;
    P.charging = !!keys.Space && !kame && !P.flying;
    if (P.charging) {
      P.ki = Math.min(P.maxKi, P.ki + 28 * (1 + GEAR.charge) * dt);
      if (Math.random() < 0.6)
        G.parts.push({
          x: P.x + rnd(-16, 16),
          y: P.y - rnd(0, 10),
          vx: 0,
          vy: -rnd(2, 4),
          t: 0.4,
          color: P.form > 0 ? FORM[P.form].hair : '#80c0ff',
          size: 3,
        });
    } else if (!kame) {
      const mx =
        (keys.KeyD || keys.ArrowRight ? 1 : 0) -
        (keys.KeyA || keys.ArrowLeft ? 1 : 0);
      const my =
        (keys.KeyS || keys.ArrowDown ? 1 : 0) -
        (keys.KeyW || keys.ArrowUp ? 1 : 0);
      for (const c of DIR_KEYS)
        if (pressed[c]) {
          if (G.t - (dirTapAt[c] || -9) < 0.28) P.running = true;
          dirTapAt[c] = G.t;
        }
      if (!mx && !my) P.running = false;
      if (keys.RunStick) {
        P.running = true;
        P.runByStick = true;
      } else if (P.runByStick) {
        P.running = false;
        P.runByStick = false;
      }
      if (mx || my) {
        P.moving = true;
        setFacing(P, mx, my);
        const sp = moveSpeed() * (P.running ? 1.6 : 1) * f;
        moveEnt(P, P.fx * sp, P.fy * sp, P.flying);
        if (P.running && !P.flying && Math.random() < 0.4)
          G.parts.push({
            x: P.x - P.fx * 8 + rnd(-6, 6),
            y: P.y - rnd(0, 4),
            vx: -P.fx * 1.2,
            vy: -0.6,
            t: 0.35,
            color: '#d8c8a8',
            size: rnd(2, 4),
          });
      }
      if (pressed.KeyL && P.dashCd <= 0) {
        P.dashT = 0.18;
        P.dashCd = 0.6 * (1 + GEAR.dash);
        if (
          G.enemies.some(
            (e) =>
              e.aggro &&
              !e.def.passive &&
              Math.hypot(e.x - P.x, e.y - P.y) < 260,
          )
        )
          train('spd', 1);
        sfx('dash');
      }
      if (pressed.KeyJ) {
        if (P.flying) showMsg('Land first to use melee (F)', 1.2);
        else {
          P.combo = P.comboT > 0 ? (P.combo + 1) % 3 : 0;
          P.comboT = 0.6;
          P.attackDur =
            (Math.max(0.16, 0.3 - stat('spd') * 0.004) *
              (P.combo === 2 ? 1.3 : 1)) /
            (1 + GEAR.haste);
          P.attackT = P.attackDur;
          P.attackKind = 'melee';
          P.hitDone = false;
        }
      }
    }
    if (keys.KeyK && (P.kDown || pressed.KeyK)) {
      P.kDown = true;
      P.kHold += dt;
      if (kame && Math.random() < 0.7)
        G.parts.push({
          x: P.x + P.fx * 24 + rnd(-6, 6),
          y: P.y - 26 + P.fy * 10 + rnd(-8, 8),
          vx: 0,
          vy: 0,
          t: 0.15,
          color: '#80d0ff',
          size: rnd(2, 6),
        });
      if (P.kHold > 0.6 && Math.random() < 0.3)
        spark(P.x + P.fx * 24, P.y - 26, '#fff');
    } else if (P.kDown || pressed.KeyK) {
      P.kDown = false;
      const [ax, ay] = aimVec();
      if (P.kHold >= 0.6 && P.ki < kiCost(40))
        showMsg(`Not enough ki for a Kamehameha (need ${kiCost(40)})`, 1.5);
      if (P.kHold >= 0.6 && P.ki >= kiCost(40)) {
        P.ki -= kiCost(40);
        G.projs.push({
          x: P.x + ax * 20,
          y: P.y - 10 + ay * 10,
          ox: P.x + ax * 20,
          oy: P.y - 10 + ay * 10,
          vx: ax * 6.5,
          vy: ay * 6.5,
          r: 18,
          dmg: (40 + stat('pow') * 6) * FORM[P.form].dmg * (1 + GEAR.blast),
          color: '#60c0ff',
          owner: 'p',
          pierce: true,
          beam: true,
          hit: new Set(),
          life: 3,
        });
        showMsg('KA-ME-HA-ME-HAAA!', 1.2);
        sfx('kame');
        G.shake = 8;
        P.attackT = 0.35;
        P.attackDur = 0.35;
        P.attackKind = 'kame';
        P.hitDone = true;
      } else if (P.ki >= kiCost(10)) {
        P.ki -= kiCost(10);
        G.projs.push({
          x: P.x + ax * 20,
          y: P.y - 8 + ay * 8,
          vx: ax * 8,
          vy: ay * 8,
          r: 7,
          dmg: kiDmg(),
          color: '#ffe050',
          owner: 'p',
          life: 2,
        });
        sfx('ki');
        P.attackT = 0.16;
        P.attackDur = 0.16;
        P.attackKind = 'ki';
        P.hitDone = true;
      } else showMsg('Not enough ki — hold SPACE to charge');
      P.kHold = 0;
    }
  }
}
function land() {
  P.flying = false;
  if (tileAt(P.x, P.y) === T_WATER || !boxFree(P.x, P.y, false)) {
    P.x = P.groundX;
    P.y = P.groundY;
    puff(P.x, P.y - 20, '#fff');
  }
}

function updateEnemy(e, dt) {
  const f = dt * 60;
  if (e.hurtT > 0) e.hurtT -= dt;
  moveEnt(e, e.vx * f, e.vy * f, false);
  e.vx *= Math.pow(0.85, f);
  e.vy *= Math.pow(0.85, f);
  if (e.regen) e.hp = Math.min(e.maxHp, e.hp + e.regen * dt);
  e.timer -= dt;
  e.cd -= dt;
  if (e.aggroHold > 0) e.aggroHold -= dt;
  e.walkT += dt;
  e.moving = false;
  const dx = P.x - e.x,
    dy = P.y - e.y,
    d = Math.hypot(dx, dy) || 1;
  if (e.state !== 'strike' && e.state !== 'special' && e.state !== 'idle')
    setFacing(e, dx, dy);
  const walk = (tx, ty, sp) => {
    const vx = tx - e.x,
      vy = ty - e.y,
      l = Math.hypot(vx, vy) || 1;
    e.moving = true;
    if (moveEnt(e, (vx / l) * sp * f, (vy / l) * sp * f, false)) return;
    // blocked: slide along the obstacle, keeping one side for a while before trying the other
    e.slideT = (e.slideT || 0) - dt;
    if (e.slideT <= 0) {
      e.slide = e.slide === 1 ? -1 : 1;
      e.slideT = 0.7;
    }
    if (
      !moveEnt(
        e,
        (-vy / l) * sp * f * e.slide,
        (vx / l) * sp * f * e.slide,
        false,
      )
    )
      e.slideT = 0;
  };
  if (e.def.passive) {
    e.moving = false;
    e.state = 'idle';
    return;
  }
  switch (e.state) {
    case 'idle': {
      if (d < 230 || e.aggro) {
        e.aggro = true;
        e.state = 'approach';
        break;
      }
      if (e.timer <= 0) {
        e.timer = rnd(1.5, 3.5);
        e.tx = e.hx + rnd(-80, 80);
        e.ty = e.hy + rnd(-60, 60);
      }
      if (Math.hypot(e.tx - e.x, e.ty - e.y) > 6) {
        setFacing(e, e.tx - e.x, e.ty - e.y);
        walk(e.tx, e.ty, e.spd * 0.45);
      }
      break;
    }
    case 'approach': {
      if (d > 620 && !e.def.boss && !(e.aggroHold > 0)) {
        e.aggro = false;
        e.state = 'idle';
        break;
      }
      if (e.def.moves && e.cd <= 0 && d < 420) {
        startSpecial(e);
        break;
      }
      const ranged = e.def.ai === 'ranged',
        want = ranged ? 170 : e.def.reach - 8;
      if (d > want) walk(P.x, P.y, e.spd);
      else if (ranged && d < want - 50) walk(e.x - dx, e.y - dy, e.spd);
      if (ranged) {
        if (e.cd <= 0 && d < 320) {
          e.state = 'windup';
          e.timer = 0.5;
          e.cd = 2.2;
        }
      } else if (d <= e.def.reach + 4 && e.cd <= 0) {
        e.state = 'windup';
        e.timer = 0.45;
        e.cd = 1.1 + Math.random() * 0.5;
      }
      break;
    }
    case 'windup':
      if (e.timer <= 0) {
        e.state = 'strike';
        e.timer = 0.25;
        e.struck = false;
      }
      break;
    case 'strike':
      if (!e.struck) {
        e.struck = true;
        if (e.def.ai === 'ranged') {
          fireAt(e, P.x, P.y, {
            spd: 4.5,
            dmg: eAtk(e),
            r: 6,
            color: '#c060ff',
          });
          beep(300, 0.1, 'square', 0.03);
        } else if (d <= e.def.reach + 12 && (dx * e.fx + dy * e.fy) / d > 0)
          hitPlayer(eAtk(e), dx, dy);
      }
      if (e.timer <= 0) e.state = 'approach';
      break;
    case 'special':
      updateSpecial(e, dt);
      break;
  }
}
function startSpecial(e) {
  e.state = 'special';
  e.cd = e.def.cd + Math.random();
  e.spT = 0;
  e.phase = 0;
  e.struck = false;
  e.telegraph = false;
  e.move = e.def.moves[e.moveIdx++ % e.def.moves.length];
}
function updateSpecial(e, dt) {
  const f = dt * 60;
  e.spT += dt;
  const dx = P.x - e.x,
    dy = P.y - e.y,
    d = Math.hypot(dx, dy) || 1;
  const done = () => {
    e.state = 'approach';
    e.telegraph = false;
    e.stretch = 0;
    e.hidden = false;
  };
  switch (e.move) {
    case 'charge': {
      const v = e.def.chargeSpd || 9;
      if (e.spT < 0.5) {
        e.telegraph = true;
        setFacing(e, dx, dy);
      } else if (e.spT < 1.0) {
        e.telegraph = false;
        e.moving = true;
        moveEnt(e, e.fx * v * f, e.fy * v * f, false);
        if (!e.struck && d < 30) {
          e.struck = true;
          hitPlayer(eAtk(e) * 1.25, dx, dy);
          G.shake = 6;
        }
      } else done();
      break;
    }
    case 'reach': {
      if (e.spT < 0.6) {
        e.telegraph = true;
        setFacing(e, dx, dy);
      } else if (e.phase === 0) {
        e.phase = 1;
        e.telegraph = false;
        e.stretch = 1;
        if (d < 140 && (dx * e.fx + dy * e.fy) / d > 0.6)
          hitPlayer(eAtk(e) * 1.3, dx, dy);
        beep(120, 0.2, 'square', 0.04);
      } else if (e.spT > 1.0) done();
      break;
    }
    case 'stunShot':
    case 'spread': {
      if (e.spT < 0.5) {
        e.telegraph = true;
        setFacing(e, dx, dy);
      } else if (e.phase === 0) {
        e.phase = 1;
        e.telegraph = false;
        if (e.move === 'stunShot') {
          fireAt(e, P.x, P.y, {
            spd: 3.6,
            dmg: eAtk(e) * 0.6,
            r: 7,
            color: '#c0ff60',
            stun: 1.4,
          });
          beep(200, 0.2, 'square', 0.04);
        } else {
          for (let a = -1; a <= 1; a++)
            fireAt(e, P.x, P.y, {
              spd: 5,
              dmg: eAtk(e) * 0.9,
              r: 7,
              color: '#ff6020',
              ang: a * 0.4,
            });
          beep(150, 0.3, 'sawtooth', 0.05);
        }
      } else if (e.spT > 0.9) done();
      break;
    }
    case 'teleportStrike': {
      if (e.phase === 0) {
        e.phase = 1;
        e.hidden = true;
        puff(e.x, e.y - 30, e.def.skin);
      } else if (e.phase === 1 && e.spT > 0.4) {
        e.phase = 2;
        e.hidden = false;
        let nx = P.x - P.fx * 44,
          ny = P.y - P.fy * 44;
        if (!boxFree(nx, ny, false)) {
          nx = P.x + P.fx * 44;
          ny = P.y + P.fy * 44;
        }
        if (!boxFree(nx, ny, false)) {
          nx = P.x;
          ny = P.y;
        }
        e.x = nx;
        e.y = ny;
        setFacing(e, P.x - e.x || P.fx, P.y - e.y || P.fy);
        puff(e.x, e.y - 30, e.def.skin);
        e.telegraph = true;
      } else if (e.phase === 2 && e.spT > 0.75) {
        e.phase = 3;
        e.telegraph = false;
        if (d < e.def.reach + 20) hitPlayer(eAtk(e) * 1.2, dx, dy);
        beep(180, 0.15, 'square', 0.04);
      } else if (e.spT > 1.0) done();
      break;
    }
    case 'volley': {
      if (e.spT < 0.4) {
        e.telegraph = true;
        setFacing(e, dx, dy);
      } else {
        e.telegraph = false;
        const n = Math.floor((e.spT - 0.4) / 0.18) + 1;
        if (n > e.phase && e.phase < 3) {
          e.phase++;
          fireAt(e, P.x, P.y, {
            spd: 5.5,
            dmg: eAtk(e) * 0.7,
            r: 6,
            color: '#ff40c0',
          });
          beep(400, 0.08, 'square', 0.03);
        }
        if (e.spT > 1.2) done();
      }
      break;
    }
    case 'bigShot': {
      if (e.spT < 0.9) {
        e.telegraph = true;
        setFacing(e, dx, dy);
        if (Math.random() < 0.5)
          spark(e.x + rnd(-30, 30), e.y - rnd(10, 80), '#ff80ff');
      } else if (e.phase === 0) {
        e.phase = 1;
        e.telegraph = false;
        fireAt(e, P.x, P.y, {
          spd: 3.5,
          dmg: eAtk(e) * 1.6,
          r: 22,
          color: '#ff40ff',
        });
        beep(80, 0.5, 'sawtooth', 0.1);
        G.shake = 8;
      } else if (e.spT > 1.3) done();
      break;
    }
    default:
      done();
  }
}
function updateProjs(dt) {
  const f = dt * 60;
  for (const p of G.projs) {
    p.x += p.vx * f;
    p.y += p.vy * f;
    p.life -= dt;
    const t = tileAt(p.x, p.y);
    if (t === T_SOLID || t === T_WALL) {
      p.life = 0;
      spark(p.x, p.y - 20, p.color, 4);
      continue;
    }
    if (p.owner === 'p') {
      for (const e of G.enemies) {
        if (e.hidden || e.hp <= 0 || (p.pierce && p.hit.has(e.id))) continue;
        let hx = p.x,
          hy = p.y;
        if (p.beam) {
          const sx = p.x - p.ox,
            sy = p.y - p.oy,
            l2 = sx * sx + sy * sy || 1,
            t = clamp(((e.x - p.ox) * sx + (e.y - p.oy) * sy) / l2, 0, 1);
          hx = p.ox + sx * t;
          hy = p.oy + sy * t;
        }
        if (
          Math.abs(e.x - hx) < p.r + e.spec.scale * 14 &&
          Math.abs(e.y - hy) < p.r + 18
        ) {
          dmgEnemy(e, p.dmg, p.beam ? 10 : 2, 'ki');
          if (p.pierce) p.hit.add(e.id);
          else {
            p.life = 0;
            break;
          }
        }
      }
      if (p.beam)
        for (const q of G.projs)
          if (
            q.owner === 'e' &&
            Math.hypot(q.x - p.x, q.y - p.y) < p.r + q.r + 10
          ) {
            q.life = 0;
            spark(q.x, q.y - 20, q.color, 4);
          }
    } else if (
      Math.abs(P.x - p.x) < p.r + 12 &&
      Math.abs(P.y - p.y) < p.r + 16
    ) {
      if (P.inv <= 0 && P.dashT <= 0) {
        hitPlayer(p.dmg, p.vx, p.vy, p.stun);
        p.life = 0;
      }
    }
  }
  G.projs = G.projs.filter((p) => p.life > 0);
}
function updateMisc(dt) {
  const f = dt * 60;
  if (G.msgT > 0) G.msgT -= dt;
  if (G.unlockT > 0) G.unlockT -= dt;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - 20 * dt);
  for (const p of G.parts) {
    p.x += p.vx * f;
    p.y += p.vy * f;
    p.t -= dt;
  }
  G.parts = G.parts.filter((p) => p.t > 0);
  for (const t of G.texts) {
    t.y -= 30 * dt;
    t.t -= dt;
  }
  G.texts = G.texts.filter((t) => t.t > 0);
  for (const d of G.drops) {
    d.t -= dt;
    if (
      G.state === 'play' &&
      !G.dialog &&
      Math.hypot(d.x - P.x, d.y - P.y) < 24
    ) {
      d.t = 0;
      P.hp = Math.min(P.maxHp, P.hp + Math.round(P.maxHp * 0.5));
      P.ki = Math.min(P.maxKi, P.ki + Math.round(P.maxKi * 0.5));
      addText(P.x, P.y - 80, 'SENZU BEAN!', '#80ff80');
      sfx('senzu');
    }
  }
  G.drops = G.drops.filter((d) => d.t > 0);
}
function updateCam() {
  G.camX = clamp(P.x - W / 2, 0, MW * TS - W);
  G.camY = clamp(P.y - H / 2 - 20, 0, MH * TS - H);
}
function update(dt) {
  switch (G.state) {
    case 'title':
      if (PICK.open) handlePicker();
      else if (pressed.Enter || pressed.KeyC) {
        if (latestSave() >= 0) openPicker(1);
        else if (pressed.Enter) newGame(0);
      } else if (pressed.KeyM) toggleMusic();
      break;
    case 'play':
      if (G.dialog) {
        updateMisc(dt);
        updateActors(dt);
        if (pressed.Enter || pressed.KeyJ || pressed.KeyK || pressed.Space) {
          G.dialog.i++;
          beep(700, 0.04, 'square', 0.02);
          if (G.dialog.i >= G.dialog.lines.length) {
            const a = G.dialog.after;
            G.dialog = null;
            if (a) a();
          } else if (G.dialog.lines[G.dialog.i][2])
            G.dialog.lines[G.dialog.i][2]();
        }
        break;
      }
      if (pressed.Escape) {
        if (G.menu) G.menu = false;
        else G.paused = !G.paused;
      }
      if (G.paused) {
        if (pressed.Enter) G.paused = false;
        if (pressed.KeyM) toggleMusic();
        if (pressed.KeyN) toggleSfx();
        if (pressed.KeyQ) {
          saveGame();
          G.paused = false;
          G.state = 'title';
        }
        break;
      }
      if (pressed.Tab) {
        G.menu = !G.menu;
        if (G.menu && G.tut) G.tut.menu = true;
        if (G.menu) {
          Object.assign(MENU, {
            tab: 0,
            row: 0,
            pick: -1,
            note: G.newGear ? `New: ${G.newGear} (see EQUIPMENT)` : '',
          });
          G.newGear = null;
        }
      }
      if (G.menu) {
        handleMenu();
        break;
      }
      updatePlayer(dt);
      for (const e of G.enemies) updateEnemy(e, dt);
      updateProjs(dt);
      updateMisc(dt);
      tutUpdate();
      updateActors(dt);
      if (G.boss && G.boss.def.survive) {
        G.surviveT -= dt;
        if (G.surviveT <= 0) finishSurvive();
      }
      if (
        G.state === 'play' &&
        G.bossReady &&
        Math.hypot(P.x - G.bossPt.x, P.y - G.bossPt.y) < 200
      ) {
        G.bossReady = false;
        const S = SAGAS[G.saga];
        showDialog(S.bossTalk[S.bosses[G.bossIdx]], () => spawnBoss());
      }
      updateCam();
      break;
    case 'clear':
      updateMisc(dt);
      G.timer -= dt;
      if (G.timer <= 0) {
        G.state = 'play';
        grantReward(G.saga);
        const rw = SAGAS[G.saga].reward;
        if (rw && rw.maxKi) P.maxKi += rw.maxKi;
        showDialog(
          rw ? [...SAGAS[G.saga].outro, [rw.by, rw.msg]] : SAGAS[G.saga].outro,
          () => {
            P.hp = P.maxHp;
            P.ki = P.maxKi;
            P.trainLeft = tracks(null, TRAIN_CAP);
            startSaga(G.saga + 1);
          },
        );
      }
      break;
    case 'finisher':
      updateMisc(dt);
      G.timer += dt;
      if (G.timer > 4) {
        G.state = 'win';
        grantReward(G.saga);
        saveGame();
      }
      break;
    case 'gameover':
      updateMisc(dt);
      if (pressed.KeyR) {
        P.hp = P.maxHp;
        P.ki = P.maxKi;
        P.form = 0;
        startSaga(G.saga);
      } else if (pressed.Enter) {
        P.hp = P.maxHp;
        P.ki = P.maxKi;
        P.form = 0;
        startSaga(
          G.saga,
          G.boss || G.bossIdx > 0 || G.bossReady
            ? { bossIdx: G.bossIdx }
            : null,
        );
      }
      break;
    case 'win':
      if (pressed.Enter) G.state = 'title';
      break;
  }
}
