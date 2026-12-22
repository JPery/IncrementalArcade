// Mando (Gamepad API, con la distribución estándar de Xbox / PlayStation / Steam Deck).
// En los menús y el salón mueve la selección; en las máquinas cada botón se traduce a la misma tecla
// que usarías con el teclado, así que todas se juegan igual con los dos.
//   A: entrar, meter ficha (y girar la pieza en Sagrada Familia)   B: volver o cerrar
//   X: empleado sí / no   Y: premios o mejoras   LB / RB: pestañas   Start: ajustes   Select: pausa
//   LT / RT: máquina anterior / siguiente
const GP = { prev: {}, held: {}, next: {} };
const gpKey = (type, key, repeat = false) =>
  dispatchEvent(new KeyboardEvent(type, { key, repeat, bubbles: true, cancelable: true }));
// Cada máquina: qué tecla manda cada dirección y si se mantiene pulsada (moverse) o es un toque (girar).
const GP_MAP = {
  serpiente: { tap: { l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown' } },
  come: { tap: { l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown' } },
  invasores: { hold: { l: 'ArrowLeft', r: 'ArrowRight' } },
  moto: { hold: { l: 'ArrowLeft', r: 'ArrowRight' } },
  carretera: { hold: { l: 'ArrowLeft', r: 'ArrowRight', d: 'ArrowDown' } },
  // En Sagrada Familia los lados y abajo se repiten al mantenerlos, como en el teclado; arriba suelta la pieza.
  bloques: { rep: { l: 'ArrowLeft', r: 'ArrowRight', d: 'ArrowDown' }, tap: { u: ' ' } },
};
function gpRead() {
  const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(p => p && p.connected) : [];
  if (!pads.length) return null;
  const c = {};
  // Se juntan todos los mandos conectados: vale cualquiera.
  for (const p of pads) {
    const b = i => !!(p.buttons[i] && p.buttons[i].pressed);
    const ax = p.axes[0] || 0,
      ay = p.axes[1] || 0;
    const add = (k, v) => (c[k] = c[k] || v);
    add('A', b(0));
    add('B', b(1));
    add('X', b(2));
    add('Y', b(3));
    add('LB', b(4));
    add('RB', b(5));
    add('LT', b(6));
    add('RT', b(7));
    add('SEL', b(8));
    add('ST', b(9));
    add('l', b(14) || ax < -0.5);
    add('r', b(15) || ax > 0.5);
    add('u', b(12) || ay < -0.5);
    add('d', b(13) || ay > 0.5);
  }
  return c;
}
function gpLoop(now) {
  requestAnimationFrame(gpLoop);
  const c = gpRead();
  if (!c) return;
  const p = GP.prev;
  GP.prev = c;
  const down = k => c[k] && !p[k],
    up = k => !c[k] && p[k];
  // Repetición al mantener: el primer toque y luego cada poco, como una tecla.
  const rep = (k, first = 260, every = 80) => {
    if (!c[k]) return false;
    if (!p[k]) {
      GP.next[k] = now + first;
      return 'first';
    }
    if (now >= GP.next[k]) {
      GP.next[k] = now + every;
      return 'again';
    }
    return false;
  };
  if (Object.values(c).some(Boolean) && !document.body.classList.contains('padmode')) {
    document.body.classList.add('padmode');
    document.body.classList.remove('kbmode');
    if (MENU.open) menuFocus(0, true);
  }
  // Diálogo del nombre o cinemática: A acepta.
  const nb = document.querySelector('.namebox button');
  if (nb) {
    // A pulsa el botón principal; B cierra si el cartel tiene «Ahora no».
    if (down('A')) nb.click();
    else if (down('B')) document.querySelector('.namebox [data-close]')?.click();
    return;
  }
  if (document.body.classList.contains('cine')) return;

  if (MENU.open) {
    if (down('B') || down('Y')) closeMenu();
    else if (down('ST')) MENU.kind === 'ajustes' ? closeMenu() : openMenu('ajustes');
    else if (down('LB')) switchTab(-1);
    else if (down('RB')) switchTab(1);
    else if (down('A')) menuPress();
    for (const [k, d] of [
      ['u', -1],
      ['d', 1],
    ])
      if (rep(k)) menuFocus(d);
    for (const [k, d] of [
      ['l', -1],
      ['r', 1],
    ])
      // ← → cambian de pestaña; sobre un control de volumen, lo mueven.
      if (MENU.foc && MENU.foc.type === 'range') {
        if (rep(k, 200, 60)) menuSlide(d);
      } else if (down(k)) switchTab(d);
    return;
  }
  if (down('ST')) return openMenu('ajustes');
  if (down('LT') || down('RT')) {
    gpRelease();
    return cycleMachine(down('LT') ? -1 : 1);
  }

  if (view === 'salon') {
    if (rep('l') || rep('u')) salMove(-1);
    if (rep('r') || rep('d')) salMove(1);
    if (down('A')) salAct();
    if (down('Y')) openMenu(MENU.tab.salon || 'premios');
    if (down('X') && giftReady()) claimGift();
    return;
  }

  // En una máquina.
  if (down('B')) {
    gpRelease();
    SAL.show = true;
    location.hash = '#salon';
    return;
  }
  if (down('Y')) {
    gpRelease();
    return openMenu('mejoras');
  }
  if (down('X')) $('cEmp') && !$('cEmp').disabled && $('cEmp').click();
  if (down('SEL')) $('cPau') && !$('cPau').disabled && $('cPau').click();
  if (view === 'bloques' && (down('LB') || down('RB'))) kSwitch(down('LB') ? -1 : 1);
  if (down('A')) gpKey('keydown', view === 'bloques' && kMain() && kMain().playing ? 'ArrowUp' : 'Enter');
  const m = GP_MAP[view];
  if (!m) return;
  for (const [k, key] of Object.entries(m.tap || {})) if (down(k)) gpKey('keydown', key);
  for (const [k, key] of Object.entries(m.hold || {})) {
    if (down(k)) {
      gpKey('keydown', key);
      GP.held[k] = key;
    } else if (up(k)) {
      gpKey('keyup', key);
      delete GP.held[k];
    }
  }
  for (const [k, key] of Object.entries(m.rep || {})) {
    const r = rep(k, 170, 55);
    if (r) gpKey('keydown', key, r === 'again');
    else if (up(k)) gpKey('keyup', key);
  }
}
// Suelta lo que estuviera apretado (al salir de la máquina o abrir un menú).
function gpRelease() {
  for (const key of Object.values(GP.held)) gpKey('keyup', key);
  GP.held = {};
}
addEventListener('gamepadconnected', () => {
  document.body.classList.add('padmode');
  document.body.classList.remove('kbmode');
  toast(tr('pad.connected'));
});
addEventListener('keydown', e => {
  if (e.isTrusted) document.body.classList.remove('padmode');
});
addEventListener('pointerdown', () => document.body.classList.remove('padmode'));
requestAnimationFrame(gpLoop);
