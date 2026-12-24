'use strict';
// ---------- main loop and boot ----------
let last = 0;
function loop(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0);
  last = ts;
  G.t += dt;
  if (G.state !== 'title' && !G.paused) P.playT += dt;
  pollGamepad();
  mergeKeys();
  if (G.hitStop > 0) G.hitStop -= dt;
  const want =
    G.state === 'title' ? 'title' : G.musicOverride || SAGAS[G.saga].theme;
  if (want !== MUSIC.cur) playMusic(want);
  update(G.hitStop > 0 ? 0 : dt);
  draw();
  for (const k in pressed) pressed[k] = false;
  requestAnimationFrame(loop);
}
ctx.imageSmoothingEnabled = false;
cv.focus();
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot)
  hot.snapshot(() => ({
    save: G.state === 'title' ? null : SAVE.data,
    slot: SAVE.slot,
  }));
const boot = (data) => {
  if (data && data.save) {
    SAVE.slot = data.slot || 0;
    SAVE.data = data.save;
    continueGame();
  }
  requestAnimationFrame(loop);
};
if (hot && hot.ready) hot.ready(boot);
else boot((hot && hot.data) || {});
