// Sonido: efectos y música chiptune generados con Web Audio, una pista por escena.
// ================= sonido (chiptune generado en el navegador) =================
// fxv y musv: volumen de los efectos y de la música, de 0 a 1 (los dos controles de Ajustes).
// MAX_GAIN es el volumen con un control al máximo. on y mus dicen si suenan (volumen mayor que 0).
const MAX_GAIN = 0.6,
  MUS_GAIN = 0.13;
const SND = { fxv: 0.55, musv: 0.55, on: true, mus: true, c: null, last: {} };
try {
  const o = JSON.parse(localStorage.getItem('salon-audio') || '{}'),
    cl = v => Math.max(0, Math.min(1, v));
  if (o.v3) {
    SND.fxv = cl(o.fx);
    SND.musv = cl(o.mu);
  } else {
    // Ajustes guardados con la versión anterior (botones de activar y un volumen general).
    const v = typeof o.vol === 'number' && o.v2 ? cl(o.vol) : 0.55;
    SND.fxv = o.on === false ? 0 : v;
    SND.musv = o.mus === false ? 0 : v;
  }
} catch (e) {}
SND.on = SND.fxv > 0;
SND.mus = SND.musv > 0;
const musGain = () => MUS_GAIN * SND.musv;
function actx() {
  try {
    if (!SND.c) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      const c = new C();
      SND.c = c;
      SND.m = c.createGain();
      SND.m.gain.value = MAX_GAIN;
      // El compresor evita que se sature cuando suenan muchas cosas a la vez con el volumen alto.
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.knee.value = 12;
      comp.ratio.value = 6;
      comp.attack.value = 0.003;
      comp.release.value = 0.2;
      SND.m.connect(comp);
      comp.connect(c.destination);
      SND.fx = c.createGain();
      SND.fx.gain.value = SND.fxv;
      SND.fx.connect(SND.m);
      SND.mg = c.createGain();
      SND.mg.gain.value = musGain();
      SND.mg.connect(SND.m);
    }
    if (SND.c.state === 'suspended') SND.c.resume();
  } catch (e) {}
  return SND.c;
}
const hz = m => 440 * 2 ** ((m - 69) / 12);
function tone(f, d, type, vol, t0, slide, out) {
  const c = SND.c,
    o = c.createOscillator(),
    g = c.createGain(),
    t = c.currentTime + (t0 || 0);
  o.type = type || 'square';
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
  g.gain.setValueAtTime(vol || 0.2, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + d);
  o.connect(g);
  g.connect(out || SND.fx);
  o.start(t);
  o.stop(t + d + 0.03);
}
let NB = null;
function noise(d, vol, t0, hp) {
  const c = SND.c;
  if (!NB) {
    NB = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate);
    const a = NB.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  }
  const s = c.createBufferSource(),
    g = c.createGain(),
    f = c.createBiquadFilter(),
    t = c.currentTime + (t0 || 0);
  s.buffer = NB;
  f.type = 'highpass';
  f.frequency.value = hp || 800;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + d);
  s.connect(f);
  f.connect(g);
  g.connect(SND.fx);
  s.start(t);
  s.stop(t + d + 0.03);
}
const FX = {
  coin() {
    tone(988, 0.07, 'square', 0.18);
    tone(1319, 0.28, 'square', 0.18, 0.07);
  },
  eat() {
    tone(520, 0.07, 'square', 0.14, 0, 1040);
  },
  gold() {
    [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, 0.1, 'square', 0.13, i * 0.05));
  },
  die() {
    tone(523, 0.12, 'square', 0.2, 0, 392);
    tone(392, 0.12, 'square', 0.2, 0.12, 294);
    tone(294, 0.4, 'square', 0.2, 0.24, 90);
    noise(0.3, 0.12, 0.24, 300);
  },
  line(n) {
    const b = [659, 784, 988, 1319];
    for (let i = 0; i < Math.min(4, n + 1); i++) tone(b[i], 0.09, 'square', 0.15, i * 0.06);
    noise(0.18, 0.1, 0, 2000);
    if (n >= 4) [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.14, 'triangle', 0.18, 0.28 + i * 0.08));
  },
  far() {
    tone(1200, 0.05, 'triangle', 0.06, 0, 1600);
  },
  ticket() {
    tone(2300, 0.025, 'triangle', 0.07);
  },
  move() {
    tone(260, 0.025, 'square', 0.07);
  },
  rot() {
    tone(460, 0.04, 'square', 0.09, 0, 620);
  },
  drop() {
    tone(180, 0.12, 'triangle', 0.3, 0, 60);
    noise(0.07, 0.12, 0, 1200);
  },
  buy() {
    tone(1046, 0.06, 'square', 0.15);
    tone(1568, 0.2, 'square', 0.15, 0.06);
  },
  big() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'square', 0.15, i * 0.08));
    tone(1047, 0.5, 'triangle', 0.2, 0.32);
    noise(0.4, 0.06, 0.32, 4000);
  },
  deny() {
    tone(196, 0.09, 'square', 0.17);
    tone(156, 0.18, 'square', 0.17, 0.09);
  },
  gift() {
    [784, 659, 784, 1047, 988, 1047].forEach((f, i) => tone(f, 0.11, 'triangle', 0.22, i * 0.09));
  },
  talk() {
    tone(560 + Math.random() * 260, 0.035, 'square', 0.05);
  },
  puff() {
    noise(0.35, 0.12, 0, 1200);
    tone(300, 0.25, 'triangle', 0.12, 0, 900);
  },
  whoosh() {
    tone(180, 0.35, 'sawtooth', 0.06, 0, 900);
    noise(0.3, 0.05, 0, 2500);
  },
  free() {
    [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.08, 'square', 0.12, i * 0.04));
  },
  chomp() {
    tone(330, 0.05, 'square', 0.05, 0, 520);
  },
  chomp2() {
    tone(440, 0.05, 'square', 0.05, 0, 300);
  },
  power() {
    tone(200, 0.4, 'sawtooth', 0.06, 0, 800);
  },
  bite() {
    [880, 1175, 1568].forEach((f, i) => tone(f, 0.07, 'square', 0.1, i * 0.05));
  },
  shot() {
    tone(1400, 0.05, 'square', 0.04, 0, 500);
  },
  boom() {
    noise(0.12, 0.12, 0, 900);
    tone(220, 0.08, 'square', 0.08, 0, 80);
  },
  ufo() {
    tone(620, 0.25, 'sawtooth', 0.05, 0, 880);
  },
  hit() {
    noise(0.35, 0.25, 0, 200);
    tone(300, 0.4, 'square', 0.15, 0, 60);
  },
  wave() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.09, 'square', 0.12, i * 0.06));
  },
  caja() {
    tone(1568, 0.05, 'triangle', 0.06);
    tone(2093, 0.1, 'triangle', 0.06, 0.05);
  },
};
const GAP = {
  talk: 55,
  chomp: 90,
  chomp2: 90,
  shot: 70,
  boom: 40,
  ufo: 300,
  ticket: 110,
  far: 140,
  eat: 45,
  coin: 90,
  move: 30,
  caja: 500,
  line: 80,
};
function play(n, ...a) {
  if (!SND.on || !SND.c || SND.c.state !== 'running') return;
  const t = performance.now();
  if (t - (SND.last[n] || 0) < (GAP[n] || 60)) return;
  SND.last[n] = t;
  try {
    FX[n](...a);
  } catch (e) {}
}
// música: un tema por escena (todos originales), con fundido al cambiar
const _ = 0,
  TR = {
    salon: {
      bpm: 120,
      vol: 1,
      ch: [
        [57, 60, 64],
        [53, 57, 60],
        [48, 52, 55],
        [55, 59, 62],
      ],
      bass: [1, 0, 0, 1, 1, 0, 1, 0],
      arp: [0, 1, 2, 1, 0, 2, 1, 2],
      hat: [0, 0, 0, 0, 1, 0, 0, 0],
      kick: [],
      snare: [],
    },
    serpiente: {
      bpm: 152,
      vol: 0.9,
      ch: [[48], [45], [41], [43]],
      oct: 1,
      lw: 'square',
      lv: 0.15,
      lead: [
        72,
        _,
        76,
        79,
        76,
        _,
        72,
        74,
        76,
        _,
        72,
        69,
        72,
        _,
        76,
        _,
        77,
        _,
        76,
        74,
        72,
        _,
        69,
        72,
        74,
        _,
        71,
        67,
        71,
        74,
        79,
        _,
        72,
        _,
        76,
        79,
        84,
        _,
        79,
        76,
        81,
        _,
        76,
        72,
        76,
        _,
        81,
        _,
        77,
        _,
        81,
        77,
        74,
        _,
        77,
        81,
        79,
        _,
        74,
        71,
        74,
        _,
        67,
        _,
      ],
      hat: [0, 1, 0, 1, 0, 1, 0, 1],
      kick: [1, 0, 0, 0, 1, 0, 0, 0],
      snare: [0, 0, 1, 0, 0, 0, 1, 0],
    },
    bloques: {
      bpm: 144,
      vol: 0.85,
      ch: [[50], [46], [48], [45]],
      pulse: 1,
      lw: 'square',
      lv: 0.14,
      lead: [
        74,
        _,
        77,
        _,
        76,
        74,
        72,
        74,
        77,
        _,
        74,
        _,
        70,
        _,
        74,
        77,
        76,
        _,
        72,
        _,
        79,
        77,
        76,
        72,
        73,
        _,
        76,
        _,
        81,
        _,
        79,
        76,
        74,
        77,
        81,
        _,
        79,
        77,
        76,
        _,
        77,
        74,
        70,
        _,
        74,
        77,
        82,
        _,
        79,
        76,
        72,
        _,
        76,
        79,
        84,
        _,
        81,
        _,
        79,
        _,
        76,
        _,
        73,
        _,
      ],
      hat: [1, 1, 1, 1, 1, 1, 1, 1],
      kick: [1, 0, 0, 1, 1, 0, 0, 0],
      snare: [0, 0, 1, 0, 0, 0, 1, 1],
    },
    moto: {
      bpm: 150,
      vol: 0.8,
      ch: [[40], [43], [38], [45]],
      pulse: 1,
      lw: 'sawtooth',
      lv: 0.08,
      lead: [
        64,
        _,
        67,
        _,
        71,
        _,
        67,
        _,
        69,
        _,
        67,
        _,
        64,
        _,
        62,
        _,
        64,
        _,
        67,
        _,
        71,
        _,
        74,
        _,
        72,
        _,
        71,
        _,
        69,
        _,
        67,
        _,
        76,
        _,
        74,
        _,
        71,
        _,
        67,
        _,
        69,
        71,
        72,
        _,
        71,
        69,
        67,
        _,
        64,
        67,
        71,
        76,
        _,
        74,
        71,
        _,
        72,
        _,
        71,
        _,
        67,
        _,
        64,
        _,
      ],
      hat: [1, 0, 1, 1, 1, 0, 1, 1],
      kick: [1, 0, 0, 1, 1, 0, 0, 0],
      snare: [0, 0, 1, 0, 0, 0, 1, 0],
    },
    carretera: {
      bpm: 164,
      vol: 0.8,
      ch: [[45], [41], [43], [40]],
      pulse: 1,
      lw: 'sawtooth',
      lv: 0.07,
      lead: [
        69,
        _,
        72,
        _,
        76,
        _,
        74,
        72,
        71,
        _,
        72,
        _,
        74,
        _,
        76,
        _,
        77,
        _,
        76,
        _,
        74,
        _,
        72,
        _,
        71,
        _,
        _,
        _,
        67,
        _,
        71,
        _,
        69,
        72,
        76,
        81,
        _,
        79,
        76,
        _,
        77,
        76,
        72,
        _,
        76,
        72,
        69,
        _,
        74,
        77,
        81,
        _,
        79,
        77,
        74,
        _,
        76,
        _,
        72,
        _,
        71,
        _,
        68,
        _,
      ],
      hat: [1, 1, 1, 1, 1, 1, 1, 1],
      kick: [1, 0, 1, 0, 1, 0, 1, 0],
      snare: [0, 0, 1, 0, 0, 0, 1, 0],
    },
    come: {
      bpm: 150,
      vol: 0.8,
      ch: [[48], [45], [50], [43]],
      oct: 1,
      lw: 'square',
      lv: 0.13,
      lead: [
        72,
        _,
        76,
        _,
        79,
        _,
        76,
        _,
        81,
        _,
        79,
        _,
        76,
        _,
        72,
        _,
        74,
        _,
        77,
        _,
        81,
        _,
        77,
        _,
        79,
        _,
        _,
        _,
        74,
        _,
        71,
        _,
        72,
        76,
        79,
        84,
        _,
        79,
        76,
        _,
        81,
        77,
        72,
        _,
        77,
        81,
        84,
        _,
        77,
        74,
        81,
        _,
        79,
        77,
        74,
        _,
        79,
        _,
        71,
        _,
        74,
        _,
        79,
        _,
      ],
      hat: [1, 0, 1, 0, 1, 0, 1, 0],
      kick: [1, 0, 0, 0, 1, 0, 0, 0],
      snare: [0, 0, 1, 0, 0, 0, 1, 0],
    },
    invasores: {
      bpm: 132,
      vol: 0.85,
      ch: [[52], [52], [48], [50]],
      pulse: 1,
      lw: 'square',
      lv: 0.12,
      lead: [
        76,
        _,
        _,
        79,
        _,
        _,
        76,
        _,
        74,
        _,
        72,
        _,
        71,
        _,
        _,
        _,
        76,
        _,
        _,
        79,
        _,
        _,
        83,
        _,
        81,
        _,
        79,
        _,
        78,
        _,
        _,
        _,
        72,
        _,
        _,
        76,
        _,
        _,
        79,
        _,
        77,
        _,
        76,
        _,
        72,
        _,
        _,
        _,
        74,
        _,
        _,
        78,
        _,
        _,
        81,
        _,
        83,
        _,
        81,
        79,
        78,
        _,
        74,
        _,
      ],
      hat: [0, 1, 0, 1, 0, 1, 0, 1],
      kick: [1, 0, 0, 0, 1, 0, 1, 0],
      snare: [0, 0, 1, 0, 0, 0, 1, 0],
    },
    fin: {
      bpm: 104,
      vol: 0.95,
      ch: [
        [60, 64, 67],
        [57, 60, 64],
        [53, 57, 60],
        [55, 59, 62],
      ],
      bass: [1, 0, 0, 0, 1, 0, 1, 0],
      arp: [0, 1, 2, 1, 0, 1, 2, 1],
      lw: 'triangle',
      lv: 0.24,
      lead: [
        76,
        _,
        _,
        74,
        72,
        _,
        67,
        _,
        69,
        _,
        72,
        _,
        76,
        _,
        _,
        _,
        77,
        _,
        76,
        _,
        74,
        _,
        72,
        _,
        74,
        _,
        _,
        _,
        71,
        _,
        67,
        _,
        76,
        _,
        _,
        79,
        84,
        _,
        79,
        _,
        81,
        _,
        79,
        _,
        76,
        _,
        72,
        _,
        77,
        _,
        76,
        74,
        72,
        _,
        69,
        _,
        71,
        _,
        74,
        _,
        72,
        _,
        _,
        _,
      ],
      hat: [0, 0, 1, 0, 0, 0, 1, 0],
      kick: [],
      snare: [],
    },
  };
let mStep = 0,
  mNext = 0,
  trk = 'salon',
  hold = 0;
function music() {
  const c = SND.c;
  if (!c || c.state !== 'running' || !SND.mus || c.currentTime < hold) return;
  const T = TR[trk],
    st = 60 / T.bpm / 2,
    o = SND.mg;
  if (mNext < c.currentTime) mNext = c.currentTime + 0.05;
  while (mNext < c.currentTime + 0.25) {
    const bar = (mStep >> 3) % T.ch.length,
      i = mStep & 7,
      ch = T.ch[bar],
      dt = mNext - c.currentTime,
      v = T.vol;
    if (T.bass && T.bass[i]) tone(hz(ch[0] - 24), st * 1.6, 'triangle', 0.5 * v, dt, 0, o);
    if (T.oct) tone(hz(ch[0] - 12 + (i % 2 ? 12 : 0)), st * 0.8, 'triangle', 0.45 * v, dt, 0, o);
    if (T.pulse) tone(hz(ch[0] - 12), st * 0.55, 'triangle', 0.5 * v, dt, 0, o);
    if (T.arp && (mStep % 32 < 24 || i % 2 === 0))
      tone(hz(ch[T.arp[i]] + 12), st * 0.9, 'square', 0.16 * v, dt, 0, o);
    if (T.lead) {
      const n = T.lead[mStep % T.lead.length];
      if (n) tone(hz(n), st * 0.85, T.lw, T.lv * v, dt, 0, o);
    }
    if (T.kick[i]) {
      const t = c.currentTime + dt,
        k = c.createOscillator(),
        g = c.createGain();
      k.type = 'sine';
      k.frequency.setValueAtTime(140, t);
      k.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      g.gain.setValueAtTime(0.7 * v, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      k.connect(g);
      g.connect(o);
      k.start(t);
      k.stop(t + 0.16);
    }
    if (T.snare[i]) nz(0.09, 0.28 * v, dt, 1500, o);
    if (T.hat[i]) nz(0.03, 0.1 * v, dt, 7000, o);
    mStep++;
    mNext += st;
  }
}
function nz(d, vol, t0, hp, out) {
  const c = SND.c;
  if (!NB) noise(0.001, 0.0001);
  const s = c.createBufferSource(),
    g = c.createGain(),
    f = c.createBiquadFilter(),
    t = c.currentTime + t0;
  s.buffer = NB;
  f.type = 'highpass';
  f.frequency.value = hp;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + d);
  s.connect(f);
  f.connect(g);
  g.connect(out);
  s.start(t);
  s.stop(t + d + 0.03);
}
function setTrack(n) {
  if (!TR[n] || n === trk) return;
  trk = n;
  const c = SND.c;
  if (!c || !SND.mg) {
    mStep = 0;
    return;
  }
  const t = c.currentTime;
  SND.mg.gain.cancelScheduledValues(t);
  SND.mg.gain.setTargetAtTime(0, t, 0.08);
  hold = t + 0.35;
  mStep = 0;
  mNext = hold;
  SND.mg.gain.setTargetAtTime(musGain(), hold, 0.15);
}
setInterval(music, 90);
function sndUI() {
  for (const [id, v] of [
    ['volMus', SND.musv],
    ['volFx', SND.fxv],
  ]) {
    $(id).value = Math.round(v * 100);
    $(id + 'N').textContent = Math.round(v * 100) + ' %';
  }
  try {
    localStorage.setItem('salon-audio', JSON.stringify({ fx: SND.fxv, mu: SND.musv, v3: 1 }));
  } catch (e) {}
}
$('volMus').oninput = e => {
  actx();
  SND.musv = e.target.value / 100;
  SND.mus = SND.musv > 0;
  if (SND.mg) SND.mg.gain.setTargetAtTime(musGain(), SND.c.currentTime, 0.05);
  sndUI();
};
$('volFx').oninput = e => {
  actx();
  SND.fxv = e.target.value / 100;
  SND.on = SND.fxv > 0;
  if (SND.fx) SND.fx.gain.setTargetAtTime(SND.fxv, SND.c.currentTime, 0.03);
  sndUI();
};
// Al soltar el control de efectos suena uno, para oír cómo queda.
$('volFx').onchange = () => play('buy');
sndUI();
['pointerdown', 'keydown', 'touchstart'].forEach(e => addEventListener(e, actx, { passive: true }));
// qué suena con cada cosa que pasa en el salón
const here = id => view === id;
bus.on('eat', f => {
  if (here('serpiente')) play(f.g ? 'gold' : 'eat');
});
bus.on('lines', (bi, rows) => {
  if (here('bloques')) bi === kSel ? play('line', rows.length) : play('far');
});
bus.on('tq', id => {
  if (view === 'salon' || here(id)) play('ticket');
});
bus.on('insert', (id, bi) => {
  if (view === 'salon' || (here(id) && !(id === 'bloques' ? bi !== kSel : bi))) play('coin');
});
bus.on('over', (id, bi) => {
  if (here(id) && !(id === 'bloques' ? bi !== kSel : bi)) play('die');
});
bus.on('free', id => {
  if (here(id) || view === 'salon') play('free');
});
bus.on('caja', () => play('caja'));
bus.on('kswitch', () => play('whoosh'));
bus.on('kjack', (bi, kind, v, f) => {
  if (!here('bloques') || bi !== kSel) return;
  play('big');
  if (kind === 'clean') {
    setTimeout(() => play('gift'), 650);
    setTimeout(() => play('gold'), 1300);
    toast(`Sagrada Familia: ¡obra terminada! Súper premio: +${fmt(v)} tiques y +${f} fichas`);
  }
});
bus.on('shot', () => {
  if (here('invasores')) play('shot');
});
let chT = 0;
bus.on('rcrash', () => {
  if (here('carretera')) play('hit');
});
bus.on('rcan', () => {
  if (here('carretera')) play('coin');
});
bus.on('mcrash', () => {
  if (here('moto')) play('hit');
});
bus.on('mland', (v, fl, perf) => {
  if (!here('moto')) return;
  if (fl >= 3) {
    play('big');
    setTimeout(() => play('gold'), 250);
    setTimeout(() => play('gift'), 600);
  } else play(fl ? 'gold' : perf ? 'coin' : 'move');
});
bus.on('mstreak', () => {
  if (here('moto')) setTimeout(() => play('free'), 120);
});
bus.on('mlap', (t, v, clean) => {
  if (!here('moto')) return;
  play(clean ? 'big' : 'wave');
  if (clean) setTimeout(() => play('gift'), 650);
});
bus.on('rbag', () => {
  if (here('carretera')) play('gold');
});
bus.on('rtramo', (t, v, clean) => {
  if (!here('carretera')) return;
  play(clean ? 'big' : 'wave');
  if (clean) setTimeout(() => play('gift'), 650);
});
bus.on('cdot', () => {
  if (here('come')) play((chT ^= 1) ? 'chomp' : 'chomp2');
});
bus.on('cpow', () => {
  if (here('come')) play('power');
});
bus.on('cbite', () => {
  if (here('come')) play('bite');
});
bus.on('cfruit', () => {
  if (here('come')) play('gold');
});
bus.on('chit', () => {
  if (here('come')) play('hit');
});
bus.on('clevel', (l, v, perfect) => {
  if (!here('come')) return;
  play(perfect ? 'big' : 'wave');
  if (perfect) setTimeout(() => play('gift'), 650);
});
bus.on('ikill', () => {
  if (here('invasores')) play('boom');
});
bus.on('iufo', () => {
  if (here('invasores')) play('big');
});
bus.on('ufoIn', () => {
  if (here('invasores')) play('ufo');
});
bus.on('iwave', () => {
  if (here('invasores')) play('wave');
});
bus.on('ihit', () => {
  if (here('invasores')) play('hit');
});
bus.on('badge', (id, w) => {
  play('free');
  toast(
    w === 'TROFEO'
      ? `199 Freestyle: ¡nuevo trofeo! Ya tienes ${MO.tro}/${BAL.presCap}`
      : w === 'COPA'
        ? `33 Racing: ¡nueva copa! Ya tienes ${RD.cups}/${BAL.presCap}`
        : w === 'CORONA'
          ? `Comecocos: ¡nueva corona! Ya tienes ${C.crowns}/${BAL.presCap}`
          : w === 'ESCAMA'
            ? `Uróboros: ¡nueva escama! Ya tienes ${S.scales}/${BAL.presCap}`
            : w === 'MEDALLA'
              ? `Invaders: ¡nueva medalla! Ya tienes ${I.medals}/${BAL.presCap}`
              : `Sagrada Familia: ¡nuevo cristal! Ya tienes ${K.gems}/${BAL.presCap}`,
  );
});
bus.on('reveal', id => {
  const m = MA.find(z => z.id === id);
  if (m && id !== 'serpiente') {
    play('free');
    toast(`¡Ya puedes abrir una máquina nueva: ${m.n}!`);
  }
});
bus.on('jackpot', () => {
  play('big');
  setTimeout(() => play('gift'), 650);
  setTimeout(() => play('gold'), 1300);
});
bus.on('cut', () => {
  if (here('serpiente')) play('rot');
});
bus.on('fichaPick', (id, bi) => {
  if (here(id) && !(id === 'bloques' ? bi !== kSel : bi)) play('coin');
});
