'use strict';
// ---------- prologue tutorial ----------
const TUT = [
  {
    text: 'Move with WASD or the arrow keys. Double-tap a direction to run.',
    done: () => G.tut.moved > 220,
  },
  {
    text: 'Punch with J. Break the three training targets.',
    setup: () => {
      tutSpawn('target', 6, 10);
      tutSpawn('target', 7, 8);
      tutSpawn('target', 5, 7);
    },
    done: () => !tutLeft(),
  },
  {
    text: 'Fire ki blasts with K. Hold Space to recharge ki. The targets on the island are out of reach.',
    setup: () => {
      P.ki = P.maxKi;
      tutSpawn('target', 9, 4);
      tutSpawn('target', 10, 5);
    },
    done: () => !tutLeft(),
  },
  {
    text: 'Hold K for a moment and release for a Kamehameha. It costs 40 ki, so charge up first. Break the sturdy target.',
    setup: () => {
      P.ki = P.maxKi;
      tutSpawn('targetbig', 10, 4);
    },
    done: () => !tutLeft(),
  },
  {
    text: "Hold Shift to guard. Block the sparring phantom's attack, then beat it.",
    setup: () => {
      P.ki = P.maxKi;
      const e = tutSpawnNear('sparring');
      e.aggro = true;
      e.state = 'approach';
    },
    done: () => G.tut.guarded && !tutLeft(),
    redo: () => !G.tut.guarded && !tutLeft(),
  },
  {
    text: 'Press T to become a Super Saiyan. Forms drain ki; press T again to power down.',
    setup: () => {
      P.ki = P.maxKi;
    },
    done: () => P.form > 0,
  },
  {
    text: 'Press F to fly. Flying crosses water but drains ki. Fly out over the pond.',
    setup: () => {
      P.ki = P.maxKi;
    },
    done: () => P.flying && tileAt(P.x, P.y) === T_WATER,
  },
  {
    text: 'Press Tab to open your stats. Each level gives points for Strength, Power, Endurance and Speed.',
    setup: () => {
      P.pts = Math.max(P.pts, 2);
    },
    done: () => G.tut.menu,
  },
];
const tutLeft = () => G.enemies.filter((e) => !e.def.boss).length;
function tutSpawn(type, tx, ty) {
  const e = makeEnemy(type, (tx + 0.5) * TS, (ty + 1) * TS);
  G.enemies.push(e);
  return e;
}
function tutSpawnNear(type) {
  const ptx = Math.floor((P.flying ? P.groundX : P.x) / TS),
    pty = Math.floor(((P.flying ? P.groundY : P.y) - 6) / TS),
    cells = [...reachable(ptx, pty)]
      .map((k) => ({ x: k % MW, y: (k / MW) | 0 }))
      .filter((c) => {
        const dd = Math.hypot(c.x - ptx, c.y - pty);
        return dd >= 2 && dd <= 4;
      }),
    c = cells.length
      ? cells[Math.floor(Math.random() * cells.length)]
      : { x: 9, y: 11 };
  return tutSpawn(type, c.x, c.y);
}
function tutNext() {
  G.tut.step++;
  const st = TUT[G.tut.step];
  if (st) {
    if (st.setup) st.setup();
    sfx('senzu');
  } else {
    G.tut.step = TUT.length;
    showDialog(SAGAS[G.saga].tutDone, () => {
      G.bossReady = true;
      showMsg('Go to the glowing marker.', 4);
    });
  }
}
function tutUpdate() {
  const T = G.tut;
  if (!T || T.step < 0 || T.step >= TUT.length) return;
  T.moved += Math.hypot(P.x - T.lx, P.y - T.ly);
  T.lx = P.x;
  T.ly = P.y;
  const L = TUT[T.step];
  if (L.done()) {
    showMsg('Nice!', 1);
    tutNext();
  } else if (L.redo && L.redo()) {
    L.setup();
    showMsg('Block one attack with Shift before you finish it.', 3);
  }
}
// a scripted fight the player only has to survive
function finishSurvive() {
  const S = SAGAS[G.saga],
    b = G.boss;
  if (b) actor(S.bosses[G.bossIdx], b.x, b.y, { dir: b.dir, flip: b.flip });
  G.enemies = [];
  G.boss = null;
  G.projs = [];
  G.hitStop = 0;
  P.inv = 3;
  P.hp = Math.max(P.hp, Math.round(P.maxHp * 0.3));
  showDialog(S.surviveTalk, () => {
    if (G.bossIdx + 1 < S.bosses.length) {
      G.bossIdx++;
      showDialog(S.bossTalk[S.bosses[G.bossIdx]], () => {
        endScene();
        spawnBoss();
      });
    } else {
      endScene();
      G.state = 'clear';
      G.timer = 2.5;
    }
  });
}
const THEME = {
  kingkai: {
    ground: '#78c850',
    alt: '#60b040',
    solid: '#8a6a4a',
    solidShade: '#5a4430',
    water: '#4090e0',
    wall: '#305830',
  },
  beerus: {
    ground: '#d8c0d0',
    alt: '#c4a8bc',
    solid: '#8a6a9a',
    solidShade: '#5a4068',
    water: '#5a78c8',
    wall: '#4a3a5a',
  },
  kai: {
    ground: '#b8d8a0',
    alt: '#a4c88c',
    solid: '#a09070',
    solidShade: '#706048',
    water: '#60a8e0',
    wall: '#3a5a3a',
  },
  palace: {
    ground: '#e8e0f0',
    alt: '#d8cce4',
    solid: '#b0a0c8',
    solidShade: '#7a6a98',
    water: '#7060b0',
    wall: '#302848',
  },
  party: {
    ground: '#c89060',
    alt: '#a8784a',
    solid: '#f4f4f4',
    solidShade: '#c8c8d0',
    water: '#40a0e0',
    wall: '#604030',
  },
  ice: {
    ground: '#e8eef4',
    alt: '#c8d4e0',
    solid: '#b0d0e8',
    solidShade: '#80a8c8',
    water: '#9ac8e8',
    wall: '#4a5a6a',
  },
  arena: {
    ground: '#e8dcc0',
    alt: '#c8bc9c',
    solid: '#a09070',
    solidShade: '#706048',
    water: '#5a3a9a',
    wall: '#3a2a5a',
  },
  ruins: {
    ground: '#606068',
    alt: '#4a4a52',
    solid: '#404048',
    solidShade: '#2a2a30',
    water: '#60a060',
    wall: '#202028',
  },
  void: {
    ground: '#8a8aa0',
    alt: '#70708a',
    solid: '#50507a',
    solidShade: '#303050',
    water: '#101020',
    wall: '#101018',
  },
};
