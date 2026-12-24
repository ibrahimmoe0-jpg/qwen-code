'use strict';
// ---------- music: short original chiptune loops, one per saga ----------
const TUNES = {
  dance: {
    bpm: 150,
    lead: 'C5 E5 G5 C6 - G5 E5 C5 D5 F5 A5 D6 - A5 F5 D5 G5 B5 D6 - B5 G5 D5 - C5 E5 G5 - F5 D5 C5 -'.split(
      ' ',
    ),
    bass: 'C2 - G2 - C2 - G2 - D2 - A1 - D2 - A1 - G2 - D2 - G2 - D2 - C2 - G2 - F2 - G2 -'.split(
      ' ',
    ),
  },
  kingkai: {
    bpm: 112,
    lead: 'E5 - G5 - A5 - - - G5 - E5 - D5 - - - C5 - D5 - E5 - - - G5 - E5 - D5 - - - -'.split(
      ' ',
    ),
    bass: 'C2 - - - - - - - A1 - - - - - - - F1 - - - - - - - G1 - - - - - - -'.split(
      ' ',
    ),
  },
  beerus: {
    bpm: 96,
    lead: 'C5 - - - E5 - G5 - A5 - - - G5 - - - F5 - - - A5 - C6 - B5 - - - G5 - - -'.split(
      ' ',
    ),
    bass: 'C2 - - - - - - - F2 - - - - - - - A1 - - - - - - - G1 - - - - - - -'.split(
      ' ',
    ),
  },
  kai: {
    bpm: 108,
    lead: 'D5 - F5 - A5 - - - G5 - F5 - D5 - - - C5 - D5 - F5 - - - E5 - D5 - C5 - - -'.split(
      ' ',
    ),
    bass: 'D2 - - - A1 - - - Bb1 - - - F1 - - - C2 - - - G1 - - - A1 - - - A1 - - -'.split(
      ' ',
    ),
  },
  palace: {
    bpm: 132,
    lead: 'G5 - - B5 - D6 - - C6 - B5 - A5 - G5 - - F5 - - A5 - C6 - - B5 - A5 - G5 - - - -'.split(
      ' ',
    ),
    bass: 'G2 - - - G2 - - - F2 - - - F2 - - - D2 - - - D2 - - - G2 - - - G2 - - -'.split(
      ' ',
    ),
  },
  title: {
    bpm: 126,
    lead: 'G4 - C5 - E5 - G5 - E5 - C5 - D5 - - - F4 - A4 - C5 - F5 - E5 - D5 - C5 - - -'.split(
      ' ',
    ),
    bass: 'C2 - - - C2 - - - F2 - - - G2 - - -'.split(' '),
  },
  party: {
    bpm: 150,
    lead: 'C5 E5 G5 E5 A5 G5 E5 C5 D5 F5 A5 F5 G5 E5 D5 C5 E5 G5 C6 G5 A5 G5 E5 D5 F5 A5 G5 F5 E5 D5 C5 -'.split(
      ' ',
    ),
    bass: 'C3 - C3 - A2 - A2 - F2 - F2 - G2 - G2 -'.split(' '),
  },
  ice: {
    bpm: 116,
    lead: 'E5 - D5 - B4 - - - C5 - B4 - G4 - - - A4 - B4 - C5 - - - B4 - A4 - E4 - - -'.split(
      ' ',
    ),
    bass: 'E2 - - - E2 - - - C2 - - - C2 - - - A1 - - - A1 - - - B1 - - - B1 - - -'.split(
      ' ',
    ),
  },
  arena: {
    bpm: 160,
    lead: 'D5 D5 F5 D5 A5 - G5 F5 D5 D5 F5 D5 C6 - A5 G5 D5 D5 F5 D5 A5 - G5 F5 E5 F5 G5 A5 C6 - A5 -'.split(
      ' ',
    ),
    bass: 'D2 D2 D3 D2 D2 D2 D3 D2 C2 C2 C3 C2 A1 A1 A2 A1'.split(' '),
  },
  ruins: {
    bpm: 100,
    lead: 'A4 - - C5 - B4 - - A4 - - E4 - - - - F4 - - A4 - G4 - - F4 - - E4 - - - -'.split(
      ' ',
    ),
    bass: 'A1 - - - A1 - - - F1 - - - E1 - - -'.split(' '),
  },
  void: {
    bpm: 140,
    lead: 'E5 - G5 - A5 - B5 - A5 - G5 - E5 - - - D5 - E5 - G5 - E5 - D5 - B4 - - - - -'.split(
      ' ',
    ),
    bass: 'E2 - E2 - E2 - E2 - C2 - C2 - C2 - C2 - D2 - D2 - D2 - D2 - B1 - B1 - B1 - B1 -'.split(
      ' ',
    ),
  },
};
const MUSIC = { cur: null, seq: null, step: 0, next: 0, timer: null };
function noteFreq(n) {
  const m = /^([A-G])(#?)(\d)$/.exec(n);
  if (!m) return 0;
  const idx =
    { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0);
  return 440 * Math.pow(2, (idx - 9) / 12 + (+m[3] - 4));
}
function tone(f, at, d, type, vol) {
  const o = AC.createOscillator(),
    g = AC.createGain();
  o.type = type;
  o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, at + d);
  o.connect(g).connect(AC.destination);
  o.start(at);
  o.stop(at + d + 0.02);
}
function playMusic(name) {
  MUSIC.cur = name;
  MUSIC.seq = TUNES[name] || null;
  MUSIC.step = 0;
  MUSIC.next = 0;
  if (!MUSIC.timer) MUSIC.timer = setInterval(musicTick, 60);
}
function musicTick() {
  if (
    !AUDIO.music ||
    !MUSIC.seq ||
    !AC ||
    AC.state !== 'running' ||
    document.hidden
  )
    return;
  try {
    const t = AC.currentTime;
    if (MUSIC.next < t) MUSIC.next = t + 0.05;
    const spb = 30 / (MUSIC.seq.bpm * (G.boss ? 1.15 : 1));
    while (MUSIC.next < t + 0.25) {
      const i = MUSIC.step,
        L = MUSIC.seq.lead,
        B = MUSIC.seq.bass,
        ln = L[i % L.length],
        bn = B[i % B.length];
      if (ln && ln !== '-')
        tone(noteFreq(ln), MUSIC.next, spb * 0.9, 'square', 0.022);
      if (bn && bn !== '-')
        tone(noteFreq(bn), MUSIC.next, spb * 1.8, 'triangle', 0.045);
      if (i % 2 === 0)
        noise(
          0.03,
          i % 8 === 0 ? 0.03 : 0.015,
          6000,
          'highpass',
          MUSIC.next - t,
        );
      MUSIC.next += spb;
      MUSIC.step++;
    }
  } catch (e) {}
}
function toggleMusic() {
  AUDIO.music = !AUDIO.music;
  saveAudio();
  showMsg('Music ' + (AUDIO.music ? 'on' : 'off'), 1.2);
}
function toggleSfx() {
  AUDIO.sfx = !AUDIO.sfx;
  saveAudio();
  showMsg('Sound effects ' + (AUDIO.sfx ? 'on' : 'off'), 1.2);
}
