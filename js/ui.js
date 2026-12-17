// Interfaz HTML: cabecera, tiendas de mejoras, premios, empleados, objetivo actual y panel de cada máquina.
// ================= interfaz HTML =================
// Nombre que el jugador le pone al salón al comprarlo (se guarda en A.name).
const arcadeName = () => (A.own && A.name) || (A.own ? 'TU SALÓN RECREATIVO' : "Paco's Arcade");
// Si hay servidor (js/online.js), el nombre también se comparte con los demás jugadores.
function askName(done) {
  const box = document.createElement('div');
  box.className = 'namebox';
  box.innerHTML = `<form><h3>¿Cómo se va a llamar tu salón?</h3>
    <input maxlength="20" placeholder="Por ejemplo: Lola's Arcade" aria-label="Nombre del salón">
    ${ONLINE.url ? '<small>Los jugadores que empiecen después verán este nombre en su salón.</small>' : ''}
    <div class="ts"></div>
    <button class="btn gold">¡Así se llama!</button></form>`;
  document.body.appendChild(box);
  const inp = box.querySelector('input');
  inp.value = A.name || '';
  setTimeout(() => inp.focus(), 50);
  // Turnstile (si está configurado) comprueba en segundo plano que eres una persona mientras escribes.
  // Si pulsas el botón antes de que termine, el diálogo espera a la comprobación y luego envía el nombre.
  let widget = null,
    token,
    waiting = false,
    finished = false;
  const useTs = !!(ONLINE.url && ONLINE.turnstileSiteKey);
  const btn = box.querySelector('button');
  const finish = () => {
    if (finished) return;
    finished = true;
    box.remove();
    save();
    ui(true);
    if (done) done(A.name);
    if (A.name && ONLINE.url)
      sendSharedName(A.name, token).then(r => {
        if (r.ok) toast(`¡«${A.name}» brilla ahora en el salón de todos los jugadores nuevos!`);
        else if (!r.skipped)
          toast(`Tu salón se llama «${A.name}», pero no se ha compartido: ${r.error || 'error'}`);
      });
  };
  if (useTs)
    loadTurnstile().then(ts => {
      if (!ts) {
        if (waiting) finish();
        return;
      }
      widget = ts.render(box.querySelector('.ts'), {
        sitekey: ONLINE.turnstileSiteKey,
        theme: 'dark',
        callback: t => {
          token = t;
          if (waiting) finish();
        },
        'error-callback': () => {
          if (waiting) finish();
        },
      });
    });
  box.querySelector('form').onsubmit = e => {
    e.preventDefault();
    if (waiting) return;
    A.name = inp.value.trim().slice(0, 20);
    if (useTs && A.name && !token) {
      // Aún no ha terminado la comprobación: esperamos (como mucho 8 s) y seguimos solos.
      waiting = true;
      btn.disabled = true;
      btn.textContent = 'Comprobando que eres una persona…';
      setTimeout(finish, 8000);
      return;
    }
    finish();
  };
}
// Siguiente objetivo: el primero sin cumplir de esta lista, ordenada como avanza una partida normal.
function goal() {
  const kb = KU.find(u => u.id === 'boards');
  const open = (id, n) =>
    !A.owned[id] && {
      t: known(id) ? `abre la máquina de ${n}` : 'gana tiques para descubrir la siguiente máquina',
      h: A.tiques,
      n: BAL.unlock[id],
      u: 'tiques',
    };
  const hire = (id, t) => !A.hired[id] && { t, h: A.tiques, n: BAL.hire[id], u: 'tiques' };
  const prize = (id, t) => A.totalT < BAL.req[id] && { t, h: A.totalT, n: BAL.req[id], u: 'tiques ganados' };
  const G = [
    () => hire('serpiente', 'contrata a Lucía para que juegue sola a Uróboros'),
    () => prize('gorra', 'gana tiques para que Don Paco saque la Gorra del encargado'),
    () => open('bloques', 'Sagrada Familia'),
    () => prize('placa', 'desbloquea la Placa de empleado del mes en el mostrador'),
    () => prize('trebol', 'desbloquea el Trébol de la suerte en el mostrador'),
    () => hire('bloques', 'contrata a Dani para Sagrada Familia'),
    () =>
      kl('boards') < 1 && {
        t: 'compra un segundo tablero en Sagrada Familia',
        h: K.pts,
        n: ucost(kb, 0),
        u: 'puntos de Sagrada Familia',
      },
    () => prize('lata', 'desbloquea la Lata energética en el mostrador'),
    () => open('invasores', 'Invaders'),
    () => hire('invasores', 'contrata a Nuria para que juegue sola a Invaders'),
    () => open('come', 'Comecocos'),
    () => hire('come', 'contrata a Marta para que juegue sola a Comecocos'),
    () => open('carretera', '33 Racing'),
    () => prize('gigante', 'haz que Don Paco saque el Peluche gigante'),
    () => hire('carretera', 'contrata a Óscar para que conduzca solo en 33 Racing'),
    () => open('moto', '199 Freestyle'),
    () => hire('moto', 'contrata a Toni para que salte solo en 199 Freestyle'),
    () =>
      !pl('gigante') && {
        t: 'consigue el Peluche gigante del mostrador',
        h: A.tiques,
        n: BAL.prize.gigante[0],
        u: 'tiques',
      },
    () =>
      !A.own && {
        t: 'cómprale el salón a Don Paco para que se pueda jubilar',
        h: A.tiques,
        n: BAL.final,
        u: 'tiques',
      },
  ];
  for (const f of G) {
    const g = f();
    if (g) return g;
  }
  return null;
}
function goalUI() {
  const g = goal(),
    t = $('gT');
  if (!t) return;
  if (!g) {
    t.textContent = '¡el salón es tuyo! Don Paco disfruta de su jubilación en la playa.';
    $('gB').style.width = '100%';
    $('gN').textContent = '';
    return;
  }
  t.textContent = g.t;
  $('gB').style.width = Math.min(100, (g.h / g.n) * 100).toFixed(1) + '%';
  $('gN').textContent = `${fmt(Math.min(g.h, g.n))} / ${fmt(g.n)} ${g.u}`;
}
function rateOf(id) {
  const now = performance.now();
  while (tlog.length && now - tlog[0][0] > 20000) tlog.shift();
  let s = 0;
  for (const e of tlog) if (!id || e[1] === id) s += e[2];
  return s / 20;
}
const fmtR = r => (r < 100 ? r.toFixed(1).replace('.', ',') : fmt(r));
const giftReady = () => A.fichas < 1 && Date.now() >= A.giftAt;
function buyArcade() {
  if (A.own || !pl('gigante') || A.tiques < BAL.final) return;
  A.tiques -= BAL.final;
  A.own = 1;
  scrollTo({ top: 0, behavior: 'smooth' });
  setTimeout(() => bus.emit('retire', false), 400);
  play('big');
  ui(true);
  save();
}
function claimGift() {
  if (!giftReady()) return;
  play('gift');
  const n = giftAmt();
  A.fichas += n;
  A.giftAt = Date.now() + giftCd();
  bumpF();
  toast(`Don Paco te regala ${n} fichas: «¡Venga, que hoy invita la casa!»`);
  ui(true);
  save();
}
function pauseManual() {
  if (view === 'serpiente' && G.playing && !sAuto()) G.paused = true;
  else if (view === 'bloques' && boards[0] && boards[0].playing && !isAI(boards[0])) kpaused = true;
  else if (view === 'invasores' && V.playing && !iAuto()) {
    V.paused = true;
    iKeys.l = iKeys.r = 0;
  } else if (view === 'come' && Z.playing && !cAuto()) Z.paused = true;
  else if (view === 'carretera' && WG.playing && !rAuto()) {
    WG.paused = true;
    rKeys.l = rKeys.r = rKeys.b = 0;
  } else if (view === 'moto' && MX.playing && !mAuto()) {
    MX.paused = true;
    mKeys.l = mKeys.r = mKeys.g = 0;
  }
}
function makeShop(el, defs, o) {
  el.innerHTML = defs
    .map(
      u =>
        `<button class="it" data-id="${u.id}">${svgIco(u.s, o.bg)}<span><span class="nm"><span class="nt">${o.nm ? o.nm(u) : u.n}</span><em></em></span><span class="ds"></span></span><span class="co"></span></button>`,
    )
    .join('');
  el.addEventListener('click', e => {
    const b = e.target.closest('.it');
    if (!b || b.disabled) return;
    const u = defs.find(z => z.id === b.dataset.id),
      l = o.lv(u.id);
    const c = o.cost(u, l);
    if (o.cur() < c) return;
    o.pay(c);
    o.buy(u, l);
    play(o.big ? 'big' : 'buy');
    upd(true);
    ui(true);
    save();
  });
  function upd(full) {
    for (const u of defs) {
      const b = el.querySelector(`[data-id="${u.id}"]`),
        l = o.lv(u.id),
        mx = l >= u.max,
        c = o.cost(u, l),
        lk = o.lock ? o.lock(u) : '';
      b.disabled = mx || !!lk || o.cur() < c;
      b.classList.toggle('max', mx);
      const hid = o.hide ? o.hide(u) : false;
      if (b.hidden && !hid && b.dataset.seen) b.classList.add('new');
      b.hidden = hid;
      b.dataset.seen = 1;
      const key = l + '|' + lk;
      if (full || b.dataset.k !== key) {
        b.dataset.k = key;
        b.querySelector('em').textContent = u.max === 1 ? '' : `niv. ${l}/${u.max}`;
        b.querySelector('.ds').textContent = lk || u.d(l);
      }
      if (o.nm) {
        const t = o.nm(u),
          e = b.querySelector('.nt');
        if (e.textContent !== t) e.textContent = t;
      }
      if (o.ico) {
        const k = o.ico(u);
        if (b.dataset.ic !== k) {
          b.dataset.ic = k;
          b.querySelector('svg').outerHTML = svgIco(k, o.bg);
        }
      }
      b.querySelector('.co').textContent = mx ? (u.max === 1 ? 'Tuyo' : 'Máx.') : `${fmt(c)}${o.unit}`;
    }
  }
  return upd;
}
let upPrize, upStaff, upMach, upS, upK, upI, upC, upR, upM;
function initUI() {
  for (const id of ['p-serpiente', 'p-bloques', 'p-invasores', 'p-come', 'p-carretera', 'p-moto'])
    $(id).addEventListener('pointerdown', () => {
      pauseManual();
      ui();
    });
  upPrize = makeShop($('prizes'), PR, {
    big: 1,
    lv: pl,
    cost: ucost,
    cur: () => A.tiques,
    pay: c => (A.tiques -= c),
    unit: ' tiques',
    lock: u => (A.totalT < u.req ? `Aparece cuando hayas ganado ${fmt(u.req)} tiques en total` : ''),
    buy: u => {
      A.prize[u.id] = pl(u.id) + 1;
      toast(`Don Paco te da: ${u.n}`);
    },
  });
  const SD = MA.filter(m => !m.soon).map(m => ({
    id: m.id,
    n: `${m.who}, para ${m.n}`,
    s: m.spr,
    b: m.hire,
    g: 1,
    max: 1,
    d: () =>
      A.hired[m.id]
        ? `${m.who} juega a ${m.n} y mete fichas sola; se queda el ${Math.round(100 - share() * 100)} % de los tiques`
        : `Juega a ${m.n} por ti, aunque estés en otra máquina. Se queda el ${Math.round(100 - share() * 100)} % de los tiques que gana`,
  }));
  upStaff = makeShop($('staff'), SD, {
    big: 1,
    lv: id => (A.hired[id] ? 1 : 0),
    cost: u => u.b,
    cur: () => A.tiques,
    pay: c => (A.tiques -= c),
    unit: ' tiques',
    bg: '#3a1c24',
    nm: u => (known(u.id) ? u.n : '???'),
    ico: u => (known(u.id) ? u.s : 'tarp'),
    lock: u => hireLock(u.id),
    buy: u => {
      A.hired[u.id] = 1;
      if (u.id === 'serpiente') S.autoOn = true;
      else if (u.id === 'come') C.autoOn = true;
      else if (u.id === 'carretera') RD.autoOn = true;
      else if (u.id === 'moto') MO.autoOn = true;
      else if (u.id === 'invasores') I.autoOn = true;
      else {
        K.autoOn = true;
      }
      {
        const m = MA.find(z => z.id === u.id);
        toast(`${m.who} se pone a jugar. ¡Hay mejoras nuevas en la máquina de ${m.n}!`);
      }
    },
  });
  const MD = MA.filter(m => m.id !== 'serpiente').map(m => ({
    id: m.id,
    n: m.n,
    s: m.ic || 'tarp',
    b: m.unlock || 0,
    g: 1,
    max: 1,
    soon: m.soon,
    d: () =>
      !known(m.id)
        ? `Una máquina misteriosa de nivel ${Object.keys(BAL.tier).indexOf(m.id) + 1}. Cuando tengas tiques para abrirla, sabrás cuál es`
        : (m.soon ? 'En construcción, llegará pronto. ' : A.owned[m.id] ? 'Abierta. ' : '') +
          `«${m.sub}». Máquina de nivel ${Object.keys(BAL.tier).indexOf(m.id) + 1}: sus tiques valen ×${BAL.tier[m.id]}`,
  }));
  upMach = makeShop($('machines'), MD, {
    big: 1,
    nm: u => (known(u.id) ? u.n : '???'),
    ico: u => (known(u.id) ? u.s : 'tarp'),
    lv: id => (A.owned[id] ? 1 : 0),
    cost: u => u.b,
    cur: () => A.tiques,
    pay: c => (A.tiques -= c),
    unit: ' tiques',
    lock: u => (u.soon ? `Próximamente. Se abrirá por ${fmt(u.b)} tiques` : ''),
    buy: u => {
      A.owned[u.id] = 1;
      if (u.id === 'bloques') build();
      toast(`¡Has abierto ${u.n}!`);
    },
  });
  upS = makeShop($('sShop'), UP, {
    lv: sl,
    cost: ucost,
    cur: () => S.coins,
    pay: c => (S.coins -= c),
    unit: '',
    lock: u =>
      u.need && !A.hired.serpiente
        ? 'Necesita a Lucía'
        : u.after && !sl(u.after)
          ? 'Necesita Fruta dorada'
          : '',
    hide: u => (u.need && !A.hired.serpiente) || (u.after && !sl(u.after)),
    buy: u => {
      S.up[u.id] = sl(u.id) + 1;
      if (u.id === 'size' && !G.playing) newSnake();
      else if (u.id === 'size') {
        G.snake = G.snake.filter(p => p.x < N() && p.y < N());
        fill();
      } else fill();
    },
  });
  upR = makeShop($('rShop'), RU, {
    lv: rl_,
    cost: ucost,
    cur: () => RD.pts,
    pay: c => (RD.pts -= c),
    unit: '',
    lock: u => (u.need && !A.hired.carretera ? 'Necesita a Óscar' : ''),
    hide: u => u.need && !A.hired.carretera,
    buy: u => {
      RD.up[u.id] = rl_(u.id) + 1;
    },
  });
  upM = makeShop($('mShop'), MU, {
    lv: ml_,
    cost: ucost,
    cur: () => MO.pts,
    pay: c => (MO.pts -= c),
    unit: '',
    lock: u => (u.need && !A.hired.moto ? 'Necesita a Toni' : ''),
    hide: u => u.need && !A.hired.moto,
    buy: u => {
      MO.up[u.id] = ml_(u.id) + 1;
    },
  });
  upC = makeShop($('cShop'), CU, {
    lv: cl_,
    cost: ucost,
    cur: () => C.pts,
    pay: c => (C.pts -= c),
    unit: '',
    lock: u => (u.need && !A.hired.come ? 'Necesita a Marta' : ''),
    hide: u => u.need && !A.hired.come,
    buy: u => {
      C.up[u.id] = cl_(u.id) + 1;
    },
  });
  upI = makeShop($('iShop'), IU, {
    lv: il,
    cost: ucost,
    cur: () => I.pts,
    pay: c => (I.pts -= c),
    unit: '',
    lock: u => (u.need && !A.hired.invasores ? 'Necesita a Nuria' : ''),
    hide: u => u.need && !A.hired.invasores,
    buy: u => {
      I.up[u.id] = il(u.id) + 1;
    },
  });
  upK = makeShop($('kShop'), KU, {
    lv: kl,
    cost: ucost,
    cur: () => K.pts,
    pay: c => (K.pts -= c),
    unit: '',
    lock: u => (u.need && !kHired() ? 'Necesita a Dani' : ''),
    hide: u => u.need && !kHired(),
    buy: u => {
      K.up[u.id] = kl(u.id) + 1;
      if (u.id === 'width' || u.id === 'boards') build();
    },
  });
  $('gift').onclick = claimGift;
  $('finalBuy').onclick = buyArcade;
  let w = 0;
  $('wipe').onclick = () => {
    if (!w) {
      w = 1;
      $('wipe').textContent = '¿Seguro? Pulsa otra vez';
      setTimeout(() => {
        w = 0;
        $('wipe').textContent = 'Borrar partida';
      }, 3000);
      return;
    }
    A = aFresh();
    S = sFresh();
    K = kFresh();
    I = iFresh();
    C = cFresh();
    RD = rFresh();
    MO = mFresh();
    V.playing = false;
    Z.playing = false;
    WG.playing = false;
    MX.playing = false;
    G = { playing: false, flash: 0, q: [] };
    newSnake();
    boards = [];
    build();
    w = 0;
    $('wipe').textContent = 'Borrar partida';
    save();
    location.hash = '#salon';
    ui(true);
  };
}
function ctlFor(v) {
  const c = $('ctl');
  if (v === 'salon') {
    c.innerHTML =
      '<div class="goal"><span><b>Siguiente objetivo:</b> <span id="gT"></span></span><span class="gb"><i id="gB"></i></span><small id="gN"></small></div><p class="hint">Toca una máquina para entrar · toca el mostrador para ver los premios · Don Paco te regala fichas si te quedas sin ninguna</p>';
    return;
  }
  if (v === 'moto') {
    c.innerHTML = `<a class="btn" href="#salon">← Salón</a><button class="btn gold" id="cIns">Meter fichas</button><button class="btn" id="cEmp"></button><button class="btn" id="cPau">Pausa</button><div class="pad"><button data-h="l" aria-label="Echarse atrás">↺</button><button data-h="r" aria-label="Echarse adelante">↻</button></div>`;
    $('cIns').onclick = () => {
      mInsert();
      ui();
    };
    $('cEmp').onclick = () => {
      if (!A.hired.moto) return;
      MO.autoOn = !MO.autoOn;
      if (!MO.autoOn) MX.paused = true;
      ui();
    };
    $('cPau').onclick = () => {
      if (!mAuto() && MX.playing) MX.paused = !MX.paused;
      ui();
    };
    c.querySelectorAll('[data-h]').forEach(b => {
      const k = b.dataset.h,
        on = e => {
          e.preventDefault();
          if (!MX.playing) mInsert();
          if (mAuto()) MO.autoOn = false;
          MX.paused = false;
          mKeys[k] = 1;
          ui();
        },
        off = () => {
          mKeys[k] = 0;
        };
      b.addEventListener('pointerdown', on);
      b.addEventListener('pointerup', off);
      b.addEventListener('pointerleave', off);
      b.addEventListener('pointercancel', off);
    });
    return;
  }
  if (v === 'carretera') {
    c.innerHTML = `<a class="btn" href="#salon">← Salón</a><button class="btn gold" id="cIns">Meter fichas</button><button class="btn" id="cEmp"></button><button class="btn" id="cPau">Pausa</button><div class="pad"><button data-h="l" aria-label="Izquierda">◀</button><button data-h="b" aria-label="Frenar">▼</button><button data-h="r" aria-label="Derecha">▶</button></div>`;
    $('cIns').onclick = () => {
      rInsert();
      ui();
    };
    $('cEmp').onclick = () => {
      if (!A.hired.carretera) return;
      RD.autoOn = !RD.autoOn;
      if (!RD.autoOn) WG.paused = true;
      ui();
    };
    $('cPau').onclick = () => {
      if (!rAuto() && WG.playing) WG.paused = !WG.paused;
      ui();
    };
    c.querySelectorAll('[data-h]').forEach(b => {
      const k = b.dataset.h,
        on = e => {
          e.preventDefault();
          if (!WG.playing) rInsert();
          if (rAuto()) RD.autoOn = false;
          WG.paused = false;
          rKeys[k] = 1;
          ui();
        },
        off = () => {
          rKeys[k] = 0;
        };
      b.addEventListener('pointerdown', on);
      b.addEventListener('pointerup', off);
      b.addEventListener('pointerleave', off);
      b.addEventListener('pointercancel', off);
    });
    return;
  }
  if (v === 'come') {
    c.innerHTML = `<a class="btn" href="#salon">← Salón</a><button class="btn gold" id="cIns">Meter fichas</button><button class="btn" id="cEmp"></button><button class="btn" id="cPau">Pausa</button><div class="pad keys"><button class="u" data-d="3" aria-label="Arriba">▲</button><button class="l" data-d="2" aria-label="Izquierda">◀</button><button class="d" data-d="1" aria-label="Abajo">▼</button><button class="r" data-d="0" aria-label="Derecha">▶</button></div>`;
    $('cIns').onclick = () => {
      cInsert();
      ui();
    };
    $('cEmp').onclick = () => {
      if (!A.hired.come) return;
      C.autoOn = !C.autoOn;
      if (!C.autoOn) Z.paused = true;
      ui();
    };
    $('cPau').onclick = () => {
      if (!cAuto() && Z.playing) Z.paused = !Z.paused;
      ui();
    };
    c.querySelector('.pad').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b) cTurn(+b.dataset.d);
      ui();
    });
    return;
  }
  if (v === 'invasores') {
    c.innerHTML = `<a class="btn" href="#salon">← Salón</a><button class="btn gold" id="cIns">Meter fichas</button><button class="btn" id="cEmp"></button><button class="btn" id="cPau">Pausa</button><div class="pad"><button data-h="l" aria-label="Izquierda">◀</button><button data-h="r" aria-label="Derecha">▶</button></div>`;
    $('cIns').onclick = () => {
      iInsert();
      ui();
    };
    $('cEmp').onclick = () => {
      if (!A.hired.invasores) return;
      I.autoOn = !I.autoOn;
      if (!I.autoOn) V.paused = true;
      ui();
    };
    $('cPau').onclick = () => {
      if (!iAuto() && V.playing) V.paused = !V.paused;
      ui();
    };
    c.querySelectorAll('[data-h]').forEach(b => {
      const k = b.dataset.h,
        on = e => {
          e.preventDefault();
          if (!V.playing) iInsert();
          if (iAuto()) I.autoOn = false;
          V.paused = false;
          iKeys[k] = 1;
          ui();
        },
        off = () => {
          iKeys[k] = 0;
        };
      b.addEventListener('pointerdown', on);
      b.addEventListener('pointerup', off);
      b.addEventListener('pointerleave', off);
      b.addEventListener('pointercancel', off);
    });
    return;
  }
  const pad =
    v === 'serpiente'
      ? `<div class="pad keys"><button class="u" data-a="0,-1" aria-label="Arriba">▲</button><button class="l" data-a="-1,0" aria-label="Izquierda">◀</button><button class="d" data-a="0,1" aria-label="Abajo">▼</button><button class="r" data-a="1,0" aria-label="Derecha">▶</button></div>`
      : `<div class="pad keys"><button class="u" data-a="rot" aria-label="Girar">⟳</button><button class="x" data-a="drop" aria-label="Soltar">⤓</button><button class="l" data-a="l" aria-label="Izquierda">◀</button><button class="d" data-a="down" aria-label="Bajar">▼</button><button class="r" data-a="r" aria-label="Derecha">▶</button></div>`;
  c.innerHTML = `<a class="btn" href="#salon">← Salón</a><button class="btn gold" id="cIns">Meter ficha</button><button class="btn" id="cEmp"></button><button class="btn" id="cPau">Pausa</button>${pad}`;
  $('cIns').onclick = () => {
    v === 'serpiente' ? sInsert() : kAct('start');
    ui();
  };
  $('cEmp').onclick = () => {
    if (v === 'serpiente') {
      if (!A.hired.serpiente) return;
      S.autoOn = !S.autoOn;
      if (!S.autoOn) G.paused = true;
    } else {
      if (!kHired()) return;
      K.autoOn = !K.autoOn;
      boards[0].plan = null;
      if (!K.autoOn) kpaused = true;
    }
    ui();
  };
  $('cPau').onclick = () => {
    if (v === 'serpiente') {
      if (!sAuto() && G.playing) G.paused = !G.paused;
    } else if (!isAI(boards[0])) kpaused = !kpaused;
    ui();
  };
  c.querySelector('.pad').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (v === 'serpiente') sTurn(...b.dataset.a.split(',').map(Number));
    else kAct(b.dataset.a);
    ui();
  });
}
let shownF = -1;
function ui(full) {
  const f = Math.floor(A.fichas);
  // Cabecera: tu nombre si el salón es tuyo; si no, el que le puso el último jugador que lo compró.
  const tn = A.own ? arcadeName() : sharedName || "Paco's Arcade";
  if ($('title').textContent !== tn) $('title').textContent = tn;
  const tt = A.own
    ? 'Este salón es tuyo y lleva el nombre que le pusiste. Toca el letrero de neón para cambiarlo.'
    : sharedName
      ? `Así lo bautizó el último jugador que llegó al final del juego${sharedSince > 0 ? `, hace ${fmtDur(Date.now() - sharedSince).toLowerCase()}` : ''}. ¿Serás tú el próximo?`
      : 'Don Paco lleva cuarenta años al frente de este salón.';
  if ($('titleTip').textContent !== tt) $('titleTip').textContent = tt;
  $('hF').textContent = fmt(f);
  $('hT').textContent = fmt(A.tiques);
  const r = rateOf();
  A.rateT = r;
  $('hR').textContent = fmtR(r) + '/s';
  $('hC').style.width = ((A.caja / cajaMs()) * 100).toFixed(1) + '%';
  const gb = $('gift');
  gb.hidden = A.fichas >= 1;
  if (A.fichas < 1) {
    const ready = giftReady();
    gb.disabled = !ready;
    gb.textContent = ready
      ? `Don Paco te regala ${giftAmt()} fichas`
      : `Don Paco te ayuda en ${Math.ceil((A.giftAt - Date.now()) / 1000)} s`;
  }
  $('cajaTip').textContent =
    `La caja te da una ficha cada ${(cajaMs() / 1000).toFixed(1).replace('.', ',')} s, y si te quedas sin ninguna Don Paco te regala unas cuantas.`;
  if (view === 'salon') {
    upPrize(full);
    upStaff(full);
    upMach(full);
    goalUI();
    const fb = $('finalBox');
    fb.hidden = !pl('gigante');
    if (!fb.hidden) {
      const b = $('finalBuy');
      if (A.own) {
        $('finalTxt').textContent =
          'El salón es tuyo. Don Paco te manda una postal desde la playa: «¡Cuídamelo bien!» (Toca la postal de la pared para volver a ver el final, y el letrero para cambiarle el nombre.)';
        b.hidden = true;
      } else {
        b.disabled = A.tiques < BAL.final;
        b.textContent = `Comprar el salón · ${fmt(BAL.final)} tiques`;
      }
    }
  }
  if (view === 'serpiente') {
    $('sCoins').textContent = fmt(S.coins);
    $('sTr').textContent = fmtR(rateOf('serpiente'));
    $('sPer').textContent =
      `Monedas por fruta: ${fmt((1 + sl('juice')) * tailM() * (1 + 0.5 * S.scales))} · tiques ×${lvT('serpiente').toFixed(1).replace('.', ',')} por largo (+2 % por segmento) · la partida cuesta ${price('serpiente')} ${price('serpiente') > 1 ? 'fichas' : 'ficha'}`;
    upS(full);
    $('sScl').textContent = `${S.scales}/${BAL.presCap}`;
    $('sBar').style.width = S.scales >= BAL.presCap ? '100%' : '0%';
    $('sNext').textContent =
      S.scales >= BAL.presCap
        ? 'Tienes todas las escamas'
        : `Siguiente escama: ${S.fulls || 0} / ${scaleNeed(S.scales + 1)} pantallas llenas · tu récord de largo: ${S.best} de ${N() * N() - 1}`;
    if (S.scales < BAL.presCap) {
      const lo = scaleNeed(S.scales),
        hi = scaleNeed(S.scales + 1),
        f = S.fulls || 0;
      $('sBar').style.width =
        (f > lo || S.scales > 0
          ? Math.min(100, ((f - lo) / (hi - lo)) * 100)
          : Math.min(100, (S.best / (N() * N() - 1)) * 100)
        ).toFixed(1) + '%';
    }
  }
  if (view === 'carretera') {
    $('rPts').textContent = fmt(RD.pts);
    $('rTr').textContent = fmtR(rateOf('carretera'));
    $('rPer').textContent = `Tramo ${WG.playing ? WG.tramo : 1}: pesetas ×${tramoM(WG.playing ? WG.tramo : 1)
      .toFixed(1)
      .replace(
        '.',
        ',',
      )} y tiques ×${lvT('carretera').toFixed(2).replace('.', ',')} (cada tramo +50 % pesetas y +25 % tiques, hasta el 20) · la partida cuesta ${price('carretera')} fichas`;
    upR(full);
    const mx = RD.cups >= BAL.presCap,
      lo = cupNeed(RD.cups),
      hi = cupNeed(RD.cups + 1),
      dd = RD.dist || 0;
    $('rCp').textContent = `${RD.cups}/${BAL.presCap}`;
    $('rBar').style.width = mx
      ? '100%'
      : Math.min(100, Math.max(0, (dd - lo) / (hi - lo)) * 100).toFixed(1) + '%';
    $('rNext').textContent = mx
      ? 'Tienes todas las copas'
      : `Siguiente copa: ${(dd / 1000).toFixed(1).replace('.', ',')} / ${(hi / 1000).toFixed(1).replace('.', ',')} km recorridos · récord: tramo ${RD.best || 1}`;
  }
  if (view === 'moto') {
    $('mPts').textContent = fmt(MO.pts);
    $('mTr').textContent = fmtR(rateOf('moto'));
    $('mPer').textContent = `Vuelta ${MX.playing ? MX.lap : 1}: puntos ×${lapM(MX.playing ? MX.lap : 1)
      .toFixed(1)
      .replace(
        '.',
        ',',
      )} y tiques ×${lvT('moto').toFixed(2).replace('.', ',')} (cada vuelta +50 % puntos y +25 % tiques, hasta la 20) · racha ${MX.playing ? MX.streak || 0 : 0}: puntos ×${streakPts().toFixed(1).replace('.', ',')} (récord ${MO.bestStreak || 0}) · la partida cuesta ${price('moto')} fichas`;
    upM(full);
    const mx = MO.tro >= BAL.presCap,
      lo = troNeed(MO.tro),
      hi = troNeed(MO.tro + 1),
      jj = MO.jumps || 0;
    $('mTp').textContent = `${MO.tro}/${BAL.presCap}`;
    $('mBar').style.width = mx
      ? '100%'
      : Math.min(100, Math.max(0, (jj - lo) / (hi - lo)) * 100).toFixed(1) + '%';
    $('mNext').textContent = mx
      ? 'Tienes todos los trofeos'
      : `Siguiente trofeo: ${fmt(jj)} / ${fmt(hi)} saltos (un mortal cuenta 6) · récord: vuelta ${MO.best || 1}`;
  }
  if (view === 'come') {
    $('cPts').textContent = fmt(C.pts);
    $('cTr').textContent = fmtR(rateOf('come'));
    $('cPer').textContent = `Laberinto ${Z.playing ? Z.level : 1}: cocos ×${levelM(Z.playing ? Z.level : 1)
      .toFixed(2)
      .replace(
        '.',
        ',',
      )} y tiques ×${lvT('come').toFixed(1).replace('.', ',')} (cada laberinto +40 % cocos hasta el 10 y +30 % tiques hasta el 8) · la partida cuesta ${price('come')} fichas`;
    upC(full);
    const mx = C.crowns >= BAL.presCap,
      lo = crownNeed(C.crowns),
      hi = crownNeed(C.crowns + 1),
      ee = C.eaten || 0;
    $('cCr').textContent = `${C.crowns}/${BAL.presCap}`;
    $('cBar').style.width = mx
      ? '100%'
      : Math.min(100, Math.max(0, (ee - lo) / (hi - lo)) * 100).toFixed(1) + '%';
    $('cNext').textContent = mx
      ? 'Tienes todas las coronas'
      : `Siguiente corona: ${fmt(ee)} / ${fmt(hi)} cocos comidos · récord: laberinto ${C.best || 1}`;
  }
  if (view === 'invasores') {
    $('iPts').textContent = fmt(I.pts);
    $('iTr').textContent = fmtR(rateOf('invasores'));
    $('iPer').textContent = `Oleada ${V.playing ? V.wave : 1}: estrellas ×${waveM(V.playing ? V.wave : 1)
      .toFixed(1)
      .replace(
        '.',
        ',',
      )} y tiques ×${lvT('invasores').toFixed(1).replace('.', ',')} (cada oleada +50 % estrellas y +25 % tiques, hasta la 100) · la partida cuesta ${price('invasores')} fichas`;
    upI(full);
    const mx = I.medals >= BAL.presCap,
      lo = medalNeed(I.medals),
      hi = medalNeed(I.medals + 1),
      kk = I.kills || 0;
    $('iMed').textContent = `${I.medals}/${BAL.presCap}`;
    $('iBar').style.width = mx
      ? '100%'
      : Math.min(100, Math.max(0, (kk - lo) / (hi - lo)) * 100).toFixed(1) + '%';
    $('iNext').textContent = mx
      ? 'Tienes todas las medallas'
      : `Siguiente medalla: ${fmt(kk)} / ${fmt(hi)} invasores derribados · récord: oleada ${I.best || 0}`;
  }
  if (view === 'bloques') {
    $('kPts').textContent = fmt(K.pts);
    $('kTr').textContent = fmtR(rateOf('bloques'));
    $('kPer').textContent =
      `Cada línea: ${fmt(lineVal())} puntos · ${boards.length} ${boards.length > 1 ? 'tableros' : 'tablero'} · cada partida cuesta ${price('bloques')} ${price('bloques') > 1 ? 'fichas' : 'ficha'}`;
    upK(full);
    {
      const mx = K.gems >= BAL.presCap,
        lo = gemNeed(K.gems),
        hi = gemNeed(K.gems + 1),
        lp = K.lp || 0;
      $('kGem').textContent = `${K.gems}/${BAL.presCap}`;
      $('kBar').style.width = mx ? '100%' : Math.min(100, ((lp - lo) / (hi - lo)) * 100).toFixed(1) + '%';
      $('kNext').textContent = mx
        ? 'Tienes todos los cristales'
        : `Siguiente cristal: ${fmt(lp)} / ${fmt(hi)} líneas`;
    }
  }
  if (view !== 'salon' && $('cEmp')) {
    const sn = view === 'serpiente',
      iv = view === 'invasores',
      cv = view === 'come',
      rv = view === 'carretera',
      mo = view === 'moto',
      h = sn
        ? A.hired.serpiente
        : iv
          ? A.hired.invasores
          : cv
            ? A.hired.come
            : rv
              ? A.hired.carretera
              : mo
                ? A.hired.moto
                : kHired(),
      on = sn ? sAuto() : iv ? iAuto() : cv ? cAuto() : rv ? rAuto() : mo ? mAuto() : isAI(boards[0]),
      who = sn ? 'Lucía' : iv ? 'Nuria' : cv ? 'Marta' : rv ? 'Óscar' : mo ? 'Toni' : 'Dani';
    const e = $('cEmp');
    e.disabled = !h;
    e.classList.toggle('on', !!on);
    e.textContent = !h ? `Sin empleado` : on ? `Juega ${who}` : `Juegas tú`;
    const playing = sn
      ? G.playing
      : iv
        ? V.playing
        : cv
          ? Z.playing
          : rv
            ? WG.playing
            : mo
              ? MX.playing
              : boards[0].playing;
    const pr = price(view);
    $('cIns').disabled = !!playing || on || A.fichas < pr;
    $('cIns').textContent =
      A.fichas < pr ? `Faltan fichas (${pr})` : `Meter ${pr > 1 ? pr + ' fichas' : 'ficha'}`;
    $('cPau').disabled = !!on || !playing;
    $('cPau').textContent = (
      sn ? G.paused : iv ? V.paused : cv ? Z.paused : rv ? WG.paused : mo ? MX.paused : kpaused
    )
      ? 'Seguir'
      : 'Pausa';
  }
}
