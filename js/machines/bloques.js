// Máquina 2: Bloques. K = progreso guardado (puntos, mejoras KU, cristales); boards = tableros en juego.
// ================= máquina: Bloques =================
const SH = {
  I: [[1, 1, 1, 1]],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
  ],
};
const TY = Object.keys(SH),
  PCOL = [0x4fd6e8, 0xf2d14e, 0xb36ad9, 0x6fd46a, 0xe8504a, 0x4f7be8, 0xf29a3e];
const rot = m => m[0].map((_, c) => m.map(r => r[c]).reverse());
const ROTS = TY.map(t => {
  const o = [];
  let m = SH[t];
  for (let i = 0; i < 4; i++) {
    const k = JSON.stringify(m);
    if (!o.some(z => JSON.stringify(z) === k)) o.push(m);
    m = rot(m);
  }
  return o;
});
const aiMs = l => Math.max(60, 300 * 0.7 ** l);
const err = l => [8, 5, 3, 1, 0, 0][Math.min(5, l)];
const KU = [
  {
    id: 'val',
    n: 'Ladrillo macizo',
    s: 'val',
    d: l => `Cada línea vale ${1 + l} × ancho del tablero`,
    b: 15,
    g: 2.8,
    max: 15,
  },
  {
    id: 'width',
    n: 'Tablero grande',
    s: 'size',
    d: l =>
      `Tablero de ${7 + l}×${15 + l} desde la siguiente partida: líneas que valen más; la partida cuesta ${1 + ((l + 1) >> 1)} fichas`,
    b: 150,
    g: 7,
    max: 6,
  },
  {
    id: 'combo',
    n: 'Combo',
    s: 'combo',
    d: l =>
      l ? `+${50 * l} % por cada línea extra hecha a la vez` : 'Premio por hacer varias líneas a la vez',
    b: 300,
    g: 4.5,
    max: 10,
  },
  {
    id: 'prize',
    n: 'Líneas premiadas',
    s: 'ficha',
    d: l =>
      l
        ? `Algunas líneas te devuelven una ficha: hasta ${l} por partida (siguiente: ${l + 1})`
        : 'Algunas líneas te devuelven una ficha (1 por partida)',
    b: 150,
    g: 3,
    max: 3,
  },
  {
    id: 'exp',
    n: 'Experiencia de Dani',
    s: 'brain',
    need: 1,
    emp: 1,
    d: l =>
      `Dani coloca una pieza cada ${((2 * aiMs(l)) / 1000).toFixed(2).replace('.', ',')} s y se equivoca el ${err(l)} % (siguiente: ${((2 * aiMs(l + 1)) / 1000).toFixed(2).replace('.', ',')} s y ${err(l + 1)} %)`,
    b: 2000,
    g: 6,
    max: 5,
  },
  {
    id: 'boards',
    n: 'Más tableros',
    s: 'boards',
    d: l => `Otro tablero con su propio empleado (tienes ${1 + l}). Cada uno gasta sus fichas`,
    b: 50000,
    g: 2,
    max: 5,
    need: 1,
  },
];
let K,
  boards = [],
  kpaused = false,
  kHold = null,
  kSel = 0; // tablero que se ve en grande y que manejas tú (los demás los juega la máquina)
const kFresh = () => ({ pts: 0, run: 0, total: 0, gems: 0, best: 0, autoOn: true, up: {} });
const kl = id => K.up[id] || 0;
const lineVal = () => 3 * (1 + kl('val')) * (6 + kl('width')) * (1 + 0.5 * K.gems);
const kHired = () => !!A.hired.bloques;
const kMain = () => boards[kSel] || boards[0];
const isAI = b => b !== kMain() || (kHired() && K.autoOn);
// Cambiar de tablero (Q y R, LB y RB, o tocando uno pequeño). El que dejas sigue jugando solo.
function kSwitch(d, to) {
  if (boards.length < 2) return;
  kSel = to != null ? to : (kSel + d + boards.length) % boards.length;
  kpaused = false;
  kHold = null;
  const b = kMain();
  if (!isAI(b)) b.plan = null;
  bus.emit('kswitch', kSel);
}
function mk(i) {
  const w = 6 + kl('width'),
    h = 14 + kl('width');
  return {
    i,
    w,
    h,
    g: new Uint8Array(w * h),
    cur: null,
    next: (Math.random() * 7) | 0,
    score: 0,
    lines: 0,
    acc: 0,
    plan: null,
    flash: 0,
    playing: false,
  };
}
function build() {
  const n = 1 + kl('boards'),
    w = 6 + kl('width');
  boards = Array.from({ length: n }, (_, i) =>
    boards[i] && (boards[i].w === w || boards[i].playing || boards[i].flash > 0) ? boards[i] : mk(i),
  );
}
function fresh(b) {
  if (b.w === 6 + kl('width')) return b;
  const nb = mk(b.i);
  boards[b.i] = nb;
  return nb;
}
function hit(b, m, x, y) {
  for (let r = 0; r < m.length; r++)
    for (let c = 0; c < m[r].length; c++) {
      if (!m[r][c]) continue;
      const gx = x + c,
        gy = y + r;
      if (gx < 0 || gx >= b.w || gy >= b.h) return true;
      if (gy >= 0 && b.g[gy * b.w + gx]) return true;
    }
  return false;
}
function spawn(b) {
  const t = b.next;
  b.next = (Math.random() * 7) | 0;
  const m = ROTS[t][0];
  b.cur = { t, m, r: 0, x: (b.w - m[0].length) >> 1, y: 0 };
  b.plan = null;
  b.acc = 0;
  if (hit(b, m, b.cur.x, 0)) kOver(b);
}
function kOver(b) {
  if (b.score > K.best) K.best = b.score;
  b.flash = 800;
  b.cur = null;
  b.playing = false;
  bus.emit('over', 'bloques', b.i);
}
function kStart(b) {
  b.fp = 0;
  b.g.fill(0);
  b.score = 0;
  b.lines = 0;
  b.playing = true;
  spawn(b);
  bus.emit('insert', 'bloques', b.i);
}
function lock(b) {
  const { m, x, y, t } = b.cur;
  let top = false;
  for (let r = 0; r < m.length; r++)
    for (let c = 0; c < m[r].length; c++)
      if (m[r][c]) {
        const gy = y + r;
        if (gy < 0) top = true;
        else b.g[gy * b.w + x + c] = t + 1;
      }
  if (top) return kOver(b);
  const rows = [],
    ng = new Uint8Array(b.w * b.h);
  let wr = b.h - 1;
  for (let r = b.h - 1; r >= 0; r--) {
    let full = true;
    for (let c = 0; c < b.w; c++)
      if (!b.g[r * b.w + c]) {
        full = false;
        break;
      }
    if (full) {
      rows.push(r);
      continue;
    }
    ng.set(b.g.subarray(r * b.w, r * b.w + b.w), wr * b.w);
    wr--;
  }
  b.g = ng;
  const k = rows.length;
  if (k) {
    K.lp = (K.lp || 0) + (k >= 4 ? 40 : k);
    {
      const clean = b.g.every(v => !v);
      if (k >= 4 || clean) {
        const base = (clean ? 300 : 40) * (b.w - 5),
          f = clean ? 10 : 3;
        A.fichas += f;
        earnT('bloques', base, isAI(b));
        bus.emit(
          'kjack',
          b.i,
          clean ? 'clean' : 'four',
          base * tMult() * BAL.tier.bloques * presT('bloques') * (isAI(b) ? share() : 1),
          f,
        );
      }
    }
    while (K.gems < BAL.presCap && K.lp >= gemNeed(K.gems + 1)) {
      K.gems++;
      bus.emit('badge', 'bloques', 'CRISTAL');
    }
    for (let j = 0; j < k; j++)
      if ((b.fp || 0) < kl('prize') && Math.random() < 0.1) {
        A.fichas++;
        b.fp = (b.fp || 0) + 1;
        bus.emit('fichaPick', 'bloques', b.i);
      }
    const v = lineVal() * k * (1 + 0.5 * kl('combo') * (k - 1));
    K.pts += v;
    K.run += v;
    K.total += v;
    b.score += v;
    b.lines += k;
    earnT('bloques', tq(BAL.kRatio, v), isAI(b));
    if (b.score > K.best) K.best = b.score;
    bus.emit('lines', b.i, rows, v);
  }
  spawn(b);
}
const landY = (b, m, x, y) => {
  while (!hit(b, m, x, y + 1)) y++;
  return y;
};
function drop(b) {
  b.cur.y = landY(b, b.cur.m, b.cur.x, b.cur.y);
  lock(b);
}
function fall(b) {
  if (!hit(b, b.cur.m, b.cur.x, b.cur.y + 1)) b.cur.y++;
  else lock(b);
}
function think(b) {
  const { t, y } = b.cur,
    w = b.w,
    h = b.h,
    c = [];
  for (const m of ROTS[t])
    for (let x = -1; x <= w - m[0].length + 1; x++) {
      if (hit(b, m, x, y)) continue;
      const ly = landY(b, m, x, y),
        g = b.g.slice();
      for (let r = 0; r < m.length; r++)
        for (let q = 0; q < m[r].length; q++) if (m[r][q] && ly + r >= 0) g[(ly + r) * w + x + q] = 1;
      const keep = [];
      let lines = 0;
      for (let r = 0; r < h; r++) {
        let f = true;
        for (let q = 0; q < w; q++)
          if (!g[r * w + q]) {
            f = false;
            break;
          }
        if (f) lines++;
        else keep.push(r);
      }
      const H = keep.length;
      let agg = 0,
        holes = 0,
        bump = 0,
        prev = -1,
        mx = 0,
        well = 0;
      for (let q = 0; q < w; q++) {
        let ht = 0,
          seen = false;
        for (let r = 0; r < H; r++) {
          if (g[keep[r] * w + q]) {
            if (!seen) {
              ht = H - r;
              seen = true;
            }
          } else if (seen) holes++;
        }
        agg += ht;
        mx = Math.max(mx, ht);
        if (q < w - 1) {
          if (prev >= 0) bump += Math.abs(ht - prev);
          prev = ht;
        } else well = ht;
      }
      // con el tablero bajo, Dani deja la columna de la derecha libre y prefiere esperar a hacer líneas de 4
      const safe = mx < h * 0.45,
        lv = safe ? (lines >= 4 ? 10 : -0.6 * lines) : 0.76 * lines;
      c.push({ m, x, s: -0.51 * agg + lv - 0.36 * holes - 0.18 * bump });
    }
  if (!c.length) return null;
  if (Math.random() * 100 < err(kl('exp'))) return c[(Math.random() * c.length) | 0];
  return c.reduce((a, z) => (z.s > a.s ? z : a));
}
function aiStep(b) {
  if (!b.cur) return;
  const cu = b.cur;
  if (!b.plan) {
    const p = (b.plan = think(b) || { m: cu.m, x: cu.x });
    if (!hit(b, p.m, cu.x, cu.y)) cu.m = p.m;
    while (cu.x !== p.x) {
      const dx = Math.sign(p.x - cu.x);
      if (hit(b, cu.m, cu.x + dx, cu.y)) break;
      cu.x += dx;
    }
    return;
  }
  drop(b);
}
function kUpd(b, dt) {
  if (b.flash > 0) {
    b.flash -= dt;
    if (b.flash <= 0) {
      b.g.fill(0);
    }
    return;
  }
  if (!b.playing) {
    if (isAI(b) && spendFicha('bloques')) kStart(fresh(b));
    return;
  }
  if (isAI(b)) {
    b.acc += dt;
    const m = aiMs(kl('exp')) / boost();
    let n = 0;
    while (b.acc >= m && n++ < 60 && b.playing) {
      b.acc -= m;
      aiStep(b);
    }
  } else if (!kpaused) {
    const gv = 1000;
    b.acc += dt;
    while (b.acc >= gv && b.playing) {
      b.acc -= gv;
      fall(b);
    }
  }
}
function kAct(a) {
  let b = kMain();
  if (kHired() && K.autoOn) {
    K.autoOn = false;
    b.plan = null;
  }
  if (!b.playing) {
    if (b.flash > 0) return;
    if (!spendFicha('bloques')) {
      toast('No te quedan fichas. Espera a la caja o a Don Paco.');
      return;
    }
    b = fresh(b);
    kStart(b);
    kpaused = false;
    return;
  }
  if (kpaused) {
    kpaused = false;
    return;
  }
  const cu = b.cur;
  if (!cu) return;
  if (a === 'l' || a === 'r') {
    const dx = a === 'l' ? -1 : 1;
    if (!hit(b, cu.m, cu.x + dx, cu.y)) {
      cu.x += dx;
      play('move');
    }
  } else if (a === 'rot') {
    const rs = ROTS[cu.t],
      nr = (cu.r + 1) % rs.length,
      m = rs[nr];
    for (const k of [0, -1, 1, -2, 2])
      if (!hit(b, m, cu.x + k, cu.y)) {
        cu.m = m;
        cu.r = nr;
        cu.x += k;
        play('rot');
        break;
      }
  } else if (a === 'down') {
    fall(b);
    b.acc = 0;
  } else if (a === 'drop') {
    play('drop');
    drop(b);
  }
}
