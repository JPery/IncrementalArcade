// Máquina 1: Serpiente. S = progreso guardado (monedas, mejoras UP, escamas); G = partida en curso.
// ================= máquina: Serpiente =================
const UP = [
  {
    id: 'juice',
    n: 'Fruta jugosa',
    s: 'juice',
    d: l => `+1 moneda base por fruta (ahora ${1 + l})`,
    b: 10,
    g: 2.99,
    max: 12,
  },
  {
    id: 'tail',
    n: 'Cola dorada',
    s: 'tail',
    d: l =>
      l
        ? `Cada segmento, hasta 40, suma +${3 * l} % al valor de la fruta (siguiente: +${3 * (l + 1)} %)`
        : 'Cuanto más larga la serpiente, más vale cada fruta: +3 % por segmento, hasta 40',
    b: 40,
    g: 3.91,
    max: 10,
  },
  {
    id: 'streak',
    n: 'Racha',
    s: 'combo',
    d: l =>
      l
        ? `Cada fruta comida seguida (en menos de 30 pasos) suma +${10 * l} %, hasta 10 seguidas`
        : 'Las frutas comidas seguidas valen más',
    b: 40,
    g: 4.36,
    max: 5,
  },
  {
    id: 'gold',
    n: 'Fruta dorada',
    s: 'gold',
    d: l =>
      l
        ? `El ${3 * l} % de las frutas salen doradas y valen ×${4 + l} (siguiente: ${3 * (l + 1)} % y ×${5 + l})`
        : 'Empiezan a salir frutas doradas que valen ×5',
    b: 80,
    g: 5.18,
    max: 5,
  },
  {
    id: 'fruits',
    n: 'Huerto',
    s: 'fruits',
    d: l =>
      l
        ? `${1 + l} frutas en pantalla y hasta ${l} ${l > 1 ? 'fichas sueltas' : 'ficha suelta'} por partida (siguiente: ${2 + l} y ${l + 1})`
        : 'Una fruta más en pantalla y, de vez en cuando, una ficha suelta para comerte',
    b: 80,
    g: 6.9,
    max: 5,
  },
  {
    id: 'lizard',
    n: 'Cola de lagartija',
    s: 'lizard',
    d: l =>
      l
        ? `Te salva ${l} ${l > 1 ? 'veces' : 'vez'} por partida: al morderte pierdes la cola, no la partida`
        : 'Al morderte pierdes la cola en vez de la partida (una vez por partida)',
    b: 250,
    g: 10.35,
    max: 3,
  },
  {
    id: 'size',
    n: 'Pantalla grande',
    s: 'size',
    d: l =>
      `Tablero de ${17 + 2 * l}×${17 + 2 * l}: partidas más largas, pero cada una cuesta ${2 + l} fichas`,
    b: 2000,
    g: 13.81,
    max: 4,
  },
  {
    id: 'exp',
    n: 'Experiencia de Lucía',
    s: 'brain',
    need: 1,
    emp: 1,
    d: l =>
      `Lucía da un paso cada ${Math.round(lucMs(l))} ms y se despista el ${BAL.sErr[l]} % (siguiente: ${Math.round(lucMs(l + 1))} ms y ${BAL.sErr[l + 1]} %)`,
    b: 150,
    g: 5.75,
    max: 5,
  },
];
const ucost = (u, l) => Math.ceil(u.b * u.g ** l);
const sGain = () => Math.max(0, Math.min(BAL.presCap - S.scales, Math.floor(Math.cbrt(S.run / BAL.sPres))));
const kGain = () => Math.max(0, Math.min(BAL.presCap - K.gems, Math.floor(Math.cbrt(K.run / BAL.kPres))));
const gemNeed = n => (n < 1 ? 0 : Math.round(150 * n * n));
const scaleNeed = n => (n < 1 ? 0 : n);
function known(id) {
  if (A.owned[id] || (A.seen && A.seen[id])) return true;
  const m = MA.find(z => z.id === id);
  if (!m || A.tiques < (m.unlock || 0)) return false;
  (A.seen || (A.seen = {}))[id] = 1;
  bus.emit('reveal', id);
  return true;
}
const mN = m => (known(m.id) ? m.n : '???');
function hireLock(id) {
  return A.owned[id] ? '' : 'Primero abre esta máquina';
}
const keepEmp = (up, defs) => {
  const o = {};
  for (const u of defs) if (u.emp && up[u.id]) o[u.id] = up[u.id];
  return o;
};
let S,
  G = { playing: false, flash: 0, q: [], pops: [] },
  sacc = 0;
const sFresh = () => ({ coins: 0, run: 0, total: 0, scales: 0, best: 3, autoOn: true, up: {} });
const sl = id => S.up[id] || 0;
const N = () => 15 + 2 * sl('size');

const sAuto = () => !!(A.hired.serpiente && S.autoOn);
const lucMs = l => Math.max(26, 110 * 0.75 ** l);
const sTickMs = () => (sAuto() ? lucMs(sl('exp')) / boost() : 150);
const tailM = () => 1 + 0.02 * sl('tail') * Math.min(G.snake.length, 40);
const fruitVal = g => (1 + sl('juice')) * tailM() * (g ? 4 + sl('gold') : 1) * (1 + 0.5 * S.scales);
const DIRS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];
const step = (p, d, n) => ({ x: (p.x + d.x + n) % n, y: (p.y + d.y + n) % n });
function newSnake() {
  const n = N(),
    c = n >> 1;
  G.snake = [
    { x: c, y: c },
    { x: c - 1, y: c },
    { x: c - 2, y: c },
  ];
  G.dir = { x: 1, y: 0 };
  G.q = [];
  G.fruits = [];
  fill();
}
const free = (x, y) =>
  !G.snake.some(s => s.x === x && s.y === y) && !G.fruits.some(f => f.x === x && f.y === y);
function fill() {
  const n = N(),
    want = 1 + sl('fruits');
  let t = 0;
  while (G.fruits.length < want && t++ < 500) {
    const x = (Math.random() * n) | 0,
      y = (Math.random() * n) | 0;
    if (free(x, y)) {
      const c = (G.coins || 0) < sl('fruits') && !G.fruits.some(z => z.c) && Math.random() < 0.04;
      G.fruits.push({ x, y, c, g: !c && Math.random() < 0.03 * sl('gold') });
    }
  }
}
function blocked(n, body) {
  const b = new Uint8Array(n * n);
  for (let i = 0; i < body.length - 1; i++) b[body[i].y * n + body[i].x] = 1;
  return b;
}
function area(st, b, n, cap) {
  const seen = new Uint8Array(n * n),
    s = [st];
  seen[st.y * n + st.x] = 1;
  let c = 0;
  while (s.length && c < cap) {
    const p = s.pop();
    c++;
    for (const d of DIRS) {
      const q = step(p, d, n),
        i = q.y * n + q.x;
      if (!b[i] && !seen[i]) {
        seen[i] = 1;
        s.push(q);
      }
    }
  }
  return c;
}
function pilot() {
  const n = N(),
    h = G.snake[0],
    b = blocked(n, G.snake),
    len = G.snake.length;
  const prev = new Int16Array(n * n).fill(-1),
    first = new Int8Array(n * n).fill(-1),
    Q = [h];
  prev[h.y * n + h.x] = 0;
  let goal = -1;
  const isF = (x, y) => G.fruits.some(f => f.x === x && f.y === y);
  for (let qi = 0; qi < Q.length && goal < 0; qi++) {
    const p = Q[qi];
    for (let k = 0; k < 4; k++) {
      const q = step(p, DIRS[k], n),
        i = q.y * n + q.x;
      if (b[i] || prev[i] !== -1) continue;
      prev[i] = 1;
      first[i] = p === h ? k : first[p.y * n + p.x];
      if (isF(q.x, q.y)) {
        goal = i;
        break;
      }
      Q.push(q);
    }
  }
  const safe = k => {
    const q = step(h, DIRS[k], n);
    if (b[q.y * n + q.x]) return -1;
    return area(q, b, n, len + 2);
  };
  if (goal >= 0) {
    const k = first[goal];
    if (safe(k) > len) return DIRS[k];
  }
  let best = null,
    bs = -1;
  for (let k = 0; k < 4; k++) {
    if (DIRS[k].x === -G.dir.x && DIRS[k].y === -G.dir.y) continue;
    const s = safe(k);
    if (s > bs) {
      bs = s;
      best = DIRS[k];
    }
  }
  return best || G.dir;
}
function randDir() {
  const n = N(),
    b = blocked(n, G.snake),
    o = DIRS.filter(d => !(d.x === -G.dir.x && d.y === -G.dir.y)),
    ok = o.filter(d => {
      const q = step(G.snake[0], d, n);
      return !b[q.y * n + q.x];
    });
  const p = ok.length ? ok : o;
  return p[(Math.random() * p.length) | 0];
}
function sTick() {
  const n = N();
  if (sAuto()) G.dir = Math.random() * 100 < BAL.sErr[Math.min(6, sl('exp'))] ? randDir() : pilot();
  else if (G.q.length) G.dir = G.q.shift();
  const nx = step(G.snake[0], G.dir, n);
  G.tk = (G.tk || 0) + 1;
  const bi = G.snake.slice(0, -1).findIndex(s => s.x === nx.x && s.y === nx.y);
  if (bi >= 0) {
    if (G.lives > 0) {
      G.lives--;
      G.snake = G.snake.slice(0, Math.max(1, bi));
      bus.emit('cut', G.lives);
    } else return sDie();
  }
  G.snake.unshift(nx);
  const fi = G.fruits.findIndex(f => f.x === nx.x && f.y === nx.y);
  if (fi >= 0) {
    const f = G.fruits.splice(fi, 1)[0];
    G.streak = G.tk - (G.lastEat ?? -99) <= 30 ? (G.streak || 0) + 1 : 0;
    G.lastEat = G.tk;
    const v = fruitVal(f.g) * (1 + 0.1 * sl('streak') * Math.min(G.streak, 10));
    if (f.c) {
      A.fichas++;
      G.coins = (G.coins || 0) + 1;
      bus.emit('fichaPick', 'serpiente');
    }
    S.coins += v;
    S.run += v;
    S.total += v;
    earnT('serpiente', tq(BAL.sRatio, v), sAuto());
    bus.emit('eat', f, v, sl('streak') ? G.streak : 0);
    if (G.snake.length > S.best) S.best = G.snake.length;
    fill();
    if (G.snake.length >= n * n - 1) {
      const jt = 150 * (1 + sl('size')) ** 2;
      S.coins += v * 50;
      S.run += v * 50;
      A.fichas += 10;
      S.fulls = (S.fulls || 0) + 1;
      while (S.scales < BAL.presCap && S.fulls >= scaleNeed(S.scales + 1)) {
        S.scales++;
        bus.emit('badge', 'serpiente', 'ESCAMA');
      }
      earnT('serpiente', jt, sAuto());
      bus.emit('jackpot', jt * tMult() * (sAuto() ? share() : 1));
      toast(
        `Uróboros: ¡la serpiente se ha mordido la cola! Súper premio: +${fmt(jt * tMult() * (sAuto() ? share() : 1))} tiques y +10 fichas`,
      );
      const keep = G.lives;
      newSnake();
      G.lives = keep;
    }
  } else G.snake.pop();
}
function sDie() {
  G.flash = 700;
  G.dead = G.snake.map(s => ({ ...s }));
  G.playing = false;
  G.died = true;
  newSnake();
  bus.emit('over', 'serpiente');
}
function sStart() {
  newSnake();
  G.lives = sl('lizard');
  G.coins = 0;
  G.streak = 0;
  G.tk = 0;
  G.lastEat = -99;
  G.playing = true;
  G.paused = false;
  G.died = false;
  sacc = 0;
  bus.emit('insert', 'serpiente');
}
function sInsert() {
  if (G.playing || G.flash > 0) return;
  if (!spendFicha('serpiente')) {
    toast('No te quedan fichas. Espera a la caja o a Don Paco.');
    return;
  }
  sStart();
}
function sUpd(dt) {
  if (G.flash > 0) {
    G.flash -= dt;
    return;
  }
  if (!G.playing) {
    if (sAuto() && spendFicha('serpiente')) sStart();
    return;
  }
  if (!sAuto() && G.paused) return;
  sacc += dt;
  const m = sTickMs();
  let k = 0;
  while (sacc >= m && k++ < 40) {
    sacc -= m;
    sTick();
    if (!G.playing) break;
  }
}
function sTurn(x, y) {
  if (sAuto()) S.autoOn = false;
  if (!G.playing) {
    sInsert();
    if (!G.playing) return;
  }
  G.paused = false;
  const last = G.q.length ? G.q[G.q.length - 1] : G.dir;
  if (!(last.x === -x && last.y === -y) && !(last.x === x && last.y === y) && G.q.length < 3)
    G.q.push({ x, y });
}
