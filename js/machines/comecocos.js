// Máquina 4: Comecocos. C = progreso guardado (cocos, mejoras CU, coronas); Z = partida en curso; MZ = laberinto.
// ================= máquina: Comecocos =================
const MZ = [
  '###################',
  '#o.......#.......o#',
  '#.##.###.#.###.##.#',
  '#.................#',
  '#.##.#.#####.#.##.#',
  '#....#...#...#....#',
  '####.###.#.###.####',
  '......  HHH  ......',
  '####.#.#####.#.####',
  '#........#........#',
  '#.##.###.#.###.##.#',
  '#o##.....P.....##o#',
  '#.##.#.#####.#.##.#',
  '#.................#',
  '###################',
];
const MW = 19,
  MH = 15,
  DX = [1, 0, -1, 0],
  DY = [0, 1, 0, -1];
const mzW = (x, y) => y < 0 || y >= MH || MZ[y][((x % MW) + MW) % MW] === '#';
const pass = (x, y, d) => !mzW(x + DX[d], y + DY[d]);
const cErr = [8, 5, 3, 1, 0, 0];
const CU = [
  {
    id: 'dot',
    n: 'Coco gordo',
    s: 'cdot',
    d: l => `+1 coco base por cada uno que comes (ahora ${1 + l})`,
    b: 30,
    g: 2.2,
    max: 20,
  },
  {
    id: 'power',
    n: 'Supercoco largo',
    s: 'cpow',
    d: l =>
      `Los bichos se asustan ${(7 + 1.5 * l).toFixed(1).replace('.', ',')} s al comer un supercoco (siguiente: ${(8.5 + 1.5 * l).toFixed(1).replace('.', ',')} s)`,
    b: 120,
    g: 8.78,
    max: 6,
  },
  {
    id: 'chain',
    n: 'Cadena de bichos',
    s: 'combo',
    d: l =>
      `Cada bicho comido en el mismo susto vale el doble que el anterior, hasta ×${2 ** (l + 1)} (siguiente: ×${2 ** (l + 2)})`,
    b: 200,
    g: 14.04,
    max: 4,
  },
  {
    id: 'slow',
    n: 'Bichos lentos',
    s: 'slow',
    d: l =>
      l
        ? `Los bichos van un ${8 * l} % más despacio (siguiente: ${8 * (l + 1)} %)`
        : 'Los bichos van un poco más despacio',
    b: 300,
    g: 15.8,
    max: 4,
  },
  {
    id: 'fruit',
    n: 'Fruta bonus',
    s: 'fruits',
    d: l =>
      l
        ? `Sale una fruta en cada laberinto que vale ×${30 * l} un coco`
        : 'Aparece una fruta de premio en cada laberinto',
    b: 500,
    g: 17.55,
    max: 5,
  },
  {
    id: 'mouth',
    n: 'Boca grande',
    s: 'cmouth',
    d: l =>
      l
        ? 'Te comes también los cocos de las casillas de al lado'
        : 'Te comes también los cocos de las casillas de al lado',
    b: 5000,
    g: 1,
    max: 1,
  },
  {
    id: 'lives',
    n: 'Vida extra',
    s: 'heart',
    d: l =>
      l
        ? `Empiezas con ${3 + l} vidas y la partida cuesta ${4 + l} fichas (siguiente: ${4 + l} vidas)`
        : 'Una vida más por partida, aunque la partida pasa a costar 5 fichas',
    b: 8000,
    g: 1755.0,
    max: 2,
  },
  {
    id: 'exp',
    n: 'Experiencia de Marta',
    s: 'brain',
    need: 1,
    emp: 1,
    d: l =>
      `Marta corre un ${10 * l} % más y se despista el ${cErr[l]} % (siguiente: +${10 * (l + 1)} % y ${cErr[l + 1]} %)`,
    b: 20000,
    g: 7,
    max: 5,
  },
];
let C,
  Z = {
    playing: false,
    flash: 0,
    dots: new Uint8Array(MW * MH),
    pl: { x: 9, y: 11, dir: 2, prog: 0, moving: false },
    bs: [],
    level: 1,
    lives: 3,
  };
const cFresh = () => ({ pts: 0, total: 0, best: 0, crowns: 0, eaten: 0, autoOn: true, up: {} });
const cl_ = id => C.up[id] || 0;
const cAuto = () => !!(A.hired.come && C.autoOn);
const crownNeed = n => (n < 1 ? 0 : 30 * n * n);
const levelM = l => 1 + 0.4 * (Math.min(l, 10) - 1);
const dotVal = () => (1 + cl_('dot')) * levelM(Z.level) * (1 + 0.5 * C.crowns);
const cKeys = { nd: null };
function cFill() {
  Z.left = 0;
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++) {
      const ch = MZ[y][x];
      const v = ch === '.' ? 1 : ch === 'o' ? 2 : 0;
      Z.dots[y * MW + x] = v;
      if (v) Z.left++;
    }
  Z.fruitDone = 0;
  Z.fruit = null;
  Z.lost = false;
}
function cReset() {
  Z.pl = { x: 9, y: 11, dir: 2, prog: 0, moving: false, nd: null };
  const nb = Math.min(4, 1 + (Z.level >> 1));
  Z.bs = Array.from({ length: nb }, (_, i) => ({
    x: 8 + (i % 3),
    y: 7,
    dir: i % 2 ? 0 : 2,
    prog: 0,
    wait: 1500 + i * 1800,
    scared: false,
    i,
  }));
  Z.scaredT = 0;
  Z.chain = 0;
  Z.inv = 1200;
  Z.eT = 0;
}
function cStart() {
  Object.assign(Z, { playing: true, paused: false, level: 1, lives: 3 + cl_('lives') });
  cFill();
  Z.total0 = Z.left;
  cReset();
  bus.emit('insert', 'come');
}
function cInsert() {
  if (Z.playing || Z.flash > 0) return;
  if (!spendFicha('come')) {
    toast('No te quedan fichas suficientes para Comecocos.');
    return;
  }
  cStart();
}
function cOver() {
  Z.playing = false;
  Z.flash = 900;
  bus.emit('over', 'come');
}
function cEarn(v) {
  C.pts += v;
  C.total += v;
  earnT('come', tq(BAL.cRatio, v), cAuto());
}
function cCount(k) {
  C.eaten = (C.eaten || 0) + k;
  while (C.crowns < BAL.presCap && C.eaten >= crownNeed(C.crowns + 1)) {
    C.crowns++;
    bus.emit('badge', 'come', 'CORONA');
  }
}
function cEatTile(x, y) {
  x = ((x % MW) + MW) % MW;
  if (y < 0 || y >= MH) return;
  const i = y * MW + x,
    v = Z.dots[i];
  if (!v) return;
  Z.dots[i] = 0;
  Z.left--;
  const val = dotVal() * (v === 2 ? 5 : 1);
  cEarn(val);
  cCount(1);
  bus.emit('cdot', v);
  if (v === 2) {
    Z.scaredT = 7000 + 1500 * cl_('power');
    Z.chain = 0;
    for (const b of Z.bs) {
      b.scared = true;
      if (b.wait > 0) continue;
      if (b.prog > 0) {
        b.x = (((b.x + DX[b.dir]) % MW) + MW) % MW;
        b.y += DY[b.dir];
        b.prog = 1 - b.prog;
      }
      b.dir = (b.dir + 2) % 4;
    }
    bus.emit('cpow');
  }
}
function cEatAt(x, y) {
  cEatTile(x, y);
  if (cl_('mouth'))
    for (let d = 0; d < 4; d++) if (!mzW(x + DX[d], y + DY[d])) cEatTile(x + DX[d], y + DY[d]);
  if (cl_('fruit') && !Z.fruit && !Z.fruitDone && Z.left < Z.total0 * 0.6) Z.fruit = { x: 9, y: 3, t: 9000 };
  if (Z.fruit && Z.fruit.x === x && Z.fruit.y === y) {
    const v = dotVal() * 30 * cl_('fruit');
    cEarn(v);
    cCount(5);
    bus.emit('cfruit', x, y, v);
    Z.fruit = null;
    Z.fruitDone = 1;
  }
  if (Z.left <= 0) {
    const perfect = !Z.lost,
      v = dotVal() * 40 * Z.level * (perfect ? 5 : 1);
    cEarn(v);
    if (perfect) {
      A.fichas += 5;
      bus.emit('cperfect', v);
    }
    bus.emit('clevel', Z.level, v, perfect);
    Z.level++;
    if (Z.level > C.best) C.best = Z.level;
    cFill();
    Z.total0 = Z.left;
    cReset();
  }
}
const cPos = e => ({ x: e.x + DX[e.dir] * e.prog, y: e.y + DY[e.dir] * e.prog });
function cPilot(errL) {
  const p = Z.pl,
    n = MW * MH;
  const dmap = rad => {
    const dg = new Uint8Array(n);
    for (const b of Z.bs) {
      // Peligro: los bichos que persiguen, los asustados a los que les queda poco susto
      // y los que están a punto de salir de casa (vuelven sin asustar).
      if ((b.scared && Z.scaredT > 1200) || b.wait > 700) continue;
      const Q = [[b.x, b.y, 0]],
        seen = new Set([b.y * MW + b.x]);
      while (Q.length) {
        const [x, y, dd] = Q.shift();
        dg[y * MW + (((x % MW) + MW) % MW)] = 1;
        if (dd >= rad) continue;
        for (let d = 0; d < 4; d++) {
          if (mzW(x + DX[d], y + DY[d])) continue;
          const nx = (((x + DX[d]) % MW) + MW) % MW,
            ny = y + DY[d],
            k = ny * MW + nx;
          if (!seen.has(k)) {
            seen.add(k);
            Q.push([nx, ny, dd + 1]);
          }
        }
      }
    }
    return dg;
  };
  if (Math.random() * 100 < cErr[Math.min(5, errL)]) {
    const o = [0, 1, 2, 3].filter(d => pass(p.x, p.y, d));
    return o[(Math.random() * o.length) | 0];
  }
  const huntable = Z.scaredT > 1500 && Z.bs.some(b => b.scared && b.wait <= 0);
  const isGoal = (nx, ny, k) =>
    (huntable && Z.bs.some(b => b.scared && b.wait <= 0 && b.x === nx && b.y === ny)) ||
    (!huntable && Z.dots[k]) ||
    (Z.fruit && Z.fruit.x === nx && Z.fruit.y === ny);
  const st = p.y * MW + p.x;
  // Busca un camino a lo que quiere comer sin acercarse a los bichos (primero con más margen, luego con menos).
  // Sin experiencia, si no lo encuentra, va igualmente y se la juega; con experiencia, huye (abajo).
  for (const rad of errL >= 2 ? [3, 2, 1] : [2, 1, 0]) {
    const danger = rad ? dmap(rad) : new Uint8Array(n);
    const prev = new Int16Array(n).fill(-1),
      first = new Int8Array(n).fill(-1),
      Q = [st];
    prev[st] = st;
    for (let qi = 0; qi < Q.length; qi++) {
      const c = Q[qi],
        x = c % MW,
        y = (c / MW) | 0;
      for (let d = 0; d < 4; d++) {
        if (mzW(x + DX[d], y + DY[d])) continue;
        const nx = (((x + DX[d]) % MW) + MW) % MW,
          ny = y + DY[d],
          k = ny * MW + nx;
        if (prev[k] !== -1 || danger[k]) continue;
        prev[k] = c;
        first[k] = c === st ? d : first[c];
        if (isGoal(nx, ny, k)) return first[k];
        Q.push(k);
      }
    }
  }
  let best = p.dir,
    bd = -1;
  for (let d = 0; d < 4; d++) {
    if (!pass(p.x, p.y, d)) continue;
    const nx = p.x + DX[d],
      ny = p.y + DY[d];
    let md = 99;
    for (const b of Z.bs)
      if (!b.scared || Z.scaredT <= 1200) md = Math.min(md, Math.abs(b.x - nx) + Math.abs(b.y - ny));
    if (md > bd) {
      bd = md;
      best = d;
    }
  }
  return best;
}
function cBichoDir(b) {
  const p = Z.pl,
    o = [0, 1, 2, 3].filter(d => pass(b.x, b.y, d) && d !== (b.dir + 2) % 4);
  if (!o.length) {
    const r = (b.dir + 2) % 4;
    return pass(b.x, b.y, r) ? r : ([0, 1, 2, 3].find(d => pass(b.x, b.y, d)) ?? b.dir);
  }
  if (Math.random() < 0.2) return o[(Math.random() * o.length) | 0];
  let tx = p.x,
    ty = p.y;
  if (b.i === 1) {
    tx += DX[p.dir] * 3;
    ty += DY[p.dir] * 3;
  } else if (b.i === 2 && Math.abs(b.x - p.x) + Math.abs(b.y - p.y) < 6) {
    tx = b.x < 9 ? 18 : 0;
    ty = b.y < 7 ? 14 : 0;
  } else if (b.i === 3) {
    tx = 18 - p.x;
    ty = p.y;
  }
  const sc = d => {
    const nx = b.x + DX[d],
      ny = b.y + DY[d],
      dd = (nx - tx) ** 2 + (ny - ty) ** 2;
    return b.scared ? -dd : dd;
  };
  return o.reduce((a, d) => (sc(d) < sc(a) ? d : a));
}
function cStep(dt) {
  if (Z.flash > 0) {
    Z.flash -= dt;
    return;
  }
  if (!Z.playing) {
    if (cAuto() && spendFicha('come')) cStart();
    return;
  }
  const auto = cAuto();
  if (!auto && Z.paused) return;
  if (Z.total0 == null) Z.total0 = Z.left;
  if (Z.inv > 0) Z.inv -= dt;
  const p = Z.pl,
    sp = ((auto ? 6.6 * (1 + 0.1 * cl_('exp')) * boost() : 6.6) * dt) / 1000;
  if (auto) {
    if (!p.moving) p.nd = cPilot(cl_('exp'));
  } else if (cKeys.nd != null) p.nd = cKeys.nd;
  if (!auto && p.moving && p.nd === (p.dir + 2) % 4) {
    p.x = (((p.x + DX[p.dir]) % MW) + MW) % MW;
    p.y += DY[p.dir];
    p.dir = p.nd;
    p.prog = 1 - p.prog;
  }
  if (p.moving) {
    p.prog += sp;
    let k = 0;
    while (p.prog >= 1 && k++ < 3) {
      p.prog -= 1;
      p.x = (((p.x + DX[p.dir]) % MW) + MW) % MW;
      p.y += DY[p.dir];
      cEatAt(p.x, p.y);
      if (!Z.playing) return;
      if (Z.pl !== p) break;
      if (auto) p.nd = cPilot(cl_('exp'));
      if (p.nd != null && pass(p.x, p.y, p.nd)) p.dir = p.nd;
      if (!pass(p.x, p.y, p.dir)) {
        p.moving = false;
        p.prog = 0;
        break;
      }
    }
  } else if (p.nd != null && pass(p.x, p.y, p.nd)) {
    p.dir = p.nd;
    p.moving = true;
  }
  if (Z.scaredT > 0) {
    Z.scaredT -= dt;
    if (Z.scaredT <= 0) for (const b of Z.bs) b.scared = false;
  }
  const bsp = Math.min(1.35, 1 + 0.04 * (Z.level - 1)) * (1 - 0.08 * cl_('slow'));
  for (const b of Z.bs) {
    if (b.wait > 0) {
      b.wait -= dt;
      continue;
    }
    if (b.prog === 0 && !pass(b.x, b.y, b.dir)) b.dir = cBichoDir(b);
    const v = ((b.scared ? 3 : 4.6 * bsp) * dt) / 1000;
    b.prog += v;
    let k = 0;
    while (b.prog >= 1 && k++ < 3) {
      b.prog -= 1;
      b.x = (((b.x + DX[b.dir]) % MW) + MW) % MW;
      b.y += DY[b.dir];
      b.dir = cBichoDir(b);
    }
  }
  const pp = cPos(p);
  for (const b of Z.bs) {
    if (b.wait > 0) continue;
    const bp = cPos(b);
    let dx = Math.abs(bp.x - pp.x);
    dx = Math.min(dx, MW - dx);
    if (dx < 0.6 && Math.abs(bp.y - pp.y) < 0.6) {
      if (b.scared) {
        const v = dotVal() * 20 * 2 ** Math.min(Z.chain, cl_('chain') + 1);
        Z.chain++;
        cEarn(v);
        cCount(5);
        bus.emit('cbite', bp.x, bp.y, v);
        b.x = 8 + (b.i % 3);
        b.y = 7;
        b.prog = 0;
        b.scared = false;
        b.wait = 2500;
      } else if (Z.inv <= 0) {
        Z.lives--;
        Z.lost = true;
        bus.emit('chit');
        if (Z.lives <= 0) return cOver();
        cReset();
        return;
      }
    }
  }
  if (Z.fruit) {
    Z.fruit.t -= dt;
    if (Z.fruit.t <= 0) {
      Z.fruit = null;
      Z.fruitDone = 1;
    }
  }
}
function cTurn(d) {
  if (cAuto()) C.autoOn = false;
  if (!Z.playing) {
    cInsert();
    if (!Z.playing) return;
  }
  Z.paused = false;
  cKeys.nd = d;
}
function cUpd(dt) {
  while (dt > 0) {
    const d = Math.min(dt, 20);
    cStep(d);
    dt -= d;
  }
}
