// Máquina 3: Invasores. I = progreso guardado (estrellas, mejoras IU, medallas); V = partida en curso.
// ================= máquina: Invasores =================
// De 0,60 s a 0,13 s justo en el nivel máximo (8): cada nivel dispara más rápido que el anterior.
const fireMs = l => Math.max(130, 600 * 0.826 ** l);
const ufoEvery = l => Math.round(30 * 0.8 ** l);
const iErr = [8, 5, 3, 1, 0, 0, 0];
const IU = [
  {
    id: 'loot',
    n: 'Botín',
    s: 'loot',
    d: l => `+1 estrella base por invasor (ahora ${1 + l})`,
    b: 20,
    g: 1.9,
    max: 25,
  },
  {
    id: 'rate',
    n: 'Cadencia',
    s: 'speed',
    d: l =>
      `Disparas cada ${(fireMs(l) / 1000).toFixed(2).replace('.', ',')} s (siguiente: ${(fireMs(l + 1) / 1000).toFixed(2).replace('.', ',')} s)`,
    b: 60,
    g: 6,
    max: 8,
  },
  {
    id: 'dmg',
    n: 'Rayo reforzado',
    s: 'dmg',
    d: l => `Cada disparo quita ${1 + l} de vida a los invasores (siguiente: ${2 + l})`,
    b: 120,
    g: 12,
    max: 6,
  },
  {
    id: 'shield',
    n: 'Búnkeres',
    s: 'bunker',
    d: l =>
      l
        ? `${l} ${l > 1 ? 'búnkeres te cubren' : 'búnker te cubre'}; se reparan en cada oleada`
        : 'Un búnker que para las balas enemigas',
    b: 300,
    g: 120,
    max: 3,
  },
  {
    id: 'ufo',
    n: 'Nave nodriza',
    s: 'ufoI',
    d: l =>
      `Pasa cada ${ufoEvery(l)} s y vale ×${20 * (1 + l)} un invasor (siguiente: cada ${ufoEvery(l + 1)} s, ×${20 * (2 + l)})`,
    b: 400,
    g: 12,
    max: 5,
  },
  {
    id: 'multi',
    n: 'Disparo múltiple',
    s: 'multi',
    d: l => (l ? `Disparas ${l + 1} rayos a la vez (siguiente: ${l + 2})` : 'Dispara dos rayos a la vez'),
    b: 2000,
    g: 3000,
    max: 2,
  },
  {
    id: 'drones',
    n: 'Drones',
    s: 'drone',
    d: l =>
      l ? `${l} ${l > 1 ? 'drones disparan' : 'dron dispara'} a tu lado` : 'Un dron que dispara a tu lado',
    b: 5000,
    g: 20,
    max: 4,
  },
  {
    id: 'lives',
    n: 'Vida extra',
    s: 'heart',
    d: l =>
      l
        ? `Empiezas con ${3 + l} vidas y la partida cuesta ${3 + l} fichas (siguiente: ${4 + l} vidas)`
        : 'Una vida más por partida, aunque la partida pasa a costar 4 fichas',
    b: 5000,
    g: 1000,
    max: 2,
  },
  {
    id: 'exp',
    n: 'Experiencia de Nuria',
    s: 'brain',
    need: 1,
    emp: 1,
    d: l =>
      `Nuria se mueve un ${25 * l} % más rápido y se despista el ${iErr[l]} % (siguiente: +${25 * (l + 1)} % y ${iErr[l + 1]} %)`,
    b: 20000,
    g: 7,
    max: 5,
  },
];
let I,
  V = { playing: false, flash: 0, ab: [], pb: [], aliens: [], bunk: [], ship: { x: 50 }, wave: 1, lives: 3 };
const iFresh = () => ({ pts: 0, total: 0, best: 0, medals: 0, autoOn: true, up: {} });
const il = id => I.up[id] || 0;
const iAuto = () => !!(A.hired.invasores && I.autoOn);
const medalNeed = n => (n < 1 ? 0 : 60 * n * n);
function iCount(k) {
  I.kills = (I.kills || 0) + k;
  while (I.medals < BAL.presCap && I.kills >= medalNeed(I.medals + 1)) {
    I.medals++;
    bus.emit('badge', 'invasores', 'MEDALLA');
  }
}
const waveM = w => 1 + 0.5 * (Math.min(w, 100) - 1);
const starVal = (r, rows) => (1 + il('loot')) * waveM(V.wave) * (rows - r) * (1 + 0.5 * I.medals);
const aPos = a => ({ x: V.ox + a.c * 9, y: V.oy + a.r * 7 });
const iKeys = { l: 0, r: 0 };
function newWave() {
  const w = V.wave,
    rows = Math.min(5, 2 + ((w / 3) | 0)),
    cols = Math.min(8, 5 + ((w / 4) | 0)),
    hp = Math.ceil(1.12 ** Math.min(w, 45));
  V.aliens = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) V.aliens.push({ r, c, hp, mhp: hp, hit: 0, alive: 1 });
  V.hp = hp;
  V.rows = rows;
  V.cols = cols;
  V.ox = 50 - (cols - 1) * 4.5;
  V.oy = 12;
  V.dir = 1;
  V.ab = [];
  V.pb = [];
  V.aft = 0;
  const n = il('shield');
  V.bunk = Array.from({ length: n }, (_, i) => ({ x: ((i + 1) * 100) / (n + 1), hp: 8 }));
}
function iStart() {
  Object.assign(V, {
    playing: true,
    paused: false,
    wave: 1,
    lives: 3 + il('lives'),
    ship: { x: 50 },
    inv: 0,
    fireCd: 300,
    ufo: null,
    ufoT: ufoEvery(il('ufo')) * 1000,
    eT: 0,
    eDir: 0,
    tx: null,
  });
  newWave();
  bus.emit('insert', 'invasores');
}
function iInsert() {
  if (V.playing || V.flash > 0) return;
  if (!spendFicha('invasores')) {
    toast('No te quedan fichas suficientes para Invaders.');
    return;
  }
  iStart();
}
function iOver() {
  V.playing = false;
  V.flash = 900;
  bus.emit('over', 'invasores');
}
function iEarn(v) {
  I.pts += v;
  I.total += v;
  earnT('invasores', tq(BAL.iRatio, v), iAuto());
}
function iPilot(dt, errL) {
  V.eT -= dt;
  if (V.eT > 0) return V.eDir;
  V.eT = Math.max(40, 160 / (1 + 0.25 * il('exp')));
  const x = V.ship.x;
  if (Math.random() * 100 < iErr[Math.min(6, errL)]) {
    V.eDir = [-1, 0, 1][(Math.random() * 3) | 0];
    return V.eDir;
  }
  let tx = x;
  const al = V.aliens.filter(a => a.alive);
  if (V.ufo && Math.random() < 0.5) tx = V.ufo.x + V.ufo.d * 6;
  else if (al.length) {
    let best = null,
      bs = -1e9;
    for (const a of al) {
      const p = aPos(a),
        sc = p.y * 2 - Math.abs(p.x - x);
      if (sc > bs) {
        bs = sc;
        best = p;
      }
    }
    tx = best.x;
  }
  for (const k of V.bunk)
    if (k.hp > 0 && Math.abs(tx - k.x) < 6.5) {
      tx = k.x + (tx < k.x ? -7 : 7);
      break;
    }
  const want = Math.abs(tx - x) < 1.5 ? 0 : Math.sign(tx - x),
    sp = 60 * (1 + 0.25 * il('exp')),
    bs = 38 + Math.min(V.wave, 20);
  const risk = xx => {
    let r = 0;
    for (const bl of V.ab) {
      const t = (89 - bl.y) / bs;
      if (t < -0.05 || t > 0.7) continue;
      if (Math.abs(bl.x - xx) < 5.2) r += 1 / (t + 0.08);
    }
    return r;
  };
  const cl = v => Math.max(5, Math.min(95, v));
  let best = want,
    bv = 1e9;
  for (const dd of [want, 0, -1, 1]) {
    const r = risk(cl(x + dd * sp * 0.1)) + risk(cl(x + dd * sp * 0.22)) + 0.5 * risk(cl(x + dd * sp * 0.35));
    if (r < bv - 1e-6) {
      bv = r;
      best = dd;
    }
  }
  V.eDir = best;
  return V.eDir;
}
function waveClear() {
  const v = starVal(0, V.rows) * 5 * V.wave;
  iEarn(v);
  bus.emit('iwave', V.wave, v);
  V.wave++;
  if (V.wave > I.best) I.best = V.wave;
  newWave();
}
function iUpd(dt) {
  while (dt > 0) {
    const d = Math.min(dt, 20);
    iStep(d);
    dt -= d;
  }
}
function iStep(dt) {
  if (V.flash > 0) {
    V.flash -= dt;
    return;
  }
  if (!V.playing) {
    if (iAuto() && spendFicha('invasores')) iStart();
    return;
  }
  const auto = iAuto();
  if (!auto && V.paused) return;
  const s = dt / 1000;
  let mv;
  if (auto) mv = iPilot(dt, il('exp'));
  else if (V.tx != null) mv = Math.abs(V.tx - V.ship.x) < 1.2 ? 0 : Math.sign(V.tx - V.ship.x);
  else mv = iKeys.r - iKeys.l;
  const sp = auto ? 60 * (1 + 0.25 * il('exp')) * boost() : 55;
  V.ship.x = Math.max(5, Math.min(95, V.ship.x + mv * sp * s));
  V.fireCd -= dt;
  if (V.fireCd <= 0) {
    V.fireCd = fireMs(il('rate')) / (auto ? boost() : 1);
    const n = 1 + il('multi'),
      dm = 1 + il('dmg');
    for (let k = 0; k < n; k++) V.pb.push({ x: V.ship.x + (k - (n - 1) / 2) * 3, y: 87, d: dm });
    for (let i = 0; i < il('drones'); i++)
      V.pb.push({
        x: Math.max(2, Math.min(98, V.ship.x + (i % 2 ? 1 : -1) * (9 + 5 * (i >> 1)))),
        y: 90,
        d: dm,
        dr: 1,
      });
    bus.emit('shot');
  }
  for (const b of V.pb) b.y -= 130 * s;
  const al = V.aliens.filter(a => a.alive);
  if (!al.length) return waveClear();
  const frac = 1 - al.length / (V.rows * V.cols),
    vx = Math.min(40, (6 + Math.min(V.wave, 20) * 0.8) * (1 + frac * 1.6));
  V.ox += V.dir * vx * s;
  let mn = 1e9,
    mx = -1e9,
    my = 0;
  for (const a of al) {
    const p = aPos(a);
    mn = Math.min(mn, p.x);
    mx = Math.max(mx, p.x);
    my = Math.max(my, p.y);
  }
  if ((mx + 4 > 97 && V.dir > 0) || (mn - 4 < 3 && V.dir < 0)) {
    V.dir *= -1;
    V.oy += 3;
  }
  if (my + 3 >= 82) {
    V.lives = 0;
    bus.emit('ihit');
    return iOver();
  }
  V.aft += dt;
  const fr = 1000 / Math.min(1.8, 0.5 + Math.min(V.wave, 20) * 0.06);
  while (V.aft >= fr) {
    V.aft -= fr;
    const cols = [...new Set(al.map(a => a.c))],
      c = cols[(Math.random() * cols.length) | 0];
    let low = null;
    for (const a of al) if (a.c === c && (!low || a.r > low.r)) low = a;
    const p = aPos(low);
    V.ab.push({ x: p.x, y: p.y + 3 });
  }
  const bv = (38 + Math.min(V.wave, 20)) * s;
  for (const b of V.ab) {
    b.y += bv;
    for (const k of V.bunk)
      if (k.hp > 0 && Math.abs(b.x - k.x) < 6 && b.y > 75 && b.y < 80) {
        k.hp--;
        b.y = 200;
      }
  }
  if (V.inv > 0) V.inv -= dt;
  else
    for (const b of V.ab)
      if (Math.abs(b.x - V.ship.x) < 4.5 && b.y > 86 && b.y < 94) {
        b.y = 200;
        V.lives--;
        V.inv = 1500;
        V.ab = [];
        bus.emit('ihit');
        if (V.lives <= 0) return iOver();
        break;
      }
  V.ab = V.ab.filter(b => b.y < 100);
  for (const a of al) if (a.hit > 0) a.hit -= dt;
  for (const b of V.pb) {
    if (b.y < 0) continue;
    for (const k of V.bunk)
      if (k.hp > 0 && Math.abs(b.x - k.x) < 5.5 && b.y > 74 && b.y < 80) {
        k.hp -= 0.34;
        b.y = -10;
        break;
      }
    if (b.y < 0) continue;
    for (const a of al) {
      if (!a.alive) continue;
      const p = aPos(a);
      if (Math.abs(b.x - p.x) < 3.8 && Math.abs(b.y - p.y) < 3.2) {
        a.hp -= b.d;
        a.hit = 110;
        b.y = -10;
        if (a.hp > 0) bus.emit('ispark', p.x, p.y + 2);
        if (a.hp <= 0) {
          a.alive = 0;
          const v = starVal(a.r, V.rows);
          iEarn(v);
          iCount(1);
          bus.emit('ikill', p.x, p.y, v, a.r);
        }
        break;
      }
    }
    if (V.ufo && b.y > 0 && Math.abs(b.x - V.ufo.x) < 6 && Math.abs(b.y - V.ufo.y) < 3.5) {
      const v = starVal(0, V.rows) * 20 * (1 + il('ufo'));
      iEarn(v);
      iCount(10);
      bus.emit('iufo', V.ufo.x, V.ufo.y, v);
      V.ufo = null;
      b.y = -10;
    }
  }
  V.pb = V.pb.filter(b => b.y > 0);
  if (V.ufo) {
    V.ufo.x += V.ufo.d * 28 * s;
    if (V.ufo.x < -8 || V.ufo.x > 108) V.ufo = null;
  } else {
    V.ufoT -= dt;
    if (V.ufoT <= 0) {
      V.ufoT = ufoEvery(il('ufo')) * 1000;
      const d = Math.random() < 0.5 ? 1 : -1;
      V.ufo = { x: d > 0 ? -6 : 106, y: 6, d };
      bus.emit('ufoIn');
    }
  }
}
