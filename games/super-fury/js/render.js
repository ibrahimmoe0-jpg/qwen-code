'use strict';
// ---------- rendering ----------
function px(x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function drawMap(props) {
  const C = SCENE,
    ox = -Math.round(G.camX),
    oy = -Math.round(G.camY),
    x0 = Math.max(0, Math.floor(G.camX / TS) - 1),
    y0 = Math.max(0, Math.floor(G.camY / TS) - 1),
    x1 = Math.min(MW - 1, x0 + Math.ceil(W / TS) + 2),
    y1 = Math.min(MH - 1, y0 + Math.ceil(H / TS) + 2),
    wf = C.foam ? Math.floor(G.t * 2.5) : 0,
    at = (x, y) => (MAP[y] || [])[x];
  for (let ty = y0; ty <= y1; ty++)
    for (let tx = x0; tx <= x1; tx++) {
      const t = MAP[ty][tx],
        sx = tx * TS + ox,
        sy = ty * TS + oy,
        h = (Math.imul(tx, 73856093) ^ Math.imul(ty, 19349663)) >>> 0;
      if (t === T_WALL)
        ctx.drawImage(
          (at(tx, ty + 1) < T_WALL ? C.face : C.top)[h % 3],
          sx,
          sy,
        );
      else if (t === T_WATER) {
        const n = at(tx, ty - 1) === T_WATER ? 0 : 8;
        ctx.drawImage(C.water[(wf + tx * 2 + ty) % 3], sx, sy);
        if (n) ctx.drawImage(C.bank[h % 3], sx, sy);
        if (C.foam) {
          if (at(tx, ty + 1) !== T_WATER) px(sx, sy + TS - 2, TS, 2, C.foam);
          if (at(tx - 1, ty) !== T_WATER) px(sx, sy + n, 2, TS - n, C.foam);
          if (at(tx + 1, ty) !== T_WATER)
            px(sx + TS - 2, sy + n, 2, TS - n, C.foam);
        }
      } else {
        ctx.drawImage(t === T_ALT ? C.alt[h % 3] : C.ground[h % 6], sx, sy);
        if (at(tx, ty - 1) === T_WALL) px(sx, sy, TS, 6, 'rgba(0,0,0,0.2)');
        if (t === T_SOLID && BIG[ty * MW + tx] < 2) {
          const big = BIG[ty * MW + tx],
            img = big ? C.big[h % 2] : C.objs[h % C.objs.length],
            base = sy + (big ? 2 : 1) * TS;
          props.push({
            y: base - oy - 8,
            prop: img,
            dx: sx,
            dy: base - img.height,
          });
        }
      }
    }
  if (G.bossReady) {
    const x = G.bossPt.x - G.camX,
      y = G.bossPt.y - G.camY,
      r = 22 + Math.sin(G.t * 5) * 5;
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = '#ffe050';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    for (let i = 0; i < 3; i++)
      px(
        x - 3 + Math.sin(G.t * 4 + i * 2) * 14,
        y - 20 - ((G.t * 40 + i * 20) % 50),
        4,
        4,
        '#ffe050',
      );
  }
}
function drawEntity(e, isPlayer) {
  if (e.hidden) return;
  const spec = isPlayer ? gokuSpecs[P.form] : e.spec,
    sx = S2SCALE * spec.scale,
    sy = S2SCALE * spec.scale;
  const x = e.x - G.camX,
    y = e.y - G.camY,
    lift = isPlayer && P.flying ? 18 + Math.sin(G.t * 4) * 3 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y - 2, 7 * sx, 2.5 * sy, 0, 0, Math.PI * 2);
  ctx.fill();
  if (isPlayer && P.form > 0 && P.transformT <= 0) {
    const A = FORM[P.form].aura;
    ctx.globalAlpha = 0.45;
    for (let i = 0; i < 7; i++) {
      const a = G.t * 20 + i * 1.7,
        ox = Math.sin(a) * 16,
        h = 40 + Math.sin(a * 1.3) * 12 + P.form * 4;
      px(x + ox - 6, y - lift - h - 30, 12, h, A[i % 2]);
    }
    ctx.globalAlpha = 1;
    if (P.form === 5 && Math.random() < 0.3)
      spark(e.x + rnd(-24, 24), e.y - rnd(0, 70), '#ffffff');
  }
  if (e.telegraph) {
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(G.t * 30);
    ctx.fillStyle = '#ff4040';
    ctx.beginPath();
    ctx.ellipse(x, y - 16 * sy, 11 * sx, 18 * sy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (!isPlayer && e.def.faint)
    ctx.globalAlpha =
      e.state === 'windup' ||
      e.state === 'strike' ||
      e.state === 'special' ||
      e.hurtT > 0
        ? 1
        : 0.22;
  else if (!isPlayer && e.def.alpha) ctx.globalAlpha = e.def.alpha;
  const flash = e.hurtT > 0 && Math.floor(e.hurtT * 30) % 2 === 0;
  const frame = isPlayer
    ? 'idle'
    : e.hurtT > 0
      ? 'hurt'
      : e.state === 'windup' || (e.state === 'special' && e.telegraph)
        ? 'windup'
        : e.state === 'strike' || e.stretch > 0
          ? 'attack'
          : e.moving
            ? Math.floor(e.walkT * 7) % 2
              ? 'walkA'
              : 'walkB'
            : Math.floor(G.t * 1.5) % 2
              ? 'idle2'
              : 'idle';
  if (isPlayer && gokuReady) {
    if (P.charging && P.transformT <= 0) {
      const sid = cycle(SHEETS.goku.anim.sparks, G.t, 12);
      drawSheetFrame(
        'goku',
        gokuAtlas[0],
        sid,
        x - 22,
        y - 10,
        false,
        GOKU_SCALE,
        false,
      );
      drawSheetFrame(
        'goku',
        gokuAtlas[0],
        sid,
        x + 22,
        y - 30,
        true,
        GOKU_SCALE,
        false,
      );
    }
    drawGokuFrame(
      gokuFrameId(),
      x,
      y - lift,
      P.dir === 'side' && P.flip,
      GOKU_SCALE,
      P.form,
      flash,
    );
  } else if (
    !isPlayer &&
    (e.sheet || e.def.sheet) &&
    gokuReady &&
    sheetAtlas[e.sheet || e.def.sheet]
  ) {
    const sk = e.sheet || e.def.sheet,
      SH = SHEETS[sk],
      dance = e.anim === 'dance',
      ly = SH.anim.lying;
    drawSheetFrame(
      sk,
      sheetAtlas[sk],
      e.anim === 'lying'
        ? typeof ly === 'number'
          ? ly
          : ly[e.dir]
        : dance
          ? SH.dance[Math.floor(G.t * 5) % SH.dance.length]
          : enemyFrameId(e, SH.anim),
      x,
      y - (dance ? Math.abs(Math.sin(G.t * 15.7)) * 6 : 0),
      dance
        ? Math.floor(G.t * 1.25) % 2 === 1
        : e.dir === 'side' && e.flip !== !!SH.sideLeft,
      GOKU_SCALE * (e.def.sheetScale || 1),
      flash,
    );
  } else if (!isPlayer && e.def.sheetSkin && gokuReady) {
    drawSheetFrame(
      'goku',
      skinAtlas[e.def.sheetSkin],
      enemyFrameId(e),
      x,
      y,
      e.dir === 'side' && e.flip,
      GOKU_SCALE,
      flash,
    );
  } else {
    const img = getSprite(spec, e.dir, frame, flash),
      dance = e.anim === 'dance',
      hop = dance ? Math.abs(Math.sin(G.t * 15.7)) * 6 : 0,
      flip = dance ? Math.floor(G.t * 1.25) % 2 === 1 : e.flip;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y - lift - hop));
    if (e.anim === 'lying') {
      ctx.translate(-18 * sx, -8 * sy);
      ctx.rotate(Math.PI / 2);
    }
    ctx.scale(flip ? -sx : sx, sy);
    if (isPlayer && P.stun > 0) ctx.filter = 'sepia(1) hue-rotate(60deg)';
    ctx.drawImage(img, -S2CX, -(S2G + 2));
    ctx.restore();
    ctx.filter = 'none';
  }
  if (e.stretch > 0) {
    const L = 90;
    px(
      Math.min(x, x + e.fx * L) - 4,
      y - 30 + Math.min(0, e.fy * L) - 4,
      Math.abs(e.fx * L) + 8,
      Math.abs(e.fy * L) + 8,
      '#1a1020',
    );
    px(
      Math.min(x, x + e.fx * L),
      y - 30 + Math.min(0, e.fy * L),
      Math.abs(e.fx * L) + 2,
      Math.abs(e.fy * L) + 2,
      '#c040ff',
    );
  }
  ctx.globalAlpha = 1;
  if (!isPlayer && (e.hp < e.maxHp || e.aggro)) {
    const w = 34 * spec.scale,
      hy =
        y -
        ((e.def.sheetSkin || e.def.sheet) && gokuReady
          ? 34 * GOKU_SCALE * (e.def.sheetScale || 1)
          : 34 * sy) -
        8;
    bar(x - w / 2, hy, w, 4, e.hp, e.maxHp, e.def.boss ? '#ff4060' : '#50e050');
  }
}
function drawProjs() {
  for (const p of G.projs) {
    const x = p.x - G.camX,
      y = p.y - G.camY - 20;
    if (p.owner === 'p' && gokuReady) {
      const S = GOKU_SCALE;
      if (p.beam) {
        const horiz = Math.abs(p.vx) > Math.abs(p.vy),
          fid =
            SHEETS.goku.anim[horiz ? 'beamH' : 'beamV'][
              Math.floor(G.t * 10) % 2
            ],
          [fx, fy, fw, fh] = SHEETS.goku.frames[fid],
          len = Math.hypot(p.x - p.ox, p.y - p.oy) / S,
          headAt = Math.max(9, len - 15);
        ctx.save();
        ctx.translate(
          Math.round(p.ox - G.camX),
          Math.round(p.oy - G.camY - 20),
        );
        if (horiz) ctx.scale(Math.sign(p.vx) * S, S);
        else ctx.scale(S, Math.sign(p.vy) * S);
        const part = (o, n, at) => {
          if (horiz)
            ctx.drawImage(gokuAtlas[0], fx + o, fy, n, fh, at, -fh / 2, n, fh);
          else
            ctx.drawImage(gokuAtlas[0], fx, fy + o, fw, n, -fw / 2, at, fw, n);
        };
        part(0, 9, 0);
        for (let a = 9; a < headAt; a += 12)
          part(9, Math.min(12, headAt - a), a);
        part(21, 15, headAt);
        ctx.restore();
      } else {
        const b =
          SHEETS.goku.frames[SHEETS.goku.anim.kiBall[Math.floor(G.t * 12) % 3]];
        ctx.drawImage(
          gokuAtlas[0],
          b[0],
          b[1],
          b[2],
          b[3],
          Math.round(x - (b[2] * S) / 2),
          Math.round(y - (b[3] * S) / 2),
          b[2] * S,
          b[3] * S,
        );
      }
    } else if (p.beam) {
      const ang = Math.atan2(p.vy, p.vx),
        len = 120;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.globalAlpha = 0.5;
      px(-len, -p.r, len, p.r * 2, '#60c0ff');
      ctx.globalAlpha = 1;
      px(-len, -p.r * 0.5, len, p.r, '#e0f8ff');
      ctx.fillStyle = '#e0f8ff';
      ctx.beginPath();
      ctx.arc(0, 0, p.r * 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = '#60c0ff';
      ctx.beginPath();
      ctx.arc(0, 0, p.r * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(x, y, p.r * 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(x, y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(x, y, p.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
function bar(x, y, w, h, v, max, c) {
  const f = Math.round(w * clamp(v / max, 0, 1));
  px(x - 1, y - 1, w + 2, h + 2, '#000');
  px(x, y, w, h, '#1c1830');
  px(x, y, f, h, c);
  px(x, y, f, Math.ceil(h / 3), 'rgba(255,255,255,0.3)');
  if (w > 100)
    for (let k = 1; k < 4; k++) px(x + (w * k) / 4, y, 1, h, 'rgba(0,0,0,0.4)');
}
function text(t, x, y, size = 14, color = '#fff', align = 'left', bold = true) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px "Courier New",monospace`;
  ctx.textAlign = align;
  ctx.fillStyle = '#000';
  ctx.fillText(t, x + 1, y + 1);
  ctx.fillStyle = color;
  ctx.fillText(t, x, y);
}
function panel(x, y, w, h) {
  ctx.fillStyle = 'rgba(8,6,20,0.88)';
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  px(x + 2, y, w - 4, 2, '#8060ff');
  px(x + 2, y + h - 2, w - 4, 2, '#8060ff');
  px(x, y + 2, 2, h - 4, '#8060ff');
  px(x + w - 2, y + 2, 2, h - 4, '#8060ff');
}
function diamond(cx, cy, r, c) {
  ctx.fillStyle = c;
  for (let k = -r; k <= r; k++)
    ctx.fillRect(cx - r + Math.abs(k), cy + k, (r - Math.abs(k)) * 2 + 1, 1);
}
function wrapText(s, x, y, maxW, lh) {
  const words = s.split(' ');
  let line = '';
  for (const w of words) {
    const t = line + w + ' ';
    if (ctx.measureText(t).width > maxW && line) {
      ctx.fillText(line, x, y);
      line = w + ' ';
      y += lh;
    } else line = t;
  }
  ctx.fillText(line, x, y);
}
function drawHUD() {
  const F = FORM[P.form],
    forms = heroMaxForm();
  panel(8, 6, 234, 70);
  diamond(31, 40, 17, '#000');
  diamond(31, 40, 15, P.form > 0 ? F.hair : '#8060ff');
  diamond(31, 40, 12, '#141026');
  text('LV', 31, 35, 9, '#aaa', 'center');
  text(String(P.lvl), 31, 49, 14, '#fff', 'center');
  text(
    P.hero === 'gohan' ? 'GOHAN' : 'GOKU',
    56,
    21,
    13,
    P.form > 0 ? F.hair : '#fff',
  );
  if (P.form > 0) text(F.name, 234, 21, 10, F.hair, 'right');
  bar(
    56,
    26,
    178,
    12,
    P.hp,
    P.maxHp,
    P.hp < P.maxHp * 0.25 ? '#ff5050' : '#50e050',
  );
  text(`HP ${Math.ceil(P.hp)}/${P.maxHp}`, 59, 36, 10);
  bar(56, 42, 178, 10, P.ki, P.maxKi, '#50a0ff');
  text(`KI ${Math.floor(P.ki)}/${P.maxKi}`, 59, 51, 9);
  bar(56, 56, 178, 3, P.exp, P.expNext, '#ffe050');
  for (let f = 1; f <= forms; f++) {
    diamond(50 + f * 12, 68, 4, f === P.form ? '#fff' : '#000');
    diamond(50 + f * 12, 68, 3, f === P.form ? FORM[f].hair : '#4a4468');
  }
  if (forms) text('[T]', 58 + forms * 12, 71, 9, '#aaa');
  if (P.pts > 0) text(`[TAB] +${P.pts} pts`, 234, 71, 10, '#ffe050', 'right');
  else if (G.newGear) text('[TAB] new gear', 234, 71, 10, '#80ffb0', 'right');
  else if (P.flying) text('FLYING', 234, 71, 9, '#9fe8ff', 'right');
  if (P.kHold > 0.25)
    bar(
      P.x - G.camX - 25,
      P.y - G.camY + 8,
      50,
      5,
      Math.min(P.kHold, 0.6),
      0.6,
      P.kHold >= 0.6 ? (P.ki >= kiCost(40) ? '#fff' : '#ff6060') : '#60c0ff',
    );
  if (GEAR.exp > 0)
    text(`WEIGHTS EXP +${Math.round(GEAR.exp * 100)}%`, 12, 88, 9, '#80ffb0');
  const S = SAGAS[G.saga];
  if (G.tut && G.tut.step >= 0 && G.tut.step < TUT.length && !G.dialog) {
    panel(130, 82, 500, 50);
    text(`Lesson ${G.tut.step + 1} of ${TUT.length}`, 142, 98, 11, '#ffe050');
    ctx.font = '12px "Courier New",monospace';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    wrapText(TUT[G.tut.step].text, 142, 114, 478, 14);
  }
  if (G.boss && G.boss.def.survive) {
    text(G.boss.def.name, W - 14, 22, 14, '#ff8080', 'right');
    text(
      `Survive: ${Math.ceil(Math.max(0, G.surviveT))}s`,
      W - 14,
      44,
      16,
      '#ffe050',
      'right',
    );
  } else if (G.boss) {
    text(G.boss.def.name, W - 14, 22, 14, '#ff8080', 'right');
    bar(W - 254, 30, 240, 12, G.boss.hp, G.boss.maxHp, '#ff4060');
  } else {
    const left = G.enemies.filter((e) => !e.def.boss).length;
    text(
      G.bossReady ? 'Go to the glowing marker' : `Enemies remaining: ${left}`,
      W - 14,
      22,
      12,
      '#ffe050',
      'right',
    );
  }
  const mx = W - 12 - MINI.width,
    k = MINI.width / MW / TS,
    dot = (x, y, d, c) => px(mx + x * k - d / 2, 52 + y * k - d / 2, d, d, c);
  panel(mx - 4, 48, MINI.width + 8, MINI.height + 8);
  ctx.drawImage(MINI, mx, 52);
  for (const e of G.enemies)
    if (!e.hidden) dot(e.x, e.y, e === G.boss ? 4 : 2, '#ff5060');
  if (G.bossReady && Math.floor(G.t * 4) % 2)
    dot(G.bossPt.x, G.bossPt.y, 4, '#ffe050');
  dot(P.x, P.y, 4, '#000');
  dot(P.x, P.y, 2, '#fff');
  if (G.bossReady || G.boss) {
    const tx = (G.boss ? G.boss.x : G.bossPt.x) - G.camX,
      ty = (G.boss ? G.boss.y : G.bossPt.y) - G.camY;
    if (tx < 0 || tx > W || ty < 0 || ty > H) {
      const ay = clamp(ty, 88, H - 30),
        ax = clamp(tx, 20, ay < MINI.height + 68 ? mx - 18 : W - 20),
        a = Math.atan2(ty - ay, tx - ax);
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(a);
      ctx.fillStyle = '#ffe050';
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-8, -8);
      ctx.lineTo(-8, 8);
      ctx.fill();
      ctx.restore();
    }
  }
  if (!G.dialog)
    text(
      `Chapter ${G.saga + 1}/${SAGAS.length}  ${S.name} — ${S.place}`,
      W - 14,
      H - 10,
      11,
      '#ddd',
      'right',
    );
  if (G.msgT > 0 && !G.dialog) {
    ctx.globalAlpha = Math.min(1, G.msgT * 2);
    text(G.msg, W / 2, H - 34, 15, '#fff', 'center');
    ctx.globalAlpha = 1;
  }
  if (G.unlockT > 0 && !G.dialog) {
    ctx.globalAlpha = Math.min(1, G.unlockT);
    panel(60, 90, W - 120, 50);
    text(G.unlockMsg, W / 2, 121, 13, '#ffe050', 'center');
    ctx.globalAlpha = 1;
  }
}
function drawDialog() {
  const d = G.dialog,
    [who, line] = d.lines[d.i],
    c = CAST[who];
  panel(10, H - 118, W - 20, 108);
  px(22, H - 108, 88, 88, '#201838');
  if (portraitsReady && PORTRAIT[who] !== undefined)
    drawPortrait(who, 24, H - 106, 84);
  else if (who === 'goku' && gokuReady)
    drawGokuFrame(0, 66, H - 26, false, 2.4, P.form, false);
  else if (c.offscreen) text('. . .', 66, H - 56, 18, '#9090a0', 'center');
  else if (gokuReady && dialogSheet(who)) {
    const sk = dialogSheet(who),
      A = SHEETS[sk].anim;
    if (A.portrait !== undefined) {
      const fh = SHEETS[sk].frames[A.portrait][3],
        ps = Math.min(3, 84 / fh);
      drawSheetFrame(
        sk,
        sheetAtlas[sk],
        A.portrait,
        66,
        H - 22 - (84 - fh * ps) / 2,
        false,
        ps,
        false,
      );
    } else
      drawSheetFrame(
        sk,
        sheetAtlas[sk],
        A.idle.down[0],
        66,
        H - 26,
        false,
        2.4,
        false,
      );
  } else {
    const spec = who === 'goku' ? gokuSpecs[P.form] : c.spec,
      img = getSprite(spec, 'down', 'idle', false);
    ctx.save();
    ctx.translate(66, H - 24);
    ctx.scale(2.2, 2.2);
    ctx.drawImage(img, -S2CX, -(S2G + 2));
    ctx.restore();
  }
  text(c.name, 124, H - 90, 15, '#ffe050');
  ctx.font = '14px "Courier New",monospace';
  ctx.fillStyle = '#eee';
  ctx.textAlign = 'left';
  wrapText(line, 124, H - 66, W - 160, 20);
  if (Math.floor(G.t * 3) % 2 === 0)
    text('▼ ENTER', W - 26, H - 20, 11, '#aaa', 'right');
}
function drawPause() {
  panel(190, 120, 340, 230);
  text('PAUSED', W / 2, 160, 24, '#ffe050', 'center');
  text('ESC / ENTER  resume', W / 2, 205, 14, '#fff', 'center');
  text(
    `M  music: ${AUDIO.music ? 'on' : 'off'}`,
    W / 2,
    235,
    14,
    '#fff',
    'center',
  );
  text(
    `N  sound effects: ${AUDIO.sfx ? 'on' : 'off'}`,
    W / 2,
    265,
    14,
    '#fff',
    'center',
  );
  text('Q  save and quit to title', W / 2, 295, 14, '#fff', 'center');
  text(
    'Progress is saved at the start of every saga',
    W / 2,
    330,
    11,
    '#aaa',
    'center',
  );
}
function drawTitle() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2a1050');
  g.addColorStop(1, '#0b0a12');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 80; i++)
    px(
      (i * 137) % W,
      (i * 71) % H,
      2,
      2,
      `rgba(255,255,255,${0.3 + 0.5 * Math.abs(Math.sin(G.t + i))})`,
    );
  if (PICK.open) return drawPicker();
  text('DRAGON WARRIOR SAGA', W / 2, 110, 16, '#ffe050', 'center');
  text('SUPER FURY', W / 2, 165, 48, '#60c0ff', 'center');
  text(
    "An unofficial fan game in the style of Buu's Fury — the Dragon Ball Super sagas",
    W / 2,
    195,
    13,
    '#bbb',
    'center',
  );
  const show = (spec, x, y, dir, flip, sc) => {
    const img = getSprite(spec, dir, 'idle', false);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(flip ? -sc : sc, sc);
    ctx.drawImage(img, -S2CX, -(S2G + 2));
    ctx.restore();
  };
  if (gokuReady)
    drawSheetFrame('goku', gokuAtlas[0], 2, 250, 330, false, 3, false);
  else show(gokuSpecs[0], 250, 330, 'side', false, 4);
  show(CAST.beerus.spec, 470, 330, 'side', true, 3.3);
  if (Math.floor(G.t * 2) % 2 === 0)
    text('PRESS ENTER', W / 2, 400, 20, '#fff', 'center');
  const li = latestSave();
  if (li >= 0) {
    const s = saveInfo(SAVE.slots[li]);
    text(
      `LATEST SAVE  Slot ${li + 1}: Chapter ${s.saga + 1}, Lv ${s.lvl}`,
      W / 2,
      426,
      13,
      '#ffe050',
      'center',
    );
  }
  text(
    `M: music ${AUDIO.music ? 'on' : 'off'}`,
    W - 14,
    22,
    11,
    '#aaa',
    'right',
  );
  text(
    "Eleven chapters, from King Kai's planet to Broly",
    W / 2,
    440,
    12,
    '#aaa',
    'center',
  );
}
function drawBanner(title, sub, color) {
  panel(60, 150, W - 120, 180);
  text(title, W / 2, 215, 30, color, 'center');
  ctx.font = '14px "Courier New",monospace';
  ctx.fillStyle = '#ddd';
  ctx.textAlign = 'center';
  wrapText(sub, W / 2, 250, W - 170, 20);
}
function drawWorld() {
  ctx.save();
  if (G.shake > 0)
    ctx.translate(rnd(-G.shake, G.shake), rnd(-G.shake, G.shake));
  const props = [];
  drawMap(props);
  for (const d of G.drops) {
    const x = d.x - G.camX,
      y = d.y - G.camY - 8 - Math.abs(Math.sin(G.t * 4)) * 6;
    px(x - 5, y - 4, 10, 7, '#1a1020');
    px(x - 4, y - 3, 8, 5, '#80e060');
    px(x - 2, y - 5, 4, 2, '#50a040');
  }
  const ents = [
    ...props.map((e) => ({ e })),
    ...G.enemies.map((e) => ({ e, p: false })),
    ...(G.actors || []).map((e) => ({ e, p: false })),
    { e: P, p: true },
  ].sort((a, b) => a.e.y - b.e.y);
  for (const o of ents)
    if (o.e.prop) ctx.drawImage(o.e.prop, o.e.dx, o.e.dy);
    else drawEntity(o.e, o.p);
  drawProjs();
  for (const p of G.parts) {
    ctx.globalAlpha = clamp(p.t * 2, 0, 1);
    px(p.x - G.camX, p.y - G.camY, p.size, p.size, p.color);
  }
  ctx.globalAlpha = 1;
  for (const t of G.texts)
    text(t.txt, t.x - G.camX, t.y - G.camY, 13, t.color, 'center');
  drawAmbient();
  ctx.restore();
}
function draw() {
  ctx.clearRect(0, 0, W, H);
  if (G.state === 'title') {
    drawTitle();
    return;
  }
  drawWorld();
  if (G.state === 'finisher') {
    const t = G.timer,
      x = P.x - G.camX,
      y = P.y - G.camY - 30;
    if (t < 2.6) {
      const r = 20 + t * 260;
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#60c0ff';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#e8f8ff';
      ctx.beginPath();
      ctx.arc(x, y, r * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      text(
        SAGAS[G.saga].finisher || 'FINAL BLOW!',
        W / 2,
        100,
        28,
        '#80d0ff',
        'center',
      );
    } else {
      ctx.globalAlpha = clamp(1 - (t - 2.6) / 1.4, 0, 1);
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
  }
  drawHUD();
  const S = SAGAS[G.saga];
  if (G.state === 'clear')
    drawBanner(
      'CHAPTER COMPLETE!',
      `${S.name} is over. Full recovery granted.`,
      '#80ff80',
    );
  else if (G.state === 'gameover')
    drawBanner(
      'YOU HAVE FALLEN',
      `${S.name}. Your level, stats and forms are kept. ENTER: try again${G.boss || G.bossIdx > 0 || G.bossReady ? ' at the boss' : ''}. R: restart the saga from the beginning to gain more experience.${G.touchUsed ? ' Tap the left half to retry, the right half to restart.' : ''}`,
      '#ff6060',
    );
  else if (G.state === 'win')
    drawBanner(
      S.winTitle || 'VICTORY!',
      `${S.winText || 'The battle is over.'} Goku reached level ${P.lvl} and defeated ${G.kills} fighters. Press ENTER for the title screen.`,
      '#ffe050',
    );
  if (G.dialog && G.state === 'play') drawDialog();
  if (G.menu && G.state === 'play') drawMenu();
  if (G.paused && G.state === 'play') drawPause();
  if (G.touchUsed) drawTouch();
}
