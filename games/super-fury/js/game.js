'use strict';
// ---------- player, chapter start, combat helpers and scenes ----------
let P = newPlayer();
window.__G = G;
window.__P = () => P;

function newPlayer() {
  return {
    x: 0,
    y: 0,
    hp: 100,
    maxHp: 100,
    ki: 50,
    maxKi: 50,
    lvl: 1,
    exp: 0,
    expNext: 40,
    pts: 0,
    str: 5,
    pow: 5,
    end: 5,
    spd: 5,
    form: 0,
    maxForm: 2,
    hero: 'goku',
    fx: 0,
    fy: 1,
    dir: 'down',
    flip: false,
    vx: 0,
    vy: 0,
    attackT: 0,
    attackDur: 0,
    hitDone: true,
    combo: 0,
    comboT: 0,
    dashT: 0,
    dashCd: 0,
    inv: 0,
    stun: 0,
    hurtT: 0,
    kHold: 0,
    kDown: false,
    charging: false,
    flying: false,
    walkT: 0,
    moving: false,
    groundX: 0,
    groundY: 0,
    transformT: 0,
    attackKind: 'melee',
    guarding: false,
    running: false,
    runByStick: false,
    uiMastered: false,
    zeni: 0,
    bag: {},
    equip: {},
    gearHp: 0,
    gearKi: 0,
    train: tracks(null, 0),
    trained: tracks(null, 0),
    alloc: tracks(null, 0),
    trainLeft: tracks(null, TRAIN_CAP),
    got: [],
    playT: 0,
  };
}
function setFacing(e, fx, fy) {
  const l = Math.hypot(fx, fy) || 1;
  e.fx = fx / l;
  e.fy = fy / l;
  if (Math.abs(e.fy) >= Math.abs(e.fx)) e.dir = e.fy > 0 ? 'down' : 'up';
  else {
    e.dir = 'side';
    e.flip = e.fx < 0;
  }
}
function startGame() {
  P = newPlayer();
  applyMastery();
  refreshGear();
  G.kills = 0;
  startSaga(0);
}
function startSaga(i, atBoss) {
  G.saga = i;
  const S = SAGAS[i],
    m = genMap(i);
  setScene();
  G.enemies = [];
  G.projs = [];
  G.parts = [];
  G.texts = [];
  G.drops = [];
  G.bossIdx = 0;
  G.bossReady = false;
  setHero(S.hero || 'goku');
  G.boss = null;
  G.menu = false;
  G.revived = false;
  G.reinforced = false;
  G.midDone = false;
  G.actors = [];
  G.musicOverride = null;
  G.spawn = { x: (m.spawn.x + 0.5) * TS, y: (m.spawn.y + 1) * TS };
  G.bossPt = { x: (m.bossPt.x + 0.5) * TS, y: (m.bossPt.y + 1) * TS };
  P.x = G.spawn.x;
  P.y = G.spawn.y;
  P.vx = P.vy = 0;
  P.stun = 0;
  P.inv = 1;
  P.hurtT = 0;
  P.attackT = 0;
  P.kHold = 0;
  P.charging = false;
  P.flying = false;
  P.transformT = 0;
  setFacing(P, 1, 0);
  const reach = reachable(m.spawn.x, m.spawn.y),
    cells = [...reach]
      .map((k) => ({ x: k % MW, y: (k / MW) | 0 }))
      .filter(
        (c) =>
          Math.hypot(c.x - m.spawn.x, c.y - m.spawn.y) > 7 &&
          Math.hypot(c.x - m.bossPt.x, c.y - m.bossPt.y) > 3,
      );
  for (const type in S.roster)
    for (let k = 0; k < S.roster[type]; k++) {
      const c = cells.splice((m.R() * cells.length) | 0, 1)[0] || m.bossPt;
      G.enemies.push(makeEnemy(type, (c.x + 0.5) * TS, (c.y + 1) * TS));
    }
  G.tut = S.tutorial
    ? {
        step: -1,
        moved: 0,
        lx: P.x,
        ly: P.y,
        guarded: false,
        menu: false,
      }
    : null;
  G.camX = 0;
  G.camY = 0;
  updateCam();
  G.state = 'play';
  if (!G.enemies.length && !S.tutorial) {
    G.bossReady = true;
    G.reinforced = true;
    G.midDone = true;
  }
  if (atBoss) {
    G.enemies = [];
    G.reinforced = true;
    G.bossIdx = atBoss.bossIdx;
    if (G.bossIdx > 0) setHero('goku');
    G.bossReady = true;
    P.x = clamp(G.bossPt.x - 200, TS * 2, (MW - 2) * TS);
    P.y = G.bossPt.y;
    updateCam();
    showMsg('Back to the marker. The boss is waiting.', 3);
  } else
    showDialog(S.intro, () => {
      showMsg(`${S.name} — ${S.place}`, 3);
      if (S.tutorial) tutNext();
    });
  saveGame();
}
function makeEnemy(type, x, y) {
  const d = CAST[type],
    tier = SAGAS[G.saga].tier || 0,
    scale = d.boss ? 2 : 1 + tier * 0.3;
  return {
    def: d,
    spec: d.spec,
    x,
    y,
    hx: x,
    hy: y,
    hp: Math.round(d.hp * scale),
    maxHp: Math.round(d.hp * scale),
    atk: d.atk * (d.boss ? 1 : 1 + tier * 0.12),
    spd: d.spd,
    regen: d.regen || 0,
    fx: -1,
    fy: 0,
    dir: 'side',
    flip: true,
    vx: 0,
    vy: 0,
    state: 'idle',
    timer: rnd(0, 2),
    cd: 1 + Math.random(),
    hurtT: 0,
    walkT: 0,
    moving: false,
    struck: false,
    spT: 0,
    phase: 0,
    moveIdx: 0,
    move: '',
    hidden: false,
    telegraph: false,
    stretch: 0,
    tx: x,
    ty: y,
    aggro: false,
    id: Math.random(),
  };
}
function applyMastery() {
  FORM[5].dodge = P.uiMastered ? 0.65 : 0.5;
  FORM[5].dmg = P.uiMastered ? 3.4 : 3;
}
function spawnBoss() {
  const key = SAGAS[G.saga].bosses[G.bossIdx];
  const b = makeEnemy(key, G.bossPt.x, G.bossPt.y);
  b.aggro = true;
  b.state = 'approach';
  G.boss = b;
  G.enemies.push(b);
  G.bossReady = false;
  if (b.def.survive) G.surviveT = b.def.survive;
  G.drops.push({
    x: clamp(G.bossPt.x - 120, TS * 2, (MW - 2) * TS),
    y: G.bossPt.y + 60,
    t: 90,
  });
  showMsg(`${b.def.name} appears!`, 3);
  sfx('boss');
  G.shake = 8;
  puff(b.x, b.y - 30, b.def.skin);
  if (b.def.unlock && P.maxForm < b.def.unlock) {
    P.maxForm = b.def.unlock;
    P.ki = P.maxKi;
    G.unlockMsg = b.def.unlockMsg;
    G.unlockT = 4;
  }
  if (b.def.upgrade === 'ui' && !P.uiMastered) {
    P.uiMastered = true;
    applyMastery();
    G.unlockMsg = b.def.unlockMsg;
    G.unlockT = 4;
  }
}
function showDialog(lines, after) {
  if (!lines || !lines.length) {
    if (after) after();
    return;
  }
  G.dialog = { lines, i: 0, after };
  if (lines[0][2]) lines[0][2]();
}
function showMsg(m, t = 2.2) {
  G.msg = m;
  G.msgT = t;
}
function addText(x, y, txt, color) {
  G.texts.push({ x, y, txt, color, t: 0.9 });
}
function spark(x, y, color, n = 1) {
  for (let i = 0; i < n; i++)
    G.parts.push({
      x,
      y,
      vx: rnd(-3, 3),
      vy: rnd(-4, 1),
      t: rnd(0.3, 0.6),
      color,
      size: rnd(2, 5),
    });
}
function puff(x, y, color) {
  for (let i = 0; i < 14; i++)
    G.parts.push({
      x,
      y,
      vx: rnd(-2.5, 2.5),
      vy: rnd(-2.5, 2.5),
      t: rnd(0.3, 0.7),
      color,
      size: rnd(3, 7),
    });
}

function meleeDmg() {
  return (
    (8 + stat('str') * 2) *
    FORM[P.form].dmg *
    (P.combo === 2 ? 1.5 : 1) *
    (1 + GEAR.melee)
  );
}
function kiDmg() {
  return (10 + stat('pow') * 2) * FORM[P.form].dmg * (1 + GEAR.blast);
}
function moveSpeed() {
  return (
    (2.2 + stat('spd') * 0.1) *
    FORM[P.form].spd *
    (P.flying ? 1.3 : 1) *
    (1 + GEAR.move)
  );
}

function gainExp(n) {
  n = Math.round(n * (1 + GEAR.exp));
  P.exp += n;
  addText(P.x, P.y - 80, `+${n} EXP`, '#ffe050');
  while (P.exp >= P.expNext) {
    P.exp -= P.expNext;
    P.lvl++;
    P.expNext = Math.round(40 * Math.pow(P.lvl, 1.3));
    P.pts += 4;
    P.maxHp += 12;
    P.maxKi += 6;
    P.hp = P.maxHp;
    P.ki = P.maxKi;
    showMsg(`LEVEL UP! Level ${P.lvl} — press TAB to spend stat points`, 3);
    sfx('levelup');
    puff(P.x, P.y - 30, '#ffe050');
  }
}
function hitPlayer(raw, dx, dy, stun = 0) {
  if (P.inv > 0 || P.dashT > 0) return;
  const l = Math.hypot(dx, dy) || 1;
  dx /= l;
  dy /= l;
  if (FORM[P.form].dodge && Math.random() < FORM[P.form].dodge) {
    P.inv = 0.25;
    addText(P.x, P.y - 80, 'DODGED', '#e0e0ff');
    puff(P.x, P.y - 30, '#d0d0ff');
    moveEnt(P, dx * 24, dy * 24, P.flying);
    beep(1200, 0.06, 'triangle', 0.03);
    return;
  }
  const dmg = Math.max(
    1,
    Math.round((raw * 1.2 - stat('end') * 1.0) * FORM[P.form].def),
  );
  train('end', P.guarding ? 1 : 2);
  if (P.guarding) {
    const g = Math.max(1, Math.round(dmg * 0.25));
    P.hp -= g;
    P.ki = Math.max(0, P.ki - 6);
    P.inv = 0.2;
    P.vx = dx * 2;
    P.vy = dy * 2;
    addText(P.x, P.y - 76, `GUARD -${g}`, '#80c0ff');
    spark(P.x + dx * 14, P.y - 30, '#80d0ff', 6);
    sfx('guard');
    if (G.tut) G.tut.guarded = true;
    G.hitStop = Math.max(G.hitStop, 0.03);
    if (P.hp <= 0) {
      if (G.boss && G.boss.def.survive) {
        P.hp = 1;
        finishSurvive();
        return;
      }
      if (emberRevive()) return;
      P.hp = 0;
      G.state = 'gameover';
      G.dialog = null;
    }
    return;
  }
  G.hitStop = Math.max(G.hitStop, 0.05);
  P.hp -= dmg;
  P.inv = 0.6;
  P.hurtT = 0.3;
  P.vx = dx * 4;
  P.vy = dy * 4;
  P.attackT = 0;
  P.kHold = 0;
  P.charging = false;
  if (stun > 0) {
    P.stun = stun;
    addText(P.x, P.y - 92, 'POISONED!', '#c0ff60');
  }
  addText(P.x, P.y - 76, `-${dmg}`, '#ff6060');
  spark(P.x, P.y - 30, '#ff6060', 6);
  sfx('hurt');
  G.shake = Math.max(G.shake, 4);
  if (P.hp <= 0) {
    if (G.boss && G.boss.def.survive) {
      P.hp = 1;
      finishSurvive();
      return;
    }
    if (emberRevive()) return;
    P.hp = 0;
    G.state = 'gameover';
    G.dialog = null;
    puff(P.x, P.y - 30, '#f08028');
    beep(60, 0.8, 'sawtooth', 0.08);
  }
}
function dmgEnemy(e, dmg, kb, kind) {
  if (e.hidden || e.hp <= 0) return;
  e.aggro = true;
  if (e.state === 'idle') e.state = 'approach';
  if (e.def.meleeImmune && kind === 'melee') {
    addText(e.x, e.y - 80, 'BOUNCED!', '#ffe050');
    P.vx = -P.fx * 5;
    P.vy = -P.fy * 5;
    beep(300, 0.1, 'triangle', 0.04);
    return;
  }
  const crit = Math.random() < GEAR.crit;
  dmg = Math.max(1, Math.round(crit ? dmg * 1.5 : dmg));
  if (!e.def.passive) train(kind === 'ki' ? 'pow' : 'str', 1);
  e.hp -= dmg;
  e.hurtT = 0.2;
  G.hitStop = Math.max(
    G.hitStop,
    kind === 'melee' ? (P.combo === 2 ? 0.07 : 0.035) : 0.03,
  );
  const dx = e.x - P.x,
    dy = e.y - P.y,
    l = Math.hypot(dx, dy) || 1;
  if (!e.def.heavy) {
    e.vx = (kb * dx) / l;
    e.vy = (kb * dy) / l;
  }
  if (!e.def.boss && !e.def.heavy && e.state !== 'special')
    e.state = 'approach';
  addText(
    e.x,
    e.y - 76,
    crit ? `${dmg}!` : `${dmg}`,
    crit ? '#ffd040' : kind === 'ki' ? '#80d0ff' : '#fff',
  );
  spark(e.x, e.y - 34, kind === 'ki' ? '#80d0ff' : '#ffe0a0', 5);
  sfx(kind === 'ki' ? 'kihit' : 'punch');
  if (e.hp <= 0) killEnemy(e);
}
function killEnemy(e) {
  e.hp = 0;
  G.enemies = G.enemies.filter((o) => o !== e);
  G.kills++;
  puff(e.x, e.y - 30, e.def.skin);
  gainExp(e.def.exp);
  const zeni = Math.round(e.def.exp * (1 + GEAR.zeni));
  if (zeni) {
    P.zeni += zeni;
    addText(e.x, e.y - 56, `+${zeni} Z`, '#ffd040');
  }
  if (!e.def.boss && Math.random() < 0.22)
    G.drops.push({ x: e.x, y: e.y, t: 14 });
  const S = SAGAS[G.saga];
  if (e.def.survive) {
    finishSurvive();
    return;
  }
  if (S.tutorial && !e.def.boss) return;
  if (!e.def.boss) {
    const left = G.enemies.filter((o) => !o.def.boss).length;
    if (left === 0) {
      if (S.midTalk && !G.midDone) {
        G.midDone = true;
        showDialog(S.midTalk, () => {
          endScene();
          rosterCleared();
        });
      } else rosterCleared();
    }
    return;
  }
  G.boss = null;
  G.projs = [];
  G.shake = 12;
  beep(160, 0.8, 'triangle', 0.08);
  if (G.bossIdx + 1 < S.bosses.length) {
    G.bossIdx++;
    P.hp = Math.min(P.maxHp, P.hp + Math.round(P.maxHp * 0.75));
    showDialog(S.bossTalk[S.bosses[G.bossIdx]], () => spawnBoss());
  } else if (G.saga === SAGAS.length - 1) {
    G.state = 'finisher';
    G.timer = 0;
  } else {
    G.state = 'clear';
    G.timer = 3;
  }
}
function sceneSpot() {
  // nearest walkable tile to two tiles above the player, kept far enough from the walls for the whole group
  const ptx = Math.floor(P.x / TS),
    pty = Math.floor((P.y - 6) / TS),
    want = { x: Math.min(Math.max(ptx, 3), MW - 5), y: pty - 2 },
    c =
      [...reachable(ptx, pty)]
        .map((k) => ({ x: k % MW, y: (k / MW) | 0 }))
        .filter(
          (c) => c.x >= 3 && c.x <= MW - 5 && (c.x !== ptx || c.y !== pty),
        )
        .sort(
          (a, b) =>
            Math.hypot(a.x - want.x, a.y - want.y) -
            Math.hypot(b.x - want.x, b.y - want.y),
        )[0] || want;
  return { x: (c.x + 0.5) * TS, y: (c.y + 1) * TS };
}
function actor(type, x, y, o) {
  const a = Object.assign(
    makeEnemy(type, x, y),
    { aggro: false, state: 'idle', moving: false },
    o,
  );
  a.maxHp = a.maxHp || 1;
  a.hp = a.maxHp;
  G.actors.push(a);
  return a;
}
function danceScene(step) {
  if (step === 0) {
    const s = sceneSpot();
    G.actors = [];
    actor('vegeta', s.x, s.y, {
      sheet: 'vegetabase',
      dir: 'side',
      flip: false,
      role: 'dancer',
    });
    actor('beerus', s.x + 96, s.y + 4, {
      dir: 'side',
      flip: true,
      role: 'watcher',
    });
    actor('bulma', s.x - 84, s.y + 8, { dir: 'side', flip: false });
    actor('whis', s.x + 150, s.y + 12, { dir: 'side', flip: true });
    setFacing(P, s.x - P.x, s.y - P.y);
  } else if (step === 1) {
    for (const a of G.actors) if (a.role === 'dancer') a.anim = 'dance';
    G.musicOverride = 'dance';
  } else if (step === 2) {
    for (const a of G.actors) if (a.role === 'watcher') a.anim = 'puzzled';
  }
}
function dialogSheet(who) {
  const c = CAST[who],
    sk = who === 'gohan' && P.hero === 'gohan' ? heroSheet() : c && c.sheet;
  return sk && sheetAtlas[sk] ? sk : null;
}
function friezaScene(step) {
  const fz = G.actors.find((a) => a.def.survive);
  if (step === 0 && fz) {
    fz.state = 'special';
    fz.move = 'volley';
    fz.telegraph = true;
    setFacing(fz, P.x - fz.x, P.y - fz.y);
    G.shake = 6;
    sfx('boss');
  } else if (step === 1) {
    if (fz) fz.telegraph = false;
    G.shake = 16;
    puff(P.x, P.y - 30, '#a0ffa0');
    spark(P.x, P.y - 40, '#ffffff', 12);
    sfx('kame');
    P.hp = 1;
  } else if (step === 2) {
    // Frieza backs off, Vegeta lands between him and Goku, Gohan is down behind them
    const side = fz && fz.x < P.x ? -1 : 1;
    if (fz) {
      fz.state = 'idle';
      fz.x = clamp(
        P.x + side * Math.max(Math.abs(fz.x - P.x), 150),
        TS * 2,
        (MW - 2) * TS,
      );
      setFacing(fz, P.x - fz.x, P.y - fz.y);
    }
    actor('gohan', P.x - side * 50, P.y + 6, {
      sheet: 'gohan',
      anim: 'lying',
      dir: 'side',
      flip: false,
    });
    actor('vegeta', P.x + side * 48, P.y - 10, {
      sheet: 'vegetabase',
      dir: 'side',
      flip: side < 0,
    });
    setHero('goku');
    setFacing(P, side, 0);
    P.hp = P.maxHp;
    P.ki = P.maxKi;
    P.inv = 2;
    puff(P.x, P.y - 30, '#ffffff');
    sfx('senzu');
    showMsg('Goku and Vegeta arrive!', 2.5);
  }
}
function endScene() {
  G.actors = [];
  G.musicOverride = null;
}
function updateActors(dt) {
  for (const a of G.actors || []) {
    a.cueT = (a.cueT || 0) + dt;
    if (a.anim === 'dance' && a.cueT > 0.3) {
      a.cueT = 0;
      addText(a.x + Math.random() * 48 - 24, a.y - 72, '♪', '#ffe050');
    }
    if (a.anim === 'puzzled' && a.cueT > 1.2) {
      a.cueT = 0;
      addText(a.x, a.y - 86, Math.random() < 0.5 ? '?' : '...', '#ffffff');
    }
  }
}
function rosterCleared() {
  const S = SAGAS[G.saga];
  if (S.reinforce && !G.reinforced) {
    G.reinforced = true;
    const ptx = Math.floor((P.flying ? P.groundX : P.x) / TS),
      pty = Math.floor(((P.flying ? P.groundY : P.y) - 6) / TS),
      cells = [...reachable(ptx, pty)]
        .map((k) => ({ x: k % MW, y: (k / MW) | 0 }))
        .filter((c) => {
          const dd = Math.hypot(c.x - ptx, c.y - pty);
          return dd > 7 && dd < 11;
        });
    for (const type in S.reinforce)
      for (let k = 0; k < S.reinforce[type]; k++) {
        const c = cells.length
          ? cells[Math.floor(Math.random() * cells.length)]
          : null;
        const x = c ? (c.x + 0.5) * TS : G.spawn.x,
          y = c ? (c.y + 1) * TS : G.spawn.y;
        const en = makeEnemy(type, x, y);
        en.aggroHold = 6;
        en.aggro = true;
        en.state = 'approach';
        G.enemies.push(en);
      }
    showMsg('Reinforcements are closing in!', 3);
    sfx('boss');
    return;
  }
  if (!G.boss && !G.bossReady && G.bossIdx === 0) {
    G.bossReady = true;
    showMsg('Area cleared! Head to the glowing marker.', 3.5);
  }
}
function eAtk(e) {
  return e.atk * (e.def.growing ? 1 + (1 - e.hp / e.maxHp) : 1);
}
function fireAt(e, tx, ty, o) {
  const sx = e.x,
    sy = e.y,
    dx = tx - sx,
    dy = ty - sy,
    len = Math.hypot(dx, dy) || 1;
  const ang = o.ang || 0,
    c = Math.cos(ang),
    s = Math.sin(ang),
    vx = ((dx * c - dy * s) / len) * o.spd,
    vy = ((dx * s + dy * c) / len) * o.spd;
  G.projs.push({
    x: sx + vx * 3,
    y: sy + vy * 3,
    vx,
    vy,
    r: o.r,
    dmg: o.dmg,
    color: o.color,
    owner: 'e',
    stun: o.stun || 0,
    life: 4,
  });
}
