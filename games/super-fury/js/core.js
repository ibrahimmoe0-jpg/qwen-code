'use strict';
const cv = document.getElementById('c'),
  ctx = cv.getContext('2d');
const W = cv.width,
  H = cv.height,
  TS = 48,
  SC = 3;
const keys = {},
  pressed = {},
  kb = {},
  pad = {},
  touch = {};
addEventListener('keydown', (e) => {
  if (
    ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(
      e.key,
    )
  )
    e.preventDefault();
  if (!keys[e.code]) pressed[e.code] = true;
  kb[e.code] = true;
  ensureAC();
});
addEventListener('keyup', (e) => {
  kb[e.code] = false;
});
addEventListener('blur', () => {
  for (const k in kb) kb[k] = false;
});
const DIR_KEYS = [
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'ArrowUp',
    'ArrowLeft',
    'ArrowDown',
    'ArrowRight',
  ],
  dirTapAt = {};
function mergeKeys() {
  for (const k of new Set([
    ...Object.keys(kb),
    ...Object.keys(pad),
    ...Object.keys(touch),
  ]))
    keys[k] = !!(kb[k] || pad[k] || touch[k]);
}
function pollGamepad() {
  const gps = navigator.getGamepads ? navigator.getGamepads() : [];
  let gp = null;
  for (const g of gps || [])
    if (g && g.connected) {
      gp = g;
      break;
    }
  if (!gp) {
    for (const k in pad) pad[k] = false;
    return;
  }
  const ax = gp.axes[0] || 0,
    ay = gp.axes[1] || 0,
    b = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
  const map = {
    KeyA: ax < -0.4 || b(14),
    KeyD: ax > 0.4 || b(15),
    KeyW: ay < -0.4 || b(12),
    KeyS: ay > 0.4 || b(13),
    KeyJ: b(0),
    KeyK: b(1),
    KeyL: b(2),
    KeyF: b(3),
    KeyT: b(4),
    Space: b(5),
    ShiftLeft: b(6) || b(7),
    Enter: b(9),
    Tab: b(8),
    Escape: b(16),
    RunStick: Math.hypot(ax, ay) > 0.9,
  };
  for (const k in map) {
    if (map[k] && !pad[k]) pressed[k] = true;
    pad[k] = map[k];
  }
}
// on-screen controls for touch screens
const TOUCH_BTNS = [
  { code: 'KeyJ', label: 'PUNCH', x: 648, y: 418, r: 30 },
  { code: 'KeyK', label: 'KI', x: 692, y: 352, r: 26 },
  { code: 'KeyL', label: 'DASH', x: 578, y: 372, r: 22 },
  { code: 'ShiftLeft', label: 'GUARD', x: 620, y: 318, r: 20 },
  { code: 'KeyF', label: 'FLY', x: 672, y: 282, r: 18 },
  { code: 'Space', label: 'CHARGE', x: 540, y: 430, r: 22 },
  { code: 'KeyT', label: 'FORM', x: 696, y: 222, r: 16 },
  { code: 'Tab', label: 'MENU', x: 360, y: 20, r: 14 },
  { code: 'Escape', label: 'PAUSE', x: 400, y: 20, r: 14 },
];
const STICK = { x: 92, y: 388, r: 52, id: null, dx: 0, dy: 0 };
const touchPointers = new Map();
function canvasPos(ev) {
  const rc = cv.getBoundingClientRect();
  return [
    ((ev.clientX - rc.left) * W) / rc.width,
    ((ev.clientY - rc.top) * H) / rc.height,
  ];
}
function setStick(x, y) {
  let dx = x - STICK.x,
    dy = y - STICK.y;
  const l = Math.hypot(dx, dy);
  touch.RunStick = l >= STICK.r * 0.92;
  if (l > STICK.r) {
    dx = (dx / l) * STICK.r;
    dy = (dy / l) * STICK.r;
  }
  STICK.dx = dx;
  STICK.dy = dy;
  const th = STICK.r * 0.3;
  touch.KeyA = dx < -th;
  touch.KeyD = dx > th;
  touch.KeyW = dy < -th;
  touch.KeyS = dy > th;
}
cv.addEventListener('pointerdown', (ev) => {
  ensureAC();
  if (ev.pointerType === 'mouse' && !G.touchUsed) return;
  G.touchUsed = true;
  ev.preventDefault();
  cv.setPointerCapture(ev.pointerId);
  const [x, y] = canvasPos(ev);
  const btn = TOUCH_BTNS.find((b) => Math.hypot(x - b.x, y - b.y) < b.r + 8);
  if (btn) {
    touchPointers.set(ev.pointerId, btn.code);
    if (!touch[btn.code]) pressed[btn.code] = true;
    touch[btn.code] = true;
    return;
  }
  if (
    STICK.id === null &&
    x < W / 2 &&
    y > H / 2 &&
    G.state === 'play' &&
    !G.dialog &&
    !G.paused &&
    !G.menu
  ) {
    STICK.id = ev.pointerId;
    setStick(x, y);
    return;
  }
  tapAt(x, y);
});
function tapAt(x, y) {
  if (G.state === 'play' && G.menu) {
    menuTap(x, y);
    return;
  }
  if (G.state === 'play' && G.paused) {
    const rows = [
      [205, 'Enter'],
      [235, 'KeyM'],
      [265, 'KeyN'],
      [295, 'KeyQ'],
    ];
    let best = rows[0];
    for (const r of rows)
      if (Math.abs(y - r[0]) < Math.abs(y - best[0])) best = r;
    pressed[Math.abs(y - best[0]) < 16 ? best[1] : 'Enter'] = true;
    return;
  }
  if (G.state === 'title') {
    pressed[SAVE.data && Math.abs(y - 422) < 14 ? 'KeyC' : 'Enter'] = true;
    return;
  }
  if (G.state === 'gameover') {
    pressed[x > W / 2 ? 'KeyR' : 'Enter'] = true;
    return;
  }
  pressed.Enter = true;
}
cv.addEventListener('pointermove', (ev) => {
  if (ev.pointerId === STICK.id) setStick(...canvasPos(ev));
});
const endPointer = (ev) => {
  if (ev.pointerId === STICK.id) {
    STICK.id = null;
    STICK.dx = STICK.dy = 0;
    touch.KeyA = touch.KeyD = touch.KeyW = touch.KeyS = touch.RunStick = false;
  }
  const code = touchPointers.get(ev.pointerId);
  if (code) {
    touch[code] = false;
    touchPointers.delete(ev.pointerId);
  }
};
cv.addEventListener('pointerup', endPointer);
cv.addEventListener('pointercancel', endPointer);
function drawTouch() {
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.arc(STICK.x, STICK.y, STICK.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(STICK.x + STICK.dx, STICK.y + STICK.dy, 20, 0, Math.PI * 2);
  ctx.fill();
  for (const b of TOUCH_BTNS) {
    ctx.fillStyle = touch[b.code] ? '#ffe050' : '#000';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 0.9;
  for (const b of TOUCH_BTNS)
    text(b.label, b.x, b.y + 4, b.r > 18 ? 10 : 8, '#fff', 'center');
  ctx.globalAlpha = 1;
}
const rnd = (a, b) => a + Math.random() * (b - a),
  clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function mulberry(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let AC = null;
const AUDIO = { music: true, sfx: true };
try {
  Object.assign(
    AUDIO,
    JSON.parse(localStorage.getItem('superfury.audio') || '{}'),
  );
} catch (e) {}
function saveAudio() {
  try {
    localStorage.setItem('superfury.audio', JSON.stringify(AUDIO));
  } catch (e) {}
}
function ensureAC() {
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
  } catch (e) {}
}
function beep(f, d, type = 'square', vol = 0.04) {
  if (!AUDIO.sfx) return;
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(),
      g = AC.createGain(),
      t = AC.currentTime;
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, f / 3), t + d);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g).connect(AC.destination);
    o.start();
    o.stop(t + d);
  } catch (e) {}
}

let noiseBuf = null;
function noise(d, vol, freq, type = 'bandpass', at = 0) {
  if (!AUDIO.sfx || !AC) return;
  try {
    if (!noiseBuf) {
      noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.5, AC.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const src = AC.createBufferSource(),
      flt = AC.createBiquadFilter(),
      g = AC.createGain(),
      t = AC.currentTime + at;
    src.buffer = noiseBuf;
    flt.type = type;
    flt.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    src.connect(flt).connect(g).connect(AC.destination);
    src.start(t);
    src.stop(t + d);
  } catch (e) {}
}
function sfx(name) {
  if (!AUDIO.sfx) return;
  ensureAC();
  switch (name) {
    case 'punch':
      beep(160, 0.07, 'square', 0.035);
      noise(0.06, 0.08, 900);
      break;
    case 'kihit':
      beep(520, 0.08, 'square', 0.03);
      noise(0.08, 0.06, 2400, 'highpass');
      break;
    case 'hurt':
      beep(110, 0.18, 'sawtooth', 0.045);
      noise(0.12, 0.09, 600);
      break;
    case 'ki':
      beep(1100, 0.1, 'sine', 0.05);
      noise(0.05, 0.03, 3000, 'highpass');
      break;
    case 'kame':
      beep(180, 0.7, 'sawtooth', 0.07);
      noise(0.6, 0.08, 1200);
      beep(900, 0.5, 'sine', 0.03);
      break;
    case 'dash':
      noise(0.1, 0.05, 2000, 'highpass');
      break;
    case 'senzu':
      [880, 1100, 1320].forEach((f, i) =>
        setTimeout(() => beep(f, 0.12, 'triangle', 0.04), i * 70),
      );
      break;
    case 'levelup':
      [523, 659, 784, 1047].forEach((f, i) =>
        setTimeout(() => beep(f, 0.18, 'triangle', 0.05), i * 90),
      );
      break;
    case 'transform':
      [330, 440, 554, 659, 880].forEach((f, i) =>
        setTimeout(() => beep(f, 0.25, 'sawtooth', 0.04), i * 60),
      );
      noise(0.8, 0.05, 500);
      break;
    case 'boss':
      beep(70, 0.9, 'sawtooth', 0.08);
      noise(0.8, 0.1, 300, 'lowpass');
      break;
    case 'guard':
      beep(900, 0.05, 'triangle', 0.03);
      noise(0.04, 0.05, 2500, 'highpass');
      break;
    default:
      beep(700, 0.05, 'square', 0.02);
  }
}
