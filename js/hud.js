// HUD y menús: el panel lateral con pestañas (premios, mejoras, ajustes…), la selección de máquinas
// con teclado o mando en el salón, los avisos de «hay algo que comprar» y la pantalla completa.
// ================= panel lateral =================
const MENU = { open: false, kind: null, tab: {}, foc: null, ret: null };
// En el salón: premios, personal y máquinas. En una máquina: mejoras y progreso. Y los ajustes.
const menuSec = () => $(MENU.kind === 'ajustes' ? 'p-ajustes' : 'p-' + view);
const menuTabs = () => [...menuSec().querySelectorAll(':scope > .tab')];
const curTab = () => {
  if (MENU.kind === 'ajustes') return 'ajustes';
  const t = menuTabs();
  return t.some(x => x.dataset.tab === MENU.tab[view]) ? MENU.tab[view] : t[0].dataset.tab;
};

function openMenu(tab) {
  if (document.body.classList.contains('cine')) return;
  const kind = tab === 'ajustes' ? 'ajustes' : 'view';
  // Pulsar otra vez el mismo botón cierra el panel.
  if (MENU.open && MENU.kind === kind && (!tab || kind === 'ajustes' || tab === curTab())) return closeMenu();
  pauseManual();
  // Al cerrar, el foco vuelve al botón que abrió el panel (o al que le corresponde si se abrió con una tecla).
  if (!MENU.open) {
    const a = document.activeElement;
    MENU.ret =
      a && a !== document.body && a.closest && a.closest('.hud')
        ? a
        : kind === 'ajustes'
          ? $('bSet')
          : view === 'salon'
            ? $('bSal')
            : $('bUp');
  }
  MENU.open = true;
  MENU.kind = kind;
  if (kind === 'view' && tab) MENU.tab[view] = tab;
  for (const s of document.querySelectorAll('.msec')) s.hidden = s !== menuSec();
  $('menu').hidden = $('scrim').hidden = false;
  $('menuT').textContent =
    kind === 'ajustes'
      ? tr('menu.settings')
      : view === 'salon'
        ? tr('menu.salon')
        : MA.find(m => m.id === view).n;
  buildTabs();
  play('whoosh');
  ui(true);
  menuFocus(0, true);
}
function closeMenu(restore = true) {
  if (!MENU.open) return;
  MENU.open = false;
  if (MENU.foc) MENU.foc.classList.remove('gfocus');
  MENU.foc = null;
  $('menu').hidden = $('scrim').hidden = true;
  const r = MENU.ret;
  MENU.ret = null;
  if (restore && r && r.offsetParent && !document.body.classList.contains('padmode')) {
    r.focus({ preventScroll: true });
    // El foco está en un botón: que no se vea a la vez el marco de una máquina.
    SAL.show = false;
  } else if (document.activeElement && $('menu').contains(document.activeElement))
    document.activeElement.blur();
}
function buildTabs() {
  const tabs = menuTabs(),
    cur = curTab();
  $('tabs').innerHTML =
    tabs.length > 1
      ? '<i class="gp">LB</i><i class="kb">←</i>' +
        tabs
          .map(
            t =>
              `<button role="tab" data-t="${t.dataset.tab}" aria-selected="${t.dataset.tab === cur}">${tr(t.dataset.label)}<i class="dot"></i></button>`,
          )
          .join('') +
        '<i class="gp">RB</i><i class="kb">→</i>'
      : '';
  for (const t of tabs) t.hidden = t.dataset.tab !== cur;
  tabDots();
  $('mbody').scrollTop = 0;
}
// ¿Hay algo que comprar en esa pestaña? En el salón, en cada tienda; en una máquina, en las mejoras.
const tabHas = t =>
  view === 'salon'
    ? !!(SHOPS[t] && $(SHOPS[t]).querySelector('.it:not([disabled]):not([hidden])'))
    : t === 'mejoras' && canUpgrade(view);
// Las pestañas del panel llevan el mismo punto rosa que los botones cuando hay algo que comprar.
function tabDots() {
  if (!MENU.open || MENU.kind !== 'view') return;
  for (const b of $('tabs').querySelectorAll('button')) b.classList.toggle('has', tabHas(b.dataset.t));
}
function switchTab(d) {
  if (!MENU.open || MENU.kind !== 'view') return;
  const tabs = menuTabs().map(t => t.dataset.tab),
    i = tabs.indexOf(curTab());
  MENU.tab[view] = tabs[(i + d + tabs.length) % tabs.length];
  buildTabs();
  play('move');
  menuFocus(0, true);
}
$('tabs').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  MENU.tab[view] = b.dataset.t;
  buildTabs();
  play('move');
});
$('menuX').onclick = closeMenu;
// Si el foco se mueve con el tabulador, la marca de selección lo sigue.
$('menu').addEventListener('focusin', e => {
  if (!MENU.foc || e.target === MENU.foc || !menuItems().includes(e.target)) return;
  MENU.foc.classList.remove('gfocus');
  MENU.foc = e.target;
  MENU.foc.classList.add('gfocus');
});
$('scrim').onclick = closeMenu;
$('bSet').onclick = () => openMenu('ajustes');
$('bBack').onclick = () => (location.hash = '#salon');
$('bPrev').onclick = () => cycleMachine(-1);
$('bNext').onclick = () => cycleMachine(1);
for (const b of document.querySelectorAll('[data-open]')) b.onclick = () => openMenu(b.dataset.open);

// Moverse por el panel con las flechas o la cruceta: se resalta un elemento (aunque no se pueda comprar,
// para poder leerlo) y A o Intro lo pulsa.
function menuItems() {
  const tab = menuSec().querySelector(':scope > .tab:not([hidden])');
  return [...tab.querySelectorAll('button, input[type=range]')].filter(el => el.offsetParent !== null);
}
function menuFocus(d, reset) {
  const it = menuItems();
  if (MENU.foc) MENU.foc.classList.remove('gfocus');
  if (!it.length) return (MENU.foc = null);
  let i = reset ? 0 : it.indexOf(MENU.foc);
  if (!reset) i = i < 0 ? 0 : Math.max(0, Math.min(it.length - 1, i + d));
  MENU.foc = it[i];
  // Solo se marca si se navega con teclado o mando; con ratón o dedo no hace falta.
  if (!reset || document.body.classList.contains('padmode') || HUD.keys) {
    MENU.foc.classList.add('gfocus');
    // Una mejora que aún no puedes pagar no admite foco: entonces se queda en la pestaña, dentro del panel.
    if (!MENU.foc.disabled) MENU.foc.focus({ preventScroll: true });
    else if (!$('menu').contains(document.activeElement))
      ($('tabs').querySelector('[aria-selected=true]') || $('menuX')).focus({ preventScroll: true });
    MENU.foc.scrollIntoView({ block: 'nearest', behavior: reset ? 'auto' : 'smooth' });
  }
  if (d) play('move');
}
function menuPress() {
  const el = MENU.foc;
  if (!el || !el.classList.contains('gfocus')) return menuFocus(0, false);
  if (el.disabled) return play('deny');
  if (el.type === 'range') return;
  el.click();
  // Al comprar, puede aparecer o desaparecer algo: que la marca no se pierda.
  requestAnimationFrame(() => {
    if (MENU.open && !menuItems().includes(el)) menuFocus(0, true);
  });
}
function menuSlide(d) {
  const el = MENU.foc;
  if (!el || el.type !== 'range') return false;
  el.value = Math.max(+el.min, Math.min(+el.max, +el.value + d * (+el.step || 1)));
  el.dispatchEvent(new Event('input'));
  el.dispatchEvent(new Event('change'));
  return true;
}

// ================= selección de máquinas en el salón (teclado y mando) =================
// Las seis cabinas y, al final, el mostrador de Don Paco.
const SAL = { sel: -1, show: false };
const salScene = () => game && game.scene.isActive('Salon') && game.scene.getScene('Salon');
function salMove(d) {
  const s = salScene();
  if (!s || s.busy || s.cine) return;
  // Que Intro no pulse el último botón tocado con el ratón, sino la máquina elegida.
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  const n = s.cabs.length + 1;
  SAL.sel = SAL.sel < 0 ? 0 : (SAL.sel + d + n) % n;
  SAL.show = true;
  play('move');
}
function salAct() {
  const s = salScene();
  if (!s || s.busy || s.cine) return;
  if (SAL.sel < 0 || !SAL.show) return salMove(0);
  if (SAL.sel < s.cabs.length) s.cabs[SAL.sel].act();
  else s.counterAct();
}

// ================= teclado de los menús =================
const HUD = { keys: false };
// Devuelve true si la tecla era para el HUD o un menú (y entonces la máquina no la recibe).
function hudKey(e) {
  if (document.querySelector('.namebox') || document.body.classList.contains('cine')) return false;
  const k = e.key;
  if (MENU.open) {
    HUD.keys = true;
    // Tab abre el menú y también lo cierra (para moverse dentro están las flechas).
    if (k === 'Tab') {
      e.preventDefault();
      if (!e.repeat) closeMenu();
      return true;
    }
    if (k === 'Escape') closeMenu();
    else if (k === 'q' || k === 'Q') switchTab(-1);
    else if (k === 'r' || k === 'R') switchTab(1);
    else if (k === 'ArrowDown' || k === 'ArrowUp') {
      HUD.keys = true;
      e.preventDefault();
      menuFocus(k === 'ArrowDown' ? 1 : -1);
    } else if (k === 'ArrowLeft' || k === 'ArrowRight') {
      // ← → cambian de pestaña (Premios, Personal, Máquinas…); en un control de volumen, lo mueven.
      HUD.keys = true;
      const d = k === 'ArrowRight' ? 1 : -1;
      if (MENU.foc && MENU.foc.type === 'range') {
        if (!e.isTrusted) menuSlide(d);
      } else {
        e.preventDefault();
        switchTab(d);
      }
    } else if ((k === 'Enter' || k === ' ') && MENU.foc && document.activeElement !== MENU.foc) {
      e.preventDefault();
      menuPress();
    }
    return true;
  }
  if (k === 'Escape') {
    HUD.keys = true;
    if (view === 'salon') openMenu('ajustes');
    else {
      // Al volver con el teclado, la máquina de la que vienes queda marcada en el salón.
      SAL.show = true;
      location.hash = '#salon';
    }
    return true;
  }
  if (k === 'Tab') {
    HUD.keys = true;
    e.preventDefault();
    // Mantener Tab pulsado no abre y cierra el menú una y otra vez.
    if (!e.repeat) openMenu(view === 'salon' ? MENU.tab.salon || 'premios' : 'mejoras');
    return true;
  }
  if ((k === 'z' || k === 'Z' || k === 'x' || k === 'X') && !e.repeat) {
    HUD.keys = true;
    cycleMachine(k === 'z' || k === 'Z' ? -1 : 1);
    return true;
  }
  if (view === 'salon') {
    if (['ArrowLeft', 'a', 'A', 'ArrowUp', 'w', 'W'].includes(k)) salMove(-1);
    else if (['ArrowRight', 'd', 'D', 'ArrowDown', 's', 'S'].includes(k)) salMove(1);
    else if (k === 'Enter' || k === ' ') {
      if (e.target.closest && e.target.closest('button')) return false;
      e.preventDefault();
      salAct();
    } else return false;
    HUD.keys = true;
    return true;
  }
  if ((k === 'i' || k === 'I') && !e.repeat) {
    showHow(view);
    return true;
  }
  if (k === 'e' || k === 'E') {
    const b = $('cEmp');
    if (b && !b.disabled) b.click();
    return true;
  }
  return false;
}
// Modo teclado: en un PC (o al jugar con el teclado), los botones enseñan su tecla, como enseñan su botón con el
// mando. Se sabe que es un PC si el puntero principal es un ratón: entonces sale desde el principio. Se quita al
// tocar la pantalla o usar el mando (las teclas que manda el mando no son «de verdad»: isTrusted), y vuelve con el
// teclado o el ratón: quien hace clic con un ratón sigue delante de un teclado.
if (matchMedia('(hover: hover) and (pointer: fine)').matches) document.body.classList.add('kbmode');
addEventListener('keydown', e => {
  if (e.isTrusted && !['Shift', 'Control', 'Alt', 'Meta'].includes(e.key))
    document.body.classList.add('kbmode');
});
addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' && e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
  // (el mando se da por dejado al usar el puntero: ver js/gamepad.js)
  document.body.classList.toggle('kbmode', e.pointerType === 'mouse');
  HUD.keys = false;
  if (!e.target.closest || !e.target.closest('#menu')) SAL.show = false;
});

// ================= avisos, objetivo, pantalla completa y ajustes =================
const BANK = {
  serpiente: () => [S.coins, tr('cur.serpiente')],
  bloques: () => [K.pts, tr('cur.bloques')],
  invasores: () => [I.pts, tr('cur.invasores')],
  come: () => [C.pts, tr('cur.come')],
  carretera: () => [RD.pts, tr('cur.carretera')],
  moto: () => [MO.pts, tr('cur.moto')],
};
const SHOPS = { premios: 'prizes', personal: 'staff', maquinas: 'machines' };
function hudUI() {
  const cine = !!(game && game.scene.isActive('Cine'));
  document.body.classList.toggle('cine', cine);
  if (cine) closeMenu();
  // ¿Hay algo que comprar en el salón? (premios, personal o máquinas)
  const salonHas = Object.keys(SHOPS).some(t =>
    $(SHOPS[t]).querySelector('.it:not([disabled]):not([hidden])'),
  );
  $('bSal').classList.toggle('has', salonHas);
  tabDots();
  if (view !== 'salon') {
    // Dentro de una máquina, el botón «Salón» brilla si en el salón hay algo que comprar.
    const bb = $('bBack');
    if (bb.classList.contains('has') !== salonHas) {
      bb.classList.toggle('has', salonHas);
      bb.title = tr(salonHas ? 'hud.backHas' : 'hud.backTitle');
    }
    $('bUp').classList.toggle('has', canUpgrade(view));
    // Flechas para pasar a la máquina anterior o a la siguiente (solo si tienes más de una).
    for (const [id, d] of [
      ['bPrev', -1],
      ['bNext', 1],
    ]) {
      const b = $(id),
        to = nextMachine(d),
        hide = !to || to === view;
      if (b.hidden !== hide) b.hidden = hide;
      const t = hide ? '' : tr(d < 0 ? 'hud.prevM' : 'hud.nextM', { n: MA.find(m => m.id === to).n });
      if (b.title !== t) b.title = b.ariaLabel = t;
    }
    const [v, n] = BANK[view]();
    $('hB').textContent = fmt(v);
    $('hBn').textContent = ' ' + n;
  }
  // Nombre del salón y por qué se llama así (en ajustes).
  const tn = A.own ? arcadeName() : sharedName || "Paco's Arcade";
  if ($('nameH').textContent !== tn) $('nameH').textContent = tn;
  const tt = A.own
    ? tr('name.ownInfo')
    : sharedName
      ? tr('name.sharedInfo', {
          ago: sharedSince > 0 ? tr('name.ago', { d: fmtDur(Date.now() - sharedSince).toLowerCase() }) : '',
        })
      : tr('name.pacoInfo');
  if ($('nameInfo').textContent !== tt) $('nameInfo').textContent = tt;
  $('ownBtns').hidden = !A.own;
}
$('goalBox').onclick = () => {
  const g = goal();
  if (!g || !g.tab) return;
  if (g.tab === 'oferta') showOffer();
  else if (g.tab === 'bloques') {
    location.hash = '#bloques';
    setTimeout(() => openMenu('mejoras'), 450);
  } else openMenu(g.tab);
};
$('bRename').onclick = () => {
  closeMenu();
  askName(() => {
    const s = salScene();
    if (s) s.scene.restart();
  });
};
$('bReplay').onclick = () => {
  closeMenu();
  const go = () => {
    const s = salScene();
    if (s) startCine(s, true);
  };
  if (view === 'salon') go();
  else {
    location.hash = '#salon';
    setTimeout(go, 700);
  }
};

// ================= bienvenida (cómo se juega) =================
// Sale la primera vez que alguien entra (o después de borrar la partida) y se puede volver a ver en Ajustes.
function showIntro() {
  if (document.querySelector('.namebox')) return;
  closeMenu(false);
  const box = document.createElement('div');
  box.className = 'namebox intro';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-labelledby', 'introT');
  box.innerHTML = `<form>
    <div class="ihead">${svgIco('paco', '#2a1219')}<div><h3 id="introT">${tr('intro.t')}</h3>
    <p>${tr('intro.p')}</p></div></div>
    <ol>${[1, 2, 3, 4].map(i => `<li>${tr('intro.' + i)}</li>`).join('')}</ol>
    <p class="tip2">${tr('intro.tip')}</p>
    <button class="btn gold"><i class="gp a">A</i><i class="kb">${tr('kb.enter')}</i>${tr('intro.go')}</button></form>`;
  document.body.appendChild(box);
  const btn = box.querySelector('button');
  const close = e => {
    if (e) e.preventDefault();
    box.remove();
    A.intro = 1;
    save();
  };
  box.querySelector('form').onsubmit = close;
  box.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      e.stopPropagation(); // que el mismo Esc no abra después los ajustes
      close(e);
    }
  });
  setTimeout(() => btn.focus(), 50);
}
$('bIntro').onclick = showIntro;

// ================= cómo se juega, la primera vez =================
// La primera vez que entras en una máquina sale su «Cómo se juega» (el mismo texto que en Mejoras → Cómo se juega).
// Quien ya había jugado en esa máquina antes de existir esto no lo ve.
const HOW_STATS = { serpiente: 'S', bloques: 'K', invasores: 'I', come: 'C', carretera: 'RD', moto: 'MO' };
function maybeHow(id) {
  if (!HOW_STATS[id] || (A.how && A.how[id])) return;
  A.how = A.how || {};
  const st = { S, K, I, C, RD, MO }[HOW_STATS[id]];
  if (st && st.total > 0) {
    A.how[id] = 1;
    return;
  }
  if (document.querySelector('.namebox') || view !== id) return;
  showHow(id);
}
// Teclas, botones del mando y gestos de cada máquina, para la ventana de «cómo se juega».
// Cada control: [texto, teclas, mando, táctil]. En el mando, 'dpad' es la cruceta; en táctil, 'swipe' es deslizar,
// 'drag' arrastrar y 'tap' tocar.
const HOW_V = {
  serpiente: {
    rules: [
      ['s1', 'hv.s.1'],
      ['s2', 'hv.s.2'],
      ['s3', 'hv.s.3'],
    ],
    ctl: [['hv.turn', ['↑', '↓', '←', '→'], ['dpad'], 'swipe']],
  },
  bloques: {
    rules: [
      ['k1', 'hv.k.1'],
      ['k2', 'hv.k.2'],
      ['k3', 'hv.k.3'],
    ],
    ctl: [
      ['hv.move', ['←', '→'], ['dpad'], 'swipe'],
      ['hv.rot', ['↑'], ['A'], 'tap'],
      ['hv.soft', ['↓'], ['↓'], 'swipe'],
      ['hv.drop', ['hv.space'], ['↑'], ''],
      ['hv.board', ['Q', 'R'], ['LB', 'RB'], 'tap'],
    ],
  },
  invasores: {
    rules: [
      ['shipS', 'hv.i.1'],
      ['al0a', 'hv.i.2'],
      ['ufoS', 'hv.i.3'],
    ],
    ctl: [['hv.move', ['←', '→'], ['dpad'], 'drag']],
  },
  come: {
    rules: [
      ['cocoA', 'hv.c.1'],
      ['botS', 'hv.c.2'],
      ['botA', 'hv.c.3'],
    ],
    ctl: [['hv.move', ['↑', '↓', '←', '→'], ['dpad'], 'swipe']],
  },
  carretera: {
    rules: [
      ['carP', 'hv.r.1'],
      ['canS', 'hv.r.2'],
      ['bagS', 'hv.r.3'],
    ],
    ctl: [
      ['hv.steer', ['←', '→'], ['dpad'], 'drag'],
      ['hv.brake', ['↓'], ['↓'], ''],
    ],
  },
  moto: {
    rules: [
      ['bikeS', 'hv.m.1'],
      ['bikeS/flip', 'hv.m.2'],
      ['bikeS/fall', 'hv.m.3'],
    ],
    ctl: [['hv.lean', ['←', '→'], ['dpad'], 'tap']],
  },
};
// Dibujos de las tarjetas: los mismos sprites que se ven jugando o, para Uróboros y Sagrada Familia (que se pintan
// sin sprites), una escena en pequeño pintada con las mismas funciones de la máquina (drawSnake, drawBoard) sobre
// un estado de mentira. Se pintan una vez y se guardan como textura.
const HOW_PICS = {
  s1: g =>
    howSnake(
      g,
      [
        [3, 3],
        [2, 3],
        [1, 3],
      ],
      [1, 0],
      [[5, 3]],
    ),
  s2: g =>
    howSnake(
      g,
      [
        [0, 3],
        [6, 3],
        [5, 3],
        [4, 3],
      ],
      [1, 0],
      [],
    ),
  s3: g =>
    howSnake(
      g,
      [
        [3, 2],
        [3, 3],
        [4, 3],
        [5, 3],
        [5, 2],
        [5, 1],
        [4, 1],
        [3, 1],
        [2, 1],
        [2, 2],
      ],
      [-1, 0],
      [],
    ),
  k1: g => howBoard(g, ['000000', '000000', '000000', '000000', '300045', '360457'], [0, 1, 2, 0]),
  k2: g => howBoard(g, ['000000', '000000', '123450', '234150', '341250', '412350'], [0, 1, 5, 0]),
  k3: g => {
    howBoard(g, ['000000', '000000', '000000', '000300', '020330', '122340'], null, 0, 26);
    howBoard(g, ['000000', '000000', '000000', '500000', '550060', '567760'], null, 30, 26);
  },
};
function howSnake(g, body, d, fruits) {
  const sG = G,
    sS = S;
  // Tablero de 7×7: N() mira el tamaño de las mejoras.
  G = {
    snake: body.map(([x, y]) => ({ x, y })),
    dir: { x: d[0], y: d[1] },
    fruits: fruits.map(([x, y]) => ({ x, y })),
    flash: 0,
  };
  S = { ...S, up: { ...S.up, size: -4 } };
  try {
    drawSnake(g, 0, 0, 56, 56, 0, false);
  } finally {
    G = sG;
    S = sS;
  }
}
// rows: filas de arriba abajo, cada cifra es el color de la pieza (0, vacío); cur: [tipo, giro, x, y]
function howBoard(g, rows, cur, x = 0, w = 56) {
  const b = { w: 6, h: 6, g: new Uint8Array(36), cur: null, flash: 0 };
  rows.forEach((r, y) => [...r].forEach((c, q) => (b.g[y * 6 + q] = +c)));
  if (cur) b.cur = { t: cur[0], m: ROTS[cur[0]][cur[1]], x: cur[2], y: cur[3] };
  drawBoard(g, b, x, 0, w, 56, false, false, 0);
}
function howPic(k) {
  const [key, pose] = k.split('/');
  if (HOW_PICS[key] && !game.textures.exists('how-' + key)) {
    const g = game.scene.getScenes(true)[0].make.graphics({}, false);
    HOW_PICS[key](g);
    g.generateTexture('how-' + key, 56, 56);
    g.destroy();
  }
  const tex = HOW_PICS[key] ? 'how-' + key : key;
  return `<img alt="" class="${pose || ''}" src="${game.textures.getBase64(tex)}">`;
}
// Iconos pequeños en píxeles: cruceta del mando y los gestos de la pantalla táctil.
const PXI = {
  dpad: ['..###..', '..#.#..', '###.###', '#.....#', '###.###', '..#.#..', '..###..'],
  // tocar: un dedo con ondas
  tap: [
    '.#.....#.',
    '..#.#.#..',
    '....#....',
    '....#....',
    '...###...',
    '..#####..',
    '..#####..',
    '..#####..',
    '...###...',
  ],
  // deslizar en cualquier dirección: cuatro flechas
  swipe: [
    '....#....',
    '...###...',
    '....#....',
    '.#.....#.',
    '###.#.###',
    '.#.....#.',
    '....#....',
    '...###...',
    '....#....',
  ],
  // arrastrar a los lados: un dedo entre dos flechas
  drag: [
    '....#....',
    '....#....',
    '....#....',
    '.#.###.#.',
    '##.###.##',
    '.#.###.#.',
    '...###...',
    '...###...',
    '.........',
  ],
};
const pxIco = k =>
  `<svg class="pxi" viewBox="0 0 ${PXI[k][0].length} ${PXI[k].length}" shape-rendering="crispEdges">${PXI[k]
    .map((r, y) =>
      [...r].map((c, x) => (c === '#' ? `<rect x="${x}" y="${y}" width="1" height="1"/>` : '')).join(''),
    )
    .join('')}</svg>`;
const kc = k => `<kbd class="kc">${k.startsWith('hv.') ? tr(k) : k}</kbd>`;
const padB = k =>
  k === 'dpad'
    ? pxIco('dpad')
    : k.length === 1 && 'AB'.includes(k)
      ? `<i class="gp ${k.toLowerCase()}">${k}</i>`
      : kc(k);
function showHow(id) {
  if (document.querySelector('.namebox')) return;
  closeMenu(false);
  pauseView(id);
  const V = HOW_V[id];
  const box = document.createElement('div');
  box.className = 'namebox intro howpop';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-labelledby', 'howT');
  let logo = '';
  try {
    logo = `<img alt="" src="${game.textures.getBase64('logo-' + id)}">`;
  } catch (e) {}
  // Controles propios de la máquina (meter ficha y pausa tienen sus botones abajo y no hace falta explicarlos).
  const rows = V.ctl;
  box.innerHTML = `<form>
    <div class="ihead">${logo}<div><h3 id="howT">${tr('m.' + id + '.n')}</h3><p>${tr('m.' + id + '.sub')}</p></div></div>
    <ul class="hrules">${V.rules.map(([ico, k]) => `<li>${howPic(ico)}<span>${tr(k)}</span></li>`).join('')}</ul>
    <table class="hctl"><thead><tr><th></th><th>${tr('hv.kb')}</th><th>${tr('hv.pad')}</th><th>${tr('hv.touch')}</th></tr></thead>
    <tbody>${rows
      .map(
        ([lb, keys, pad, touch]) =>
          `<tr><th>${tr(lb)}</th><td>${keys.map(kc).join('')}</td><td>${pad.map(padB).join('')}</td><td>${
            touch ? pxIco(touch) : '–'
          }</td></tr>`,
      )
      .join('')}</tbody></table>
    <p class="tip2">${tr('how.again', { i: '<b class="ii">i</b>' })}</p>
    <button class="btn gold"><i class="gp a">A</i><i class="kb">${tr('kb.enter')}</i>${tr('how.go')}</button></form>`;
  document.body.appendChild(box);
  const close = e => {
    if (e) e.preventDefault();
    box.remove();
    (A.how = A.how || {})[id] = 1;
    save();
  };
  box.querySelector('form').onsubmit = close;
  box.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close(e);
    }
  });
  setTimeout(() => box.querySelector('button').focus(), 50);
}
$('bInfo').onclick = () => view !== 'salon' && showHow(view);
// Idiomas: un botón por idioma; el actual va marcado. Cambiar recarga la página.
$('langBtns').innerHTML = LANG_LIST.map(
  l =>
    `<button class="tg" data-lang="${l}" lang="${l}"${l === LANG ? ' aria-pressed="true"' : ''}><span>${LANG_NAMES[l]}</span></button>`,
).join('');
for (const b of $('langBtns').querySelectorAll('button'))
  b.onclick = () => {
    if (b.dataset.lang !== LANG) setLang(b.dataset.lang);
  };

// ================= la oferta de Don Paco =================
// Cuando tienes el Peluche gigante, Don Paco te ofrece el salón (bocadillo sobre él en el salón).
// Se abre tocándole a él o al mostrador, o desde el objetivo.
const offerReady = () => !A.own && pl('gigante') > 0;
function showOffer() {
  if (!offerReady() || document.querySelector('.namebox')) return;
  closeMenu(false);
  const can = A.tiques >= BAL.final;
  const box = document.createElement('div');
  box.className = 'namebox intro offer';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-labelledby', 'offerT');
  box.innerHTML = `<form>
    <div class="ihead">${svgIco('paco', '#2a1219')}<div><h3 id="offerT">${tr('offer.t')}</h3>
    <p>${tr('offer.p')}</p></div></div>
    <p class="price">${tr('offer.price', { n: fmt(BAL.final) })}</p>
    <div class="row">
      <button class="btn gold" data-buy ${can ? '' : 'disabled'}><i class="gp a">A</i><i class="kb">${tr('kb.enter')}</i>${can ? tr('offer.buy') : tr('offer.short', { n: fmt(BAL.final - A.tiques) })}</button>
      <button class="btn" type="button" data-close><i class="gp b">B</i><i class="kb">Esc</i>${tr('offer.no')}</button>
    </div></form>`;
  document.body.appendChild(box);
  const ret = document.activeElement;
  const close = () => {
    box.remove();
    if (ret && ret.offsetParent && ret.focus) ret.focus({ preventScroll: true });
  };
  box.querySelector('form').onsubmit = e => {
    e.preventDefault();
    if (A.tiques < BAL.final) return play('deny');
    box.remove();
    buyArcade();
  };
  box.querySelector('[data-close]').onclick = close;
  box.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation(); // que el mismo Esc no abra después los ajustes
      close();
    }
  });
  play('talk');
  setTimeout(() => box.querySelector(can ? '[data-buy]' : '[data-close]').focus(), 50);
}
