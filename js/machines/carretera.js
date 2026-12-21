// Máquina 5: Carretera. RD = progreso guardado (pesetas, mejoras RU, copas); WG = partida en curso.
// ================= máquina: Carretera =================
const rErr = [8, 5, 3, 1, 0, 0],
  PL = 7;
const rVmax = l => 22 * (1 + 0.1 * l);
const RU = [
  {
    id: 'spon',
    n: 'Patrocinio',
    s: 'loot',
    d: l => `+1 peseta base cada 100 metros (ahora ${1 + l})`,
    b: 40,
    g: 1.9,
    max: 20,
  },
  {
    id: 'tank',
    n: 'Depósito grande',
    s: 'rtank',
    d: l =>
      l
        ? `Gastas un ${10 * l} % menos de gasolina (siguiente: ${10 * (l + 1)} %)`
        : 'Gastas menos gasolina por segundo',
    b: 150,
    g: 5,
    max: 5,
  },
  {
    id: 'cans',
    n: 'Bidones',
    s: 'rcan',
    d: l => `Salen más bidones y cada uno llena ${25 + 5 * l} de gasolina (siguiente: ${30 + 5 * l})`,
    b: 200,
    g: 6,
    max: 5,
  },
  {
    id: 'bump',
    n: 'Parachoques',
    s: 'bunker',
    d: l =>
      `Un choque te quita ${Math.round(18 * (1 - 0.15 * l))} de gasolina (siguiente: ${Math.round(18 * (1 - 0.15 * (l + 1)))})`,
    b: 300,
    g: 7,
    max: 4,
  },
  {
    id: 'turbo',
    n: 'Turbo',
    s: 'speed',
    d: l =>
      `Velocidad máxima ${Math.round(rVmax(l) * 3.6)} km/h: más metros, más pesetas (siguiente: ${Math.round(rVmax(l + 1) * 3.6)} km/h)`,
    b: 500,
    g: 6,
    max: 5,
  },
  {
    id: 'bags',
    n: 'Bolsas de dinero',
    s: 'rbag',
    d: l =>
      l
        ? `Salen bolsas de dinero que valen ×${20 * l} cien metros (siguiente: ×${20 * (l + 1)})`
        : 'Aparecen bolsas de dinero en la carretera',
    b: 800,
    g: 6,
    max: 5,
  },
  {
    id: 'exp',
    n: 'Experiencia de Óscar',
    s: 'brain',
    need: 1,
    emp: 1,
    d: l =>
      `Óscar reacciona un ${20 * l} % más rápido y se despista el ${rErr[l]} % (siguiente: +${20 * (l + 1)} % y ${rErr[l + 1]} %)`,
    b: 20000,
    g: 5,
    max: 5,
  },
];
let RD,
  WG = { playing: false, flash: 0, cars: [], items: [], d: 0, v: 0, x: 2, fuel: 100, tramo: 1 };
const rFresh = () => ({ pts: 0, total: 0, best: 0, cups: 0, dist: 0, autoOn: true, up: {} });
const rl_ = id => RD.up[id] || 0;
const rAuto = () => !!(A.hired.carretera && RD.autoOn);
const cupNeed = n => (n < 1 ? 0 : 150 * n * n);
const tramoM = t => 1 + 0.5 * (Math.min(t, 20) - 1);
const rVal = () => (1 + rl_('spon')) * tramoM(WG.tramo) * (1 + 0.5 * RD.cups);
const rKeys = { l: 0, r: 0, b: 0 };
function rStart() {
  Object.assign(WG, {
    playing: true,
    paused: false,
    d: 0,
    v: 8,
    x: 2,
    fuel: 100,
    tramo: 1,
    cars: [],
    items: [],
    spawnAt: 55,
    itemAt: 70,
    bagAt: 150,
    nextPay: 100,
    crashT: 0,
    clean: true,
    eT: 0,
    tx: 2,
    brake: 0,
    follow: 0,
    lastTx: null,
  });
  bus.emit('insert', 'carretera');
}
function rInsert() {
  if (WG.playing || WG.flash > 0) return;
  if (!spendFicha('carretera')) {
    toast('No te quedan fichas suficientes para 33 Racing.');
    return;
  }
  rStart();
}
function rOver() {
  WG.playing = false;
  WG.flash = 900;
  bus.emit('over', 'carretera');
}
function rEarn(v) {
  RD.pts += v;
  RD.total += v;
  earnT('carretera', tq(BAL.rRatio, v), rAuto());
}
// Piloto automático de Óscar. Cada poco elige carril: el que tenga más tiempo libre por delante,
// sin cruzarse con nadie al cambiar, y con premio si hay bidón o bolsa. Si está encerrado, no frena en seco:
// se pone a la velocidad del coche de delante. Con experiencia reacciona antes y deja más margen.
function rPilot(dt) {
  WG.eT -= dt;
  if (WG.eT <= 0) {
    const ex = rl_('exp');
    WG.eT = Math.max(50, 150 / (1 + 0.2 * ex));
    const x = WG.x,
      d = WG.d,
      v = WG.v,
      side = 2.6 * (1 + 0.1 * ex), // carriles por segundo
      margin = 1 + 0.4 * ex; // metros de colchón al cambiar de carril
    if (Math.random() * 100 < rErr[Math.min(5, ex)] * 2.5) {
      WG.eT += 250;
    } else {
      // ¿Ocupa este coche el carril lc (o va a ocuparlo porque está cambiando)?
      const inLane = (c, lc, w) => Math.abs(c.x - lc) < w || Math.abs(c.tx - lc) < w;
      let best = WG.tx,
        bs = -1e9,
        cur = 1e9,
        ahead = null;
      for (let L = 0; L < 4; L++) {
        const lc = L + 0.5;
        // tiempo hasta alcanzar al coche más cercano de ese carril
        let clr = 9,
          lead = null;
        for (const c of WG.cars) {
          if (!inLane(c, lc, 0.75) || c.y + c.len < d - 1) continue;
          const gap = c.y - (d + PL);
          if (gap < 1) {
            clr = -1;
            lead = c;
            break;
          }
          const t = gap / Math.max(0.5, v - c.v);
          if (t < clr) {
            clr = t;
            lead = c;
          }
        }
        // ¿Se puede llegar hasta ahí sin rozar a nadie? Durante el cambio, los coches se acercan o se alejan.
        const lo = Math.min(x, lc),
          hi = Math.max(x, lc),
          tc = (hi - lo) / side + 0.15;
        let ok = true;
        for (const c of WG.cars) {
          if (Math.abs(lc - x) < 0.5) break; // seguir en tu carril no es cruzarse con nadie
          if (c.x < lo - 0.65 && c.tx < lo - 0.65) continue;
          if (c.x > hi + 0.65 && c.tx > hi + 0.65) continue;
          // El de delante en tu propio carril solo cuenta si lo alcanzas antes de salirte de él.
          if (Math.abs(c.x - x) < 0.5 && Math.abs(c.tx - x) < 0.5 && c.y >= d + PL) {
            if (c.y - (d + PL) < Math.max(0, v - c.v) * 0.3 + 0.5) ok = false;
            if (!ok) break;
            continue;
          }
          const dv = (v - c.v) * tc; // cuánto se acerca (si vas más rápido) mientras cambias
          const front = d + PL + margin + Math.max(0, dv),
            back = d - margin - Math.max(0, -dv);
          if (c.y < front && c.y + c.len > back) {
            ok = false;
            break;
          }
        }
        // Cuanto más tiempo libre por delante, mejor carril (hasta 6 s, y con experiencia le basta con menos para ir a por los premios).
        let sc =
          Math.min(clr, 6 - 0.4 * ex) -
          Math.abs(lc - x) * 0.3 +
          (Math.abs(lc - x) < 0.5 ? 0.2 : 0) +
          (ok ? 0 : -20);
        // Bidones y sacos: solo cuentan si le da tiempo a llegar a ese carril antes de pasarlos.
        const reach = Math.abs(lc - x) / side + 0.1;
        for (const it of WG.items) {
          if (Math.abs(it.x - lc) > 0.5 || it.y < d + 2 || it.y > d + 70) continue;
          if ((it.y - d - PL * 0.5) / Math.max(1, v) < reach || !ok) continue;
          // Cuánto se arriesga (segundos libres que pide en ese carril): por una bolsa de dinero, bastante;
          // por un bidón, poco… salvo que vaya justo de gasolina.
          const f = WG.fuel,
            can = it.k === 'can',
            need = can ? (f < 30 ? 0.8 : f < 55 ? 1.5 : 2.5) : 1;
          if (clr < need) continue;
          const want = can ? (f < 30 ? 8 : f < 55 ? 4 : f < 80 ? 2 : 1) : 3.5;
          sc += want * (0.5 + 0.2 * ex); // con experiencia aprende a ir a por ellos
        }
        if (Math.abs(lc - x) < 0.5) {
          cur = clr;
          ahead = lead;
        }
        if (sc > bs) {
          bs = sc;
          best = lc;
        }
      }
      WG.tx = best;
      // Encerrado: en vez de frenar en seco, va a la velocidad del de delante (los demás no le embisten).
      // Solo levanta el pie si no tiene escapatoria: se queda en su carril, o el cambio no le da tiempo.
      const esc = Math.abs(best - x) >= 0.5 ? Math.max(0, 0.7 - Math.abs(best - x) + 0.5) / side + 0.1 : 1e9;
      WG.follow = ahead && cur < 0.45 + 0.08 * ex && cur < esc + 0.3 ? Math.max(6, ahead.v - 1) : 0;
    }
  }
  return Math.abs(WG.tx - WG.x) < 0.06 ? 0 : Math.sign(WG.tx - WG.x);
}
function rStep(dt) {
  if (WG.flash > 0) {
    WG.flash -= dt;
    return;
  }
  if (!WG.playing) {
    if (rAuto() && spendFicha('carretera')) rStart();
    return;
  }
  const auto = rAuto();
  if (!auto && WG.paused) return;
  const s = dt / 1000;
  // Volante: con Óscar o arrastrando el dedo hay un carril objetivo y el coche va hacia él sin pasarse
  // (si en un paso se pasara del centro, se queda justo en él y no tiembla); con teclas, se mueve sin más.
  const sp = (auto ? 2.6 * (1 + 0.1 * rl_('exp')) * boost() : 2.6) * s;
  const goal = auto ? (rPilot(dt), WG.tx) : WG.txT;
  const dx = goal != null ? Math.max(-sp, Math.min(sp, goal - WG.x)) : (rKeys.r - rKeys.l) * sp;
  WG.x = Math.max(0.35, Math.min(3.65, WG.x + dx));
  const brake = auto ? 0 : rKeys.b;
  let vt = WG.crashT > 0 ? 6 : rVmax(rl_('turbo')) * (brake ? 0.45 : 1) * (auto ? boost() : 1);
  if (auto && WG.follow) vt = Math.min(vt, WG.follow);
  // Reflejos de Óscar (mejoran con la experiencia): si se le echa encima el de delante, levanta el pie ya.
  if (auto && WG.crashT <= 0) {
    const ex = rl_('exp');
    for (const c of WG.cars) {
      if (Math.abs(c.x - WG.x) > 0.7 || c.y < WG.d) continue;
      const gap = c.y - (WG.d + PL),
        rel = WG.v - c.v;
      if (rel <= 0) continue;
      // Si ya se está apartando de ese coche y le da tiempo a salir de su carril, no frena.
      const away = Math.abs(WG.tx - WG.x) > 0.1 && Math.sign(WG.tx - WG.x) === Math.sign(WG.x - c.x || 1);
      const out = (0.7 - Math.abs(c.x - WG.x)) / (2.6 * (1 + 0.1 * ex) * boost());
      if (away && out < gap / rel - 0.05) continue;
      // Frena justo a tiempo: lo que tarda en reaccionar (menos cuanta más experiencia) más lo que necesita
      // para ponerse a la velocidad del de delante. Sin experiencia no tiene estos reflejos.
      if (ex && gap < rel * (0.34 + 0.3 - 0.05 * ex) + 0.4) vt = Math.min(vt, c.v - 1);
    }
  }
  // Óscar con experiencia también pisa antes el acelerador al salir de detrás de un coche.
  const acc = auto ? 0.9 + 0.15 * rl_('exp') : 0.9;
  WG.v += (vt - WG.v) * Math.min(1, s * (vt < WG.v ? 3 : acc));
  if (WG.crashT > 0) WG.crashT -= dt;
  WG.d += WG.v * s;
  RD.dist = (RD.dist || 0) + WG.v * s;
  while (RD.cups < BAL.presCap && RD.dist >= cupNeed(RD.cups + 1)) {
    RD.cups++;
    bus.emit('badge', 'carretera', 'COPA');
  }
  WG.fuel -= s * 1.6 * (1 - 0.1 * rl_('tank'));
  if (WG.fuel <= 0) {
    WG.fuel = 0;
    return rOver();
  }
  while (WG.d >= WG.nextPay) {
    WG.nextPay += 100;
    const v = rVal();
    rEarn(v);
    bus.emit('rkm', v);
  }
  if (WG.d >= WG.tramo * 1000) {
    const v = rVal() * 15 * WG.tramo * (WG.clean ? 3 : 1);
    rEarn(v);
    if (WG.clean) {
      A.fichas += 5;
      bus.emit('rclean', v);
    }
    bus.emit('rtramo', WG.tramo, v, WG.clean);
    WG.tramo++;
    if (WG.tramo > RD.best) RD.best = WG.tramo;
    WG.clean = true;
  }
  const tr = WG.tramo;
  while (WG.spawnAt < WG.d + 75) {
    const y0 = WG.spawnAt,
      busy = L =>
        WG.cars.some(o => Math.abs(o.x - (L + 0.5)) < 0.8 && o.y < y0 + 22 && o.y + o.len > y0 - 22),
      free = [0, 1, 2, 3].filter(L => !busy(L));
    if (free.length >= 2) {
      const lane = free[(Math.random() * free.length) | 0],
        truck = Math.random() < 0.2,
        ch = tr >= 3 && Math.random() < 0.12;
      WG.cars.push({
        x: lane + 0.5,
        tx: lane + 0.5,
        y: y0,
        v: (11 + Math.random() * 9) * Math.min(1.5, 1 + 0.03 * (tr - 1)),
        len: truck ? 12 : 7,
        truck,
        ch,
        col: (Math.random() * 5) | 0,
      });
    }
    WG.spawnAt += Math.max(20, 56 - 2.6 * Math.min(tr, 14)) * (0.6 + Math.random() * 0.8);
  }
  while (WG.itemAt < WG.d + 75) {
    WG.items.push({ k: 'can', x: ((Math.random() * 4) | 0) + 0.5, y: WG.itemAt });
    WG.itemAt += 170 * (1 - 0.08 * rl_('cans')) * (0.7 + Math.random() * 0.6);
  }
  if (rl_('bags'))
    while (WG.bagAt < WG.d + 75) {
      WG.items.push({ k: 'bag', x: ((Math.random() * 4) | 0) + 0.5, y: WG.bagAt });
      WG.bagAt += 380 * (0.7 + Math.random() * 0.6);
    }
  WG.cars.sort((a, b) => b.y - a.y);
  for (const c of WG.cars) {
    const near = (o, lx, gap) =>
      o !== c &&
      (Math.abs(o.x - lx) < 0.8 || Math.abs(o.tx - lx) < 0.8) &&
      o.y < c.y + c.len + gap &&
      o.y + o.len > c.y - gap;
    let ah = null;
    for (const o of WG.cars)
      if (
        o !== c &&
        (Math.abs(o.x - c.x) < 0.8 || Math.abs(o.tx - c.x) < 0.8) &&
        o.y > c.y &&
        (!ah || o.y < ah.y)
      )
        ah = o;
    if (ah) {
      const gp = ah.y - (c.y + c.len);
      if (gp < 8) c.v = Math.min(c.v, ah.v);
      if (gp < 2) c.y = ah.y - c.len - 2;
    }
    // Los coches que vienen por detrás en tu carril tampoco te embisten: se quedan detrás de ti.
    if (WG.crashT <= 0 && Math.abs(c.x - WG.x) < 0.7 && c.y + c.len <= WG.d + 0.5) {
      const gp = WG.d - (c.y + c.len);
      if (gp < 8) c.v = Math.min(c.v, WG.v);
      if (gp < 1.5) c.y = WG.d - c.len - 1.5;
    }
    c.y += c.v * s;
    if (c.ch && Math.abs(c.tx - c.x) < 0.05 && Math.random() < s * 0.4) {
      const nl = Math.max(0.5, Math.min(3.5, c.tx + (Math.random() < 0.5 ? -1 : 1)));
      const youThere = Math.abs(WG.x - nl) < 0.9 && c.y < WG.d + PL + 8 && c.y + c.len > WG.d - 6;
      if (!youThere && !WG.cars.some(o => near(o, nl, 6))) c.tx = nl;
    }
    c.x += (c.tx - c.x) * Math.min(1, s * 2);
  }
  WG.cars = WG.cars.filter(c => c.y > WG.d - 25 && c.y < WG.d + 220);
  WG.items = WG.items.filter(i => i.y > WG.d - 10);
  if (WG.crashT <= 0)
    for (const c of WG.cars) {
      if (Math.abs(c.x - WG.x) < 0.62 && c.y < WG.d + PL && c.y + c.len > WG.d) {
        WG.fuel -= 18 * (1 - 0.15 * rl_('bump'));
        WG.v *= 0.3;
        WG.crashT = 700;
        WG.clean = false;
        c.y = WG.d - 40;
        bus.emit('rcrash', WG.x);
        if (WG.fuel <= 0) {
          WG.fuel = 0;
          return rOver();
        }
        break;
      }
    }
  for (const it of WG.items) {
    if (Math.abs(it.x - WG.x) < 0.6 && it.y < WG.d + PL + 1 && it.y > WG.d - 1) {
      it.y = -1e9;
      if (it.k === 'can') {
        WG.fuel = Math.min(100, WG.fuel + 25 + 5 * rl_('cans'));
        bus.emit('rcan');
      } else {
        const v = rVal() * 20 * rl_('bags');
        rEarn(v);
        bus.emit('rbag', v);
      }
    }
  }
}
function rUpd(dt) {
  while (dt > 0) {
    const d = Math.min(dt, 20);
    rStep(d);
    dt -= d;
  }
}
