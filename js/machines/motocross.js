// Máquina 6: Motocross. MO = progreso guardado (puntos, mejoras MU, trofeos); MX = partida en curso.
// La pista es un mapa de alturas (MX.hm) con rampas; cada salto guarda dónde debe caer (MX.feat).
// ================= Motocross =================
const mVmax = l => 19 * (1 + 0.08 * l),
  mTol = l => 25 + 4 * l,
  mImp = l => 15 + 1.5 * l,
  mLean = l => 230 * (1 + 0.15 * l),
  mErr = [5, 3, 2, 1, 0, 0];
const MU = [
  {
    id: 'spon',
    n: 'Dorsal',
    s: 'loot',
    d: l => `+1 punto base cada 10 metros (ahora ${1 + l})`,
    b: 60,
    g: 1.9,
    max: 20,
  },
  {
    id: 'motor',
    n: 'Motor',
    s: 'speed',
    d: l =>
      `Velocidad ${Math.round(mVmax(l) * 3.6)} km/h: saltas más alto y pasas más tiempo en el aire (siguiente: ${Math.round(mVmax(l + 1) * 3.6)} km/h)`,
    b: 200,
    g: 5,
    max: 6,
  },
  {
    id: 'susp',
    n: 'Suspensión',
    s: 'susp',
    d: l =>
      `Aguantas aterrizajes con ${mTol(l)}° de inclinación y caídas más duras (siguiente: ${mTol(l + 1)}°)`,
    b: 300,
    g: 5,
    max: 5,
  },
  {
    id: 'lean',
    n: 'Agilidad',
    s: 'flip',
    d: l =>
      `Giras la moto en el aire a ${Math.round(mLean(l))}°/s (siguiente: ${Math.round(mLean(l + 1))}°/s). Una vuelta entera en el aire es un mortal`,
    b: 600,
    g: 3.8,
    max: 8,
  },
  {
    id: 'ramps',
    n: 'Rampas altas',
    s: 'ramp',
    d: l => `Rampas un ${12 * l} % más altas: más tiempo en el aire (siguiente: ${12 * (l + 1)} %)`,
    b: 800,
    g: 5,
    max: 5,
  },
  {
    id: 'trick',
    n: 'Acrobacias',
    s: 'trick',
    d: l => `Cada mortal vale ×${30 * (1 + l)} diez metros (siguiente: ×${30 * (2 + l)})`,
    b: 2000,
    g: 5,
    max: 5,
  },
  {
    id: 'helmet',
    n: 'Cascos de repuesto',
    s: 'helmet',
    d: l => `Empiezas con ${3 + l} cascos y cada caída gasta uno (siguiente: ${4 + l})`,
    b: 5000,
    g: 20,
    max: 2,
  },
  {
    id: 'exp',
    n: 'Experiencia de Toni',
    s: 'brain',
    need: 1,
    emp: 1,
    d: l =>
      `Toni clava más los aterrizajes y se despista el ${mErr[l]} %. Al principio solo hace mortales cuando le sobra tiempo; con experiencia gira un ${10 * l} % más rápido y se arriesga a apurar el salto (siguiente: se despista el ${mErr[l + 1]} % y gira un ${10 * (l + 1)} % más rápido)`,
    b: 50000,
    g: 5,
    max: 5,
  },
];
let MO,
  MX = { playing: false, flash: 0, hm: [0], h0: 0, gx: 0, x: 0, y: 0, v: 0, a: 0, lives: 3, lap: 1 };
const mFresh = () => ({ pts: 0, total: 0, best: 0, tro: 0, jumps: 0, autoOn: true, up: {} });
const ml_ = id => MO.up[id] || 0;
const mAuto = () => !!(A.hired.moto && MO.autoOn);
const troNeed = n => (n < 1 ? 0 : 40 * n * n);
const lapM = t => 1 + 0.5 * (Math.min(t, 20) - 1);
// Racha: aterrizajes limpios seguidos (+1 por salto y +1 por cada mortal). Una caída la pone a cero.
// Multiplica los puntos (hasta ×4) y los tiques (hasta ×2,5) de Motocross.
const STREAK_CAP = 50;
const streakPts = () => 1 + 0.06 * Math.min(MX.streak || 0, STREAK_CAP);
const streakTq = () => 1 + 0.03 * Math.min(MX.streak || 0, STREAK_CAP);
const mVal = () => (1 + ml_('spon')) * lapM(MX.lap) * (1 + 0.5 * MO.tro) * streakPts();
const mKeys = { l: 0, r: 0, g: 0 };
const MG = 26,
  D2R = Math.PI / 180;
function mH(x) {
  const i = Math.floor(x),
    f = x - i,
    a = MX.hm[i - MX.h0],
    b = MX.hm[i + 1 - MX.h0];
  return a == null ? 0 : a + ((b == null ? a : b) - a) * f;
}
function mSl(x) {
  const i = Math.floor(x),
    a = MX.hm[i - MX.h0],
    b = MX.hm[i + 1 - MX.h0];
  return a == null || b == null ? 0 : b - a;
}
function mGen() {
  const P = h => {
      MX.hm.push(h);
      MX.gx++;
    },
    flat = n => {
      for (let i = 0; i < n; i++) P(0);
    },
    lp = Math.floor(MX.gx / 1000) + 1,
    d = Math.min(lp, 10),
    hk = 1 + 0.12 * ml_('ramps'),
    R = Math.random();
  flat(12 + ((Math.random() * 10) | 0));
  {
    const gapJ = R < 0.65,
      H = (gapJ ? 2.6 + 0.2 * d : 2.2 + 0.15 * d) * hk * (0.85 + Math.random() * 0.3),
      sl = 0.6 + Math.random() * 0.15,
      k = Math.max(3, Math.round(H / sl)),
      ks = H / k,
      prof = [H];
    let ti, cx, ch;
    if (gapJ) {
      const g = 4 + Math.round(d + Math.random() * 5),
        H2 = Math.max(1.8, H * 0.9),
        up = Math.ceil(H2 / 1.2),
        dn = Math.ceil(H2 / 0.5);
      for (let i = 0; i < g; i++) prof.push(0);
      for (let i = 1; i <= up; i++) prof.push((H2 * i) / up);
      for (let i = 1; i <= dn; i++) prof.push(H2 * (1 - i / dn));
      ti = g + up + Math.round(dn * 0.4);
      cx = g + up;
      ch = H2;
    } else {
      const g = 6 + d + ((Math.random() * 5) | 0),
        dn = Math.ceil(H / 0.5);
      for (let i = 0; i < g; i++) prof.push(H);
      for (let i = 1; i <= dn; i++) prof.push(H * (1 - i / dn));
      ti = g + Math.round(dn * 0.4);
      cx = g;
      ch = H;
    }
    for (let i = 1; i < k; i++) P((H * i) / k);
    const lip = MX.gx;
    prof.forEach(P);
    MX.feat.push({
      x0: lip - k,
      lip,
      ks,
      H,
      tx: lip + ti + 0.5,
      th: (prof[ti] + prof[ti + 1]) / 2,
      cx: lip + cx,
      ch,
    });
  }
}
function mStart() {
  Object.assign(MX, {
    streak: 0,
    playing: true,
    paused: false,
    hm: [],
    h0: 0,
    gx: 0,
    x: 2,
    y: 0,
    v: 6,
    vy: 0,
    a: 0,
    air: false,
    rot: 0,
    at: 0,
    lives: 3 + ml_('helmet'),
    lap: 1,
    clean: true,
    nextPay: 10,
    crashT: 0,
    plan: null,
    feat: [],
    vx: null,
  });
  for (let i = 0; i < 40; i++) {
    MX.hm.push(0);
    MX.gx++;
  }
  bus.emit('insert', 'moto');
}
function mInsert() {
  if (MX.playing || MX.flash > 0) return;
  if (!spendFicha('moto')) {
    toast('No te quedan fichas suficientes para 199 Freestyle.');
    return;
  }
  mStart();
}
function mOver() {
  MX.playing = false;
  MX.flash = 900;
  bus.emit('over', 'moto');
}
function mEarn(v) {
  MO.pts += v;
  MO.total += v;
  earnT('moto', tq(BAL.mRatio, v), mAuto());
}
function mLanding() {
  let x = MX.x,
    y = MX.y,
    vy = MX.vy,
    t = 0;
  const st = 0.01,
    vx = MX.vx != null ? MX.vx : MX.v;
  while (t < 4) {
    vy -= MG * st;
    x += vx * st;
    y += vy * st;
    t += st;
    if (y <= mH(x)) break;
  }
  return { x, t, ga: Math.atan(mSl(x)) };
}
const mTR = () => mLean(ml_('lean')) * (1 + 0.1 * Math.min(5, ml_('exp')));
function mPilot(dt) {
  if (!MX.plan) {
    const lv = Math.min(5, ml_('exp')),
      L = mLanding(),
      rate = mTR() * D2R,
      tol = mTol(ml_('susp')) * D2R,
      need = L.ga - MX.a;
    let tgt = L.ga;
    {
      const n = Math.floor((rate * (L.t - (0.42 - 0.056 * lv)) - need + 0.16 * lv * tol) / (2 * Math.PI));
      if (n > 0) tgt += 2 * Math.PI * n;
    }
    tgt +=
      Math.random() * 100 < mErr[lv]
        ? (Math.random() < 0.5 ? -1 : 1) * tol * (1.1 + Math.random() * 0.5)
        : (Math.random() - 0.5) * tol * Math.max(0.1, 0.7 - 0.12 * lv);
    MX.plan = { tgt };
  }
  const rate = mTR() * D2R,
    r = MX.plan.tgt - MX.a,
    tr = Math.max(0.06, mLanding().t - 0.08),
    wd = Math.max(-rate, Math.min(rate, r / tr));
  MX.tw = (MX.tw || 0) + (wd - (MX.tw || 0)) * Math.min(1, (dt / 1000) * 9);
  if (Math.abs(r) < 0.004) MX.tw *= 0.5;
  return MX.tw / rate;
}
function mLand() {
  const sg = mSl(MX.x),
    vn = ((MX.vx != null ? MX.vx : MX.v) * sg - MX.vy) / Math.sqrt(1 + sg * sg),
    ga = Math.atan(sg),
    raw = MX.a - ga,
    n = Math.round(raw / (2 * Math.PI)),
    diff = Math.abs(raw - n * 2 * Math.PI) / D2R,
    tol = mTol(ml_('susp')),
    air = MX.at;
  MX.a = ga;
  MX.plan = null;
  if (air < 0.35) return;
  if (diff > tol || vn > mImp(ml_('susp'))) {
    MX.lives--;
    MX.clean = false;
    MX.crashT = 1300;
    MX.v = 0;
    const lost = MX.streak || 0;
    MX.streak = 0;
    bus.emit('mcrash', MX.lives, lost);
    return;
  }
  MX.v *= 1 - (0.45 * diff) / tol;
  const fl = Math.abs(n);
  const before = MX.streak || 0;
  MX.streak = before + 1 + fl;
  MO.bestStreak = Math.max(MO.bestStreak || 0, MX.streak);
  if (Math.floor(MX.streak / 10) > Math.floor(before / 10)) bus.emit('mstreak', MX.streak);
  const perf = diff < tol / 3,
    v = mVal() * (air * 5 * (perf ? 2 : 1) + fl * 30 * (1 + ml_('trick')));
  mEarn(v);
  MO.jumps = (MO.jumps || 0) + 1 + fl * 5;
  while (MO.tro < BAL.presCap && MO.jumps >= troNeed(MO.tro + 1)) {
    MO.tro++;
    bus.emit('badge', 'moto', 'TROFEO');
  }
  bus.emit('mland', v, fl, perf);
}
function moStep(dt) {
  if (MX.flash > 0) {
    MX.flash -= dt;
    return;
  }
  if (!MX.playing) {
    if (mAuto() && spendFicha('moto')) mStart();
    return;
  }
  const auto = mAuto();
  if (!auto && MX.paused) return;
  const s = dt / 1000;
  while (MX.gx < MX.x + 90) mGen();
  if (MX.x - MX.h0 > 200) {
    MX.hm.splice(0, 100);
    MX.h0 += 100;
  }
  if (MX.crashT > 0) {
    MX.crashT -= dt;
    MX.a += s * 9;
    if (MX.crashT <= 0) {
      MX.a = Math.atan(mSl(MX.x));
      MX.y = mH(MX.x);
      MX.air = false;
      MX.v = 4;
      if (MX.lives <= 0) mOver();
    }
    return;
  }
  const vt = mVmax(ml_('motor'));
  if (!MX.air) {
    MX.v += (vt - MX.v) * Math.min(1, s * 0.9);
  }
  const dx = (MX.air && MX.vx != null ? MX.vx : MX.v) * s;
  while (MX.feat.length && MX.feat[0].lip < MX.x - 40) MX.feat.shift();
  if (!MX.air) {
    const sl = mSl(MX.x);
    MX.vy = MX.v * sl;
    const x2 = MX.x + dx,
      y2 = MX.y + MX.vy * s - (MG * s * s) / 2;
    const fl = MX.feat.find(f => f.lip > MX.x - 0.01 && f.lip <= x2);
    if (fl || mH(x2) < y2 - 0.05) {
      MX.air = true;
      MX.rot = 0;
      MX.at = 0;
      MX.plan = null;
      MX.tw = 0;
      MX.vx = null;
      const f = fl || MX.feat.find(f => Math.abs(f.lip - MX.x) < 1.5);
      if (f) {
        let vy = mVmax(ml_('motor')) * f.ks,
          vx;
        for (let k = 0; k < 12; k++) {
          const t = (vy + Math.sqrt(vy * vy + 2 * MG * Math.max(0, MX.y - f.th))) / MG;
          vx = (f.tx - MX.x) / t;
          const tc = (f.cx - MX.x) / vx;
          if (MX.y + vy * tc - (MG * tc * tc) / 2 >= f.ch + 0.5) break;
          vy *= 1.12;
        }
        MX.vy = vy;
        MX.vx = vx;
      }
    } else {
      MX.x = x2;
      MX.y = mH(x2);
      const ga = Math.atan(mSl(MX.x));
      MX.a += (ga - MX.a) * Math.min(1, s * 14);
    }
  }
  if (MX.air) {
    const inp = auto ? mPilot(dt) : mKeys.l - mKeys.r;
    const w = inp * (auto ? mTR() : mLean(ml_('lean'))) * D2R * s;
    MX.a += w;
    MX.rot += w;
    MX.at += s;
    MX.vy -= MG * s;
    MX.x += dx;
    MX.y += MX.vy * s;
    const gh = mH(MX.x);
    if (MX.y <= gh) {
      MX.y = gh;
      MX.air = false;
      mLand();
      MX.vx = null;
    }
  }
  while (MX.x >= MX.nextPay) {
    MX.nextPay += 10;
    mEarn(mVal());
  }
  if (MX.x >= MX.lap * 1000) {
    const v = mVal() * 15 * MX.lap * (MX.clean ? 3 : 1);
    mEarn(v);
    if (MX.clean) A.fichas += 5;
    bus.emit('mlap', MX.lap, v, MX.clean);
    MX.lap++;
    MX.clean = true;
    MO.best = Math.max(MO.best || 0, MX.lap);
  }
}
function moUpd(dt) {
  while (dt > 0) {
    const d = Math.min(dt, 10);
    moStep(d);
    dt -= d;
  }
}
