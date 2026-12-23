// Interfaz HTML: cabecera, tiendas de mejoras, premios, empleados, objetivo actual y panel de cada máquina.
// ================= interfaz HTML =================
// Los textos fijos de la página (data-i18n…) se ponen en el idioma elegido antes de nada.
applyI18n();
// Nombre que el jugador le pone al salón al comprarlo (se guarda en A.name).
const arcadeName = () => (A.own && A.name) || (A.own ? tr('name.yours') : "Paco's Arcade");
// Si hay servidor (js/online.js), el nombre también se comparte con los demás jugadores.
function askName(done) {
  const box = document.createElement('div');
  box.className = 'namebox';
  box.innerHTML = `<form><h3>${tr('name.ask')}</h3>
    <input maxlength="20" placeholder="${tr('name.ph')}" aria-label="${tr('name.label')}">
    ${ONLINE.url ? `<small>${tr('name.shared')}</small>` : ''}
    <div class="ts"></div>
    <button class="btn gold">${tr('name.ok')}</button></form>`;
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
        if (r.ok) toast(tr('name.sharedOk', { name: A.name }));
        else if (!r.skipped) toast(tr('name.sharedFail', { name: A.name, err: r.error || 'error' }));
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
    bus.emit('named', A.name);
    if (useTs && A.name && !token) {
      // Aún no ha terminado la comprobación: esperamos (como mucho 8 s) y seguimos solos.
      waiting = true;
      btn.disabled = true;
      btn.textContent = tr('name.checking');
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
      t: known(id) ? tr('goal.open', { m: n }) : tr('goal.discover'),
      h: A.tiques,
      n: BAL.unlock[id],
      u: tr('u.tickets'),
      tab: 'maquinas',
    };
  const hire = (id, t) =>
    !A.hired[id] && { t, h: A.tiques, n: BAL.hire[id], u: tr('u.tickets'), tab: 'personal' };
  const prize = (id, t) =>
    A.totalT < BAL.req[id] && { t, h: A.totalT, n: BAL.req[id], u: tr('u.ticketsWon'), tab: 'premios' };
  const G = [
    () => hire('serpiente', tr('goal.hire.serpiente')),
    () => prize('gorra', tr('goal.prize.gorra')),
    () => open('bloques', tr('m.bloques.n')),
    () => prize('placa', tr('goal.prize.placa')),
    () => prize('trebol', tr('goal.prize.trebol')),
    () => hire('bloques', tr('goal.hire.bloques')),
    () =>
      kl('boards') < 1 && {
        t: tr('goal.boards'),
        h: K.pts,
        n: ucost(kb, 0),
        u: tr('goal.boardsU'),
        tab: 'bloques',
      },
    () => prize('lata', tr('goal.prize.lata')),
    () => open('invasores', tr('m.invasores.n')),
    () => hire('invasores', tr('goal.hire.invasores')),
    () => open('come', tr('m.come.n')),
    () => hire('come', tr('goal.hire.come')),
    () => open('carretera', tr('m.carretera.n')),
    () => prize('gigante', tr('goal.prize.gigante')),
    () => hire('carretera', tr('goal.hire.carretera')),
    () => open('moto', tr('m.moto.n')),
    () => hire('moto', tr('goal.hire.moto')),
    () =>
      !pl('gigante') && {
        t: tr('goal.gigante'),
        h: A.tiques,
        n: BAL.prize.gigante[0],
        u: tr('u.tickets'),
        tab: 'premios',
      },
    () =>
      !A.own && {
        t: tr('goal.final'),
        h: A.tiques,
        n: BAL.final,
        u: tr('u.tickets'),
        tab: 'oferta',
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
    t.textContent = tr('goal.done');
    $('gB').style.width = '100%';
    $('gN').textContent = '';
    return;
  }
  t.textContent = g.t;
  $('goalBox').title = tr('goal.title', { g: g.t });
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
const fmtR = r => (r < 100 ? dec(r) : fmt(r));
const giftReady = () => A.fichas < 1 && Date.now() >= A.giftAt;
function buyArcade() {
  if (A.own || !pl('gigante') || A.tiques < BAL.final) return;
  A.tiques -= BAL.final;
  A.own = 1;
  bus.emit('salon', Math.round(A.play || 0));
  closeMenu(false);
  setTimeout(() => bus.emit('retire', false), 400);
  play('big');
  ui(true);
  save();
}
function claimGift() {
  if (!giftReady()) return;
  play('gift');
  const n = Math.min(giftAmt(), fichaCap());
  A.fichas += n;
  A.giftAt = Date.now() + giftCd();
  bumpF();
  toast(tr('gift.toast', { n }));
  ui(true);
  save();
}
function pauseManual() {
  if (view === 'serpiente' && G.playing && !sAuto()) G.paused = true;
  else if (view === 'bloques' && kMain() && kMain().playing && !isAI(kMain())) kpaused = true;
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
        b.querySelector('em').textContent = u.max === 1 ? '' : tr('shop.lvl', { l, m: u.max });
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
      b.querySelector('.co').textContent = mx
        ? tr(u.max === 1 ? 'shop.yours' : 'shop.max')
        : `${fmt(c)}${o.unit}`;
    }
  }
  return upd;
}
let upPrize, upStaff, upMach, upS, upK, upI, upC, upR, upM;
function initUI() {
  // Los premios salen ordenados por su precio inicial, del más barato al más caro (el orden no cambia al comprar).
  upPrize = makeShop(
    $('prizes'),
    [...PR].sort((a, b) => a.b - b.b),
    {
      big: 1,
      lv: pl,
      cost: ucost,
      cur: () => A.tiques,
      pay: c => (A.tiques -= c),
      unit: tr('u.ticketsSp'),
      lock: u => (A.totalT < u.req ? tr('pr.lock', { n: fmt(u.req) }) : ''),
      buy: u => {
        A.prize[u.id] = pl(u.id) + 1;
        bus.emit('buy', 'prize', u.id);
        toast(tr('pr.got', { p: u.n }));
      },
    },
  );
  const SD = MA.filter(m => !m.soon).map(m => ({
    id: m.id,
    n: tr('staff.n', { who: m.who, m: m.n }),
    s: m.spr,
    b: m.hire,
    g: 1,
    max: 1,
    d: () =>
      tr(A.hired[m.id] ? 'staff.hired' : 'staff.d', {
        who: m.who,
        m: m.n,
        f: ['serpiente', 'invasores', 'come'].includes(m.id),
        k: Math.round(100 - share() * 100),
      }),
  }));
  upStaff = makeShop($('staff'), SD, {
    big: 1,
    lv: id => (A.hired[id] ? 1 : 0),
    cost: u => u.b,
    cur: () => A.tiques,
    pay: c => (A.tiques -= c),
    unit: tr('u.ticketsSp'),
    bg: '#3a1c24',
    nm: u => (known(u.id) ? u.n : '???'),
    ico: u => (known(u.id) ? u.s : 'tarp'),
    lock: u => hireLock(u.id),
    buy: u => {
      A.hired[u.id] = 1;
      bus.emit('buy', 'staff', u.id);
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
        toast(tr('staff.start', { who: m.who, m: m.n }));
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
    d: () => {
      const lv = Object.keys(BAL.tier).indexOf(m.id) + 1;
      return !known(m.id)
        ? tr('mach.mystery', { lv })
        : (m.soon ? tr('mach.soon') : A.owned[m.id] ? tr('mach.open') : '') +
            tr('mach.d', { sub: m.sub, lv, x: BAL.tier[m.id] });
    },
  }));
  upMach = makeShop($('machines'), MD, {
    big: 1,
    nm: u => (known(u.id) ? u.n : '???'),
    ico: u => (known(u.id) ? u.s : 'tarp'),
    lv: id => (A.owned[id] ? 1 : 0),
    cost: u => u.b,
    cur: () => A.tiques,
    pay: c => (A.tiques -= c),
    unit: tr('u.ticketsSp'),
    lock: u => (u.soon ? tr('mach.soonLock', { n: fmt(u.b) }) : ''),
    buy: u => {
      A.owned[u.id] = 1;
      bus.emit('buy', 'machine', u.id);
      if (u.id === 'bloques') build();
      toast(tr('mach.opened', { m: u.n }));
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
        ? tr('lock.needs', { who: 'Lucía' })
        : u.after && !sl(u.after)
          ? tr('lock.needsGold')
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
    lock: u => (u.need && !A.hired.carretera ? tr('lock.needs', { who: 'Óscar' }) : ''),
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
    lock: u => (u.need && !A.hired.moto ? tr('lock.needs', { who: 'Toni' }) : ''),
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
    lock: u => (u.need && !A.hired.come ? tr('lock.needs', { who: 'Marta' }) : ''),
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
    lock: u => (u.need && !A.hired.invasores ? tr('lock.needs', { who: 'Nuria' }) : ''),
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
    lock: u => (u.need && !kHired() ? tr('lock.needs', { who: 'Dani' }) : ''),
    hide: u => u.need && !kHired(),
    buy: u => {
      K.up[u.id] = kl(u.id) + 1;
      if (u.id === 'width' || u.id === 'boards') build();
    },
  });
  $('gift').onclick = claimGift;
  let w = 0;
  $('wipe').onclick = () => {
    if (!w) {
      w = 1;
      $('wipe').textContent = tr('wipe.sure');
      setTimeout(() => {
        w = 0;
        $('wipe').textContent = tr('wipe.btn');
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
    $('wipe').textContent = tr('wipe.btn');
    save();
    location.hash = '#salon';
    ui(true);
    showIntro();
  };
}
// Botones de la cabina (meter fichas, empleado y pausa) y, en pantallas táctiles, los mandos de cada máquina.
const CTL = {
  serpiente: {
    ins: () => sInsert(),
    hired: () => A.hired.serpiente,
    emp: () => {
      S.autoOn = !S.autoOn;
      if (!S.autoOn) G.paused = true;
    },
    pause: () => {
      if (!sAuto() && G.playing) G.paused = !G.paused;
    },
    pad: `<div class="pad keys"><button class="u" data-a="0,-1" aria-label="${tr('pad.up')}">▲</button><button class="l" data-a="-1,0" aria-label="${tr('pad.left')}">◀</button><button class="d" data-a="0,1" aria-label="${tr('pad.down')}">▼</button><button class="r" data-a="1,0" aria-label="${tr('pad.right')}">▶</button></div>`,
    tap: a => sTurn(...a.split(',').map(Number)),
  },
  bloques: {
    ins: () => kAct('start'),
    hired: () => kHired(),
    emp: () => {
      K.autoOn = !K.autoOn;
      kMain().plan = null;
      if (!K.autoOn) kpaused = true;
    },
    pause: () => {
      if (!isAI(kMain())) kpaused = !kpaused;
    },
    pad: `<div class="pad keys"><button class="u" data-a="rot" aria-label="${tr('pad.rot')}">⟳</button><button class="x" data-a="drop" aria-label="${tr('pad.drop')}">⤓</button><button class="l" data-a="l" aria-label="${tr('pad.left')}">◀</button><button class="d" data-a="down" aria-label="${tr('pad.soft')}">▼</button><button class="r" data-a="r" aria-label="${tr('pad.right')}">▶</button></div>`,
    tap: a => kAct(a),
  },
  come: {
    ins: () => cInsert(),
    hired: () => A.hired.come,
    emp: () => {
      C.autoOn = !C.autoOn;
      if (!C.autoOn) Z.paused = true;
    },
    pause: () => {
      if (!cAuto() && Z.playing) Z.paused = !Z.paused;
    },
    pad: `<div class="pad keys"><button class="u" data-a="3" aria-label="${tr('pad.up')}">▲</button><button class="l" data-a="2" aria-label="${tr('pad.left')}">◀</button><button class="d" data-a="1" aria-label="${tr('pad.down')}">▼</button><button class="r" data-a="0" aria-label="${tr('pad.right')}">▶</button></div>`,
    tap: a => cTurn(+a),
  },
  invasores: {
    ins: () => iInsert(),
    hired: () => A.hired.invasores,
    emp: () => {
      I.autoOn = !I.autoOn;
      if (!I.autoOn) V.paused = true;
    },
    pause: () => {
      if (!iAuto() && V.playing) V.paused = !V.paused;
    },
    pad: `<div class="pad"><button data-h="l" aria-label="${tr('pad.left')}">◀</button><button data-h="r" aria-label="${tr('pad.right')}">▶</button></div>`,
    hold: () => ({
      keys: iKeys,
      playing: V.playing,
      go: () => {
        if (iAuto()) I.autoOn = false;
        V.paused = false;
      },
    }),
  },
  carretera: {
    ins: () => rInsert(),
    hired: () => A.hired.carretera,
    emp: () => {
      RD.autoOn = !RD.autoOn;
      if (!RD.autoOn) WG.paused = true;
    },
    pause: () => {
      if (!rAuto() && WG.playing) WG.paused = !WG.paused;
    },
    pad: `<div class="pad"><button data-h="l" aria-label="${tr('pad.left')}">◀</button><button data-h="b" aria-label="${tr('pad.brake')}">▼</button><button data-h="r" aria-label="${tr('pad.right')}">▶</button></div>`,
    hold: () => ({
      keys: rKeys,
      playing: WG.playing,
      go: () => {
        if (rAuto()) RD.autoOn = false;
        WG.paused = false;
      },
    }),
  },
  moto: {
    ins: () => mInsert(),
    hired: () => A.hired.moto,
    emp: () => {
      MO.autoOn = !MO.autoOn;
      if (!MO.autoOn) MX.paused = true;
    },
    pause: () => {
      if (!mAuto() && MX.playing) MX.paused = !MX.paused;
    },
    pad: `<div class="pad"><button data-h="l" aria-label="${tr('pad.back')}">↺</button><button data-h="r" aria-label="${tr('pad.fwd')}">↻</button></div>`,
    hold: () => ({
      keys: mKeys,
      playing: MX.playing,
      go: () => {
        if (mAuto()) MO.autoOn = false;
        MX.paused = false;
      },
    }),
  },
};
function ctlFor(v) {
  const c = $('ctl'),
    p = $('pad');
  if (v === 'salon') {
    c.innerHTML = p.innerHTML = '';
    return;
  }
  const m = CTL[v];
  c.innerHTML =
    `<button class="hb gold" id="cIns"><i class="gp a">A</i><i class="kb">${tr('kb.enter')}</i><span></span></button>` +
    '<button class="hb" id="cEmp"><i class="gp x">X</i><i class="kb">E</i><span></span></button>' +
    `<button class="hb" id="cPau"><i class="gp st">≡</i><i class="kb">P</i><span>${tr('ctl.pause')}</span></button>`;
  p.innerHTML = m.pad;
  $('cIns').onclick = () => {
    m.ins();
    ui();
  };
  $('cEmp').onclick = () => {
    if (!m.hired()) return;
    m.emp();
    ui();
  };
  $('cPau').onclick = () => {
    m.pause();
    ui();
  };
  if (m.tap)
    p.querySelector('.pad').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      m.tap(b.dataset.a);
      ui();
    });
  // Moverse: mientras mantienes el botón; si no había partida, la empieza.
  p.querySelectorAll('[data-h]').forEach(b => {
    const k = b.dataset.h,
      on = e => {
        e.preventDefault();
        const h = m.hold();
        if (!h.playing) m.ins();
        h.go();
        h.keys[k] = 1;
        ui();
      },
      off = () => {
        m.hold().keys[k] = 0;
      };
    b.addEventListener('pointerdown', on);
    b.addEventListener('pointerup', off);
    b.addEventListener('pointerleave', off);
    b.addEventListener('pointercancel', off);
  });
}
let shownF = -1;
function ui(full) {
  const f = Math.floor(A.fichas);
  $('hF').textContent = fmt(f);
  // Tope de fichas: se ve al lado («/40») y el chip se marca cuando está lleno.
  const cap = fichaCap();
  $('hFc').textContent = '/' + cap;
  $('cF').classList.toggle('full', f >= cap);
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
    const h = ready
      ? `<i class="gp x">X</i>${tr('gift.btn', { n: Math.min(giftAmt(), fichaCap()) })}`
      : tr('gift.wait', { s: Math.ceil((A.giftAt - Date.now()) / 1000) });
    if (gb.dataset.h !== h) gb.innerHTML = gb.dataset.h = h;
  }
  $('cajaTip').textContent = tr('caja.tip', { s: dec(cajaMs() / 1000), cap });
  // Las tiendas del salón se actualizan también dentro de una máquina: así el botón «Salón» avisa si allí hay algo
  // que comprar.
  upPrize(full);
  upStaff(full);
  upMach(full);
  hudUI();
  if (view === 'salon') goalUI();
  if (view === 'serpiente') {
    $('sCoins').textContent = fmt(S.coins);
    $('sTr').textContent = fmtR(rateOf('serpiente'));
    $('sPer').textContent = tr('per.s', {
      c: fmt((1 + sl('juice')) * tailM() * (1 + 0.5 * S.scales)),
      x: dec(lvT('serpiente')),
      n: price('serpiente'),
    });
    upS(full);
    $('sScl').textContent = `${S.scales}/${BAL.presCap}`;
    $('sBar').style.width = S.scales >= BAL.presCap ? '100%' : '0%';
    $('sNext').textContent =
      S.scales >= BAL.presCap
        ? tr('next.s.all')
        : tr('next.s', { f: S.fulls || 0, n: scaleNeed(S.scales + 1), b: S.best, m: N() * N() - 1 });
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
    $('rPer').textContent = tr('per.r', {
      t: WG.playing ? WG.tramo : 1,
      x: dec(tramoM(WG.playing ? WG.tramo : 1)),
      y: dec(lvT('carretera'), 2),
      n: price('carretera'),
    });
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
      ? tr('next.r.all')
      : tr('next.r', { d: dec(dd / 1000), n: dec(hi / 1000), b: RD.best || 1 });
  }
  if (view === 'moto') {
    $('mPts').textContent = fmt(MO.pts);
    $('mTr').textContent = fmtR(rateOf('moto'));
    $('mPer').textContent = tr('per.m', {
      l: MX.playing ? MX.lap : 1,
      x: dec(lapM(MX.playing ? MX.lap : 1)),
      y: dec(lvT('moto'), 2),
      s: MX.playing ? MX.streak || 0 : 0,
      z: dec(streakPts()),
      b: MO.bestStreak || 0,
      n: price('moto'),
    });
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
      ? tr('next.m.all')
      : tr('next.m', { j: fmt(jj), n: fmt(hi), b: MO.best || 1 });
  }
  if (view === 'come') {
    $('cPts').textContent = fmt(C.pts);
    $('cTr').textContent = fmtR(rateOf('come'));
    $('cPer').textContent = tr('per.c', {
      l: Z.playing ? Z.level : 1,
      x: dec(levelM(Z.playing ? Z.level : 1), 2),
      y: dec(lvT('come')),
      n: price('come'),
    });
    upC(full);
    const mx = C.crowns >= BAL.presCap,
      lo = crownNeed(C.crowns),
      hi = crownNeed(C.crowns + 1),
      ee = C.eaten || 0;
    $('cCr').textContent = `${C.crowns}/${BAL.presCap}`;
    $('cBar').style.width = mx
      ? '100%'
      : Math.min(100, Math.max(0, (ee - lo) / (hi - lo)) * 100).toFixed(1) + '%';
    $('cNext').textContent = mx ? tr('next.c.all') : tr('next.c', { e: fmt(ee), n: fmt(hi), b: C.best || 1 });
  }
  if (view === 'invasores') {
    $('iPts').textContent = fmt(I.pts);
    $('iTr').textContent = fmtR(rateOf('invasores'));
    $('iPer').textContent = tr('per.i', {
      w: V.playing ? V.wave : 1,
      x: dec(waveM(V.playing ? V.wave : 1)),
      y: dec(lvT('invasores')),
      n: price('invasores'),
    });
    upI(full);
    const mx = I.medals >= BAL.presCap,
      lo = medalNeed(I.medals),
      hi = medalNeed(I.medals + 1),
      kk = I.kills || 0;
    $('iMed').textContent = `${I.medals}/${BAL.presCap}`;
    $('iBar').style.width = mx
      ? '100%'
      : Math.min(100, Math.max(0, (kk - lo) / (hi - lo)) * 100).toFixed(1) + '%';
    $('iNext').textContent = mx ? tr('next.i.all') : tr('next.i', { k: fmt(kk), n: fmt(hi), b: I.best || 0 });
  }
  if (view === 'bloques') {
    $('kPts').textContent = fmt(K.pts);
    $('kTr').textContent = fmtR(rateOf('bloques'));
    $('kPer').textContent = tr('per.k', { v: fmt(lineVal()), b: boards.length, n: price('bloques') });
    upK(full);
    {
      const mx = K.gems >= BAL.presCap,
        lo = gemNeed(K.gems),
        hi = gemNeed(K.gems + 1),
        lp = K.lp || 0;
      $('kGem').textContent = `${K.gems}/${BAL.presCap}`;
      $('kBar').style.width = mx ? '100%' : Math.min(100, ((lp - lo) / (hi - lo)) * 100).toFixed(1) + '%';
      $('kNext').textContent = mx ? tr('next.k.all') : tr('next.k', { l: fmt(lp), n: fmt(hi) });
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
      on = sn ? sAuto() : iv ? iAuto() : cv ? cAuto() : rv ? rAuto() : mo ? mAuto() : isAI(kMain()),
      who = sn ? 'Lucía' : iv ? 'Nuria' : cv ? 'Marta' : rv ? 'Óscar' : mo ? 'Toni' : 'Dani';
    const e = $('cEmp');
    e.disabled = !h;
    e.classList.toggle('on', !!on);
    e.lastChild.textContent = !h ? tr('ctl.noEmp') : on ? tr('ctl.empPlays', { who }) : tr('ctl.youPlay');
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
              : kMain().playing;
    const pr = price(view);
    $('cIns').disabled = !!playing || on || A.fichas < pr;
    $('cIns').lastChild.textContent = A.fichas < pr ? tr('ctl.need', { n: pr }) : tr('ctl.insert', { n: pr });
    $('cPau').disabled = !!on || !playing;
    $('cPau').lastChild.textContent = (
      sn ? G.paused : iv ? V.paused : cv ? Z.paused : rv ? WG.paused : mo ? MX.paused : kpaused
    )
      ? tr('ctl.resume')
      : tr('ctl.pause');
  }
}
