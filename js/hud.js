// HUD y menús: el panel lateral con pestañas (premios, mejoras, ajustes…), la selección de máquinas
// con teclado o mando en el salón, los avisos de «hay algo que comprar» y la pantalla completa.
// ================= panel lateral =================
const MENU = { open: false, kind: null, tab: {}, foc: null, ret: null };
// En el salón: premios, personal y máquinas. En una máquina: mejoras, progreso y cómo se juega. Y los ajustes.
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
            ? document.querySelector(`.salon-only [data-open="${tab || 'premios'}"]`)
            : $('bUp');
  }
  MENU.open = true;
  MENU.kind = kind;
  if (kind === 'view' && tab) MENU.tab[view] = tab;
  for (const s of document.querySelectorAll('.msec')) s.hidden = s !== menuSec();
  $('menu').hidden = $('scrim').hidden = false;
  $('menuT').textContent =
    kind === 'ajustes' ? 'Ajustes' : view === 'salon' ? 'Salón' : MA.find(m => m.id === view).n;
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
      ? '<i class="gp">LB</i>' +
        tabs
          .map(
            t =>
              `<button role="tab" data-t="${t.dataset.tab}" aria-selected="${t.dataset.tab === cur}">${t.dataset.label}</button>`,
          )
          .join('') +
        '<i class="gp">RB</i>'
      : '';
  for (const t of tabs) t.hidden = t.dataset.tab !== cur;
  $('mbody').scrollTop = 0;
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
    if (k === 'Tab') {
      // El foco da la vuelta dentro del panel en lugar de irse al juego que hay detrás.
      const f = [...$('menu').querySelectorAll('button:not([disabled]), input')].filter(
        el => el.offsetParent,
      );
      const i = f.indexOf(document.activeElement);
      if (f.length && (i < 0 || (e.shiftKey ? i === 0 : i === f.length - 1))) {
        e.preventDefault();
        f[e.shiftKey ? f.length - 1 : 0].focus();
      }
      return true;
    }
    HUD.keys = true;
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
    openMenu(view === 'salon' ? MENU.tab.salon || 'premios' : 'mejoras');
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
  if (k === 'e' || k === 'E') {
    const b = $('cEmp');
    if (b && !b.disabled) b.click();
    return true;
  }
  return false;
}
addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' && e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
  HUD.keys = false;
  if (!e.target.closest || !e.target.closest('#menu')) SAL.show = false;
});

// ================= avisos, objetivo, pantalla completa y ajustes =================
const BANK = {
  serpiente: () => [S.coins, 'monedas'],
  bloques: () => [K.pts, 'puntos'],
  invasores: () => [I.pts, 'estrellas'],
  come: () => [C.pts, 'cocos'],
  carretera: () => [RD.pts, 'pesetas'],
  moto: () => [MO.pts, 'puntos'],
};
const SHOPS = { premios: 'prizes', personal: 'staff', maquinas: 'machines' };
function hudUI() {
  const cine = !!(game && game.scene.isActive('Cine'));
  document.body.classList.toggle('cine', cine);
  if (cine) closeMenu();
  if (view === 'salon') {
    for (const b of document.querySelectorAll('.salon-only [data-open]')) {
      const t = b.dataset.open;
      const has = !!$(SHOPS[t]).querySelector('.it:not([disabled]):not([hidden])');
      b.classList.toggle('has', has);
    }
  } else {
    $('bUp').classList.toggle('has', canUpgrade(view));
    const [v, n] = BANK[view]();
    $('hB').textContent = fmt(v);
    $('hBn').textContent = ' ' + n;
  }
  // Nombre del salón y por qué se llama así (en ajustes).
  const tn = A.own ? arcadeName() : sharedName || "Paco's Arcade";
  if ($('nameH').textContent !== tn) $('nameH').textContent = tn;
  const tt = A.own
    ? 'Este salón es tuyo y lleva el nombre que le pusiste.'
    : sharedName
      ? `Así lo bautizó el último jugador que llegó al final del juego${sharedSince > 0 ? `, hace ${fmtDur(Date.now() - sharedSince).toLowerCase()}` : ''}. ¿Serás tú el próximo?`
      : 'Don Paco lleva cuarenta años al frente de este salón.';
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
    <div class="ihead">${svgIco('paco', '#2a1219')}<div><h3 id="introT">¡Pasa, pasa!</h3>
    <p>Soy Don Paco y este es mi salón. Te cuento cómo va esto:</p></div></div>
    <ol>
      <li><b>Juega en las máquinas.</b> Cada partida cuesta fichas y, según lo bien que lo hagas, la máquina suelta <b>tiques</b>.</li>
      <li><b>Cuida tus fichas.</b> La caja suelta alguna de vez en cuando, pero no las malgastes.</li>
      <li><b>Mejora cada máquina</b> con lo que ganas en ella: monedas, puntos, estrellas… Busca el botón <i>Mejoras</i>.</li>
      <li><b>Gasta los tiques en el salón:</b> premios de mi mostrador que lo mejoran todo (<i>Premios</i>), empleados que juegan por ti aunque estés en otra máquina (<i>Personal</i>) y máquinas nuevas que dan muchos más tiques (<i>Máquinas</i>).</li>
    </ol>
    <p class="tip2">Si no sabes qué hacer, mira el <b>objetivo</b> de arriba.</p>
    <button class="btn gold"><i class="gp a">A</i>¡A jugar!</button></form>`;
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
    <div class="ihead">${svgIco('paco', '#2a1219')}<div><h3 id="offerT">Oye, chaval…</h3>
    <p>«Llevo cuarenta años detrás de este mostrador y ya me toca descansar. Me quiero jubilar. ¿Me compras el salón?»</p></div></div>
    <p class="price">${fmt(BAL.final)} tiques</p>
    <div class="row">
      <button class="btn gold" data-buy ${can ? '' : 'disabled'}><i class="gp a">A</i>${can ? 'Comprar el salón' : `Te faltan ${fmt(BAL.final - A.tiques)} tiques`}</button>
      <button class="btn" type="button" data-close><i class="gp b">B</i>Ahora no</button>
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
