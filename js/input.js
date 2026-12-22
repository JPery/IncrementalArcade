// Navegación entre vistas (#salon, #serpiente, …) y controles de teclado.
// ================= navegación =================
// La máquina a la que se pasa (d = 1 la siguiente, -1 la anterior) de las que tienes, en el orden del salón y dando
// la vuelta. Desde el salón, la siguiente es la primera y la anterior, la última.
function nextMachine(d) {
  const list = MA.filter(m => !m.soon && A.owned[m.id]).map(m => m.id),
    n = list.length;
  if (!n) return null;
  const i = list.indexOf(view);
  return i < 0 ? list[d > 0 ? 0 : n - 1] : list[(i + d + n) % n];
}
// Pasa a la máquina anterior (d = -1) o a la siguiente (d = 1): LT / RT en el mando, Z / X en el teclado y las
// flechas de la pantalla.
function cycleMachine(d) {
  const to = nextMachine(d);
  if (!to || to === view) return;
  PAN.dir = d;
  location.hash = '#' + to;
}
// De una máquina a otra, la cámara se desliza por la fila de máquinas (un barrido) en vez de fundir a negro: se
// guarda una foto del último fotograma de la máquina que dejas, y la foto sale por un lado mientras la máquina
// nueva entra por el otro.
const PAN = { dir: 0, wait: false, shot: false };
function panShot() {
  const c = game.canvas,
    sh = $('panShot'),
    r = c.getBoundingClientRect(),
    p = $('screen').getBoundingClientRect();
  sh.width = c.width;
  sh.height = c.height;
  sh.getContext('2d').drawImage(c, 0, 0);
  Object.assign(sh.style, {
    left: r.left - p.left + 'px',
    top: r.top - p.top + 'px',
    width: r.width + 'px',
    height: r.height + 'px',
  });
}
function panRun(d) {
  const sh = $('panShot'),
    c = game.canvas,
    o = { duration: 420, easing: 'cubic-bezier(.65,0,.35,1)' };
  // Si ya había un barrido a medias, se corta y empieza el nuevo.
  for (const a of [...sh.getAnimations(), ...c.getAnimations()]) a.cancel();
  sh.hidden = false;
  sh.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-d * 100}%)` }], o).onfinish = () =>
    (sh.hidden = true);
  c.animate([{ transform: `translateX(${d * 100}%)` }, { transform: 'translateX(0)' }], o);
}
// Pausa la partida de una máquina si la estás jugando tú (al salir de ella o al abrir su «cómo se juega»).
function pauseView(v) {
  if (v === 'serpiente' && G.playing && !sAuto()) G.paused = true;
  if (v === 'bloques' && kMain() && !isAI(kMain())) kpaused = true;
  if (v === 'invasores' && V.playing && !iAuto()) V.paused = true;
  if (v === 'come' && Z.playing && !cAuto()) Z.paused = true;
  if (v === 'carretera' && WG.playing && !rAuto()) WG.paused = true;
  if (v === 'moto' && MX.playing && !mAuto()) MX.paused = true;
}
function route() {
  const h = location.hash.slice(1);
  let v =
    ['serpiente', 'bloques', 'invasores', 'come', 'carretera', 'moto'].includes(h) && A.owned[h]
      ? h
      : 'salon';
  // De una máquina a otra (con barrido): primero se guarda la foto de la que dejas, justo al acabar de pintarse
  // su fotograma, y luego se sigue (si el juego no pinta, a los 120 ms).
  if (PAN.wait) return;
  if (
    !PAN.shot &&
    view !== v &&
    view !== 'salon' &&
    v !== 'salon' &&
    game &&
    game.scene.isActive('M') &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    PAN.wait = true;
    const go = () => {
      if (!PAN.wait) return;
      PAN.wait = false;
      game.events.off('postrender', go);
      panShot();
      PAN.shot = true;
      route();
    };
    game.events.once('postrender', go);
    setTimeout(go, 120);
    return;
  }
  if (view !== v) pauseView(view);
  rKeys.l = rKeys.r = rKeys.b = 0;
  iKeys.l = iKeys.r = 0;
  mKeys.l = mKeys.r = mKeys.g = 0;
  // Al volver al salón, la selección (teclado o mando) se queda en la máquina de la que vienes.
  if (v === 'salon' && view !== 'salon') SAL.sel = MA.findIndex(m => m.id === view);
  // Sentido del barrido: el de la flecha que se pulsó o, si no, el del orden del salón.
  const dir = PAN.dir || (MA.findIndex(m => m.id === v) > MA.findIndex(m => m.id === view) ? 1 : -1);
  PAN.dir = 0;
  view = v;
  closeMenu(false);
  if (typeof gpRelease === 'function') gpRelease();
  document.body.dataset.view = v;
  setTrack(v);
  ctlFor(v);
  ui(true);
  // Los botones de la vista nueva ya están puestos: el lienzo toma su tamaño final antes del primer fotograma.
  fitCanvas();
  if (game && game.scene.getScene('Salon')) {
    const cur = game.scene.isActive('Salon')
      ? 'salon'
      : game.scene.isActive('M')
        ? game.scene.getScene('M').id
        : null;
    if (cur !== v) {
      if (cur === 'salon') game.scene.stop('Salon');
      if (cur && cur !== 'salon') game.scene.stop('M');
      v === 'salon' ? game.scene.start('Salon') : game.scene.start('M', { id: v, pan: PAN.shot });
    }
    if (PAN.shot) panRun(dir);
    // La primera vez en una máquina, cómo se juega (tras la entrada de la escena).
    if (v !== 'salon') setTimeout(() => maybeHow(v), 450);
  }
  PAN.shot = false;
}
addEventListener('hashchange', route);
// Atajo para ver el final sin tocar la partida: escribir «paco» en el salón.
let typed = '';
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('textarea,input:not([type=range])')) return;
  if (view === 'salon' && e.key.length === 1) {
    typed = (typed + e.key.toLowerCase()).slice(-4);
    if (typed === 'paco' && !MENU.open) {
      typed = '';
      bus.emit('retire', true);
    }
  }
  // Primero los menús y el salón (js/hud.js); si la tecla era para ellos, la máquina no la recibe.
  if (hudKey(e)) return;
  if (view === 'serpiente') {
    const k = {
      ArrowUp: [0, -1],
      w: [0, -1],
      W: [0, -1],
      ArrowDown: [0, 1],
      s: [0, 1],
      S: [0, 1],
      ArrowLeft: [-1, 0],
      a: [-1, 0],
      A: [-1, 0],
      ArrowRight: [1, 0],
      d: [1, 0],
      D: [1, 0],
    }[e.key];
    if (k) {
      e.preventDefault();
      sTurn(...k);
    } else if (e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      if (!sAuto() && G.playing) G.paused = !G.paused;
    } else if (e.key === 'Enter') {
      sInsert();
    } else return;
    ui();
  } else if (view === 'moto') {
    const k = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r' }[e.key];
    if (k) {
      e.preventDefault();
      if (!MX.playing && !e.repeat) mInsert();
      if (mAuto()) MO.autoOn = false;
      MX.paused = false;
      mKeys[k] = 1;
    } else if (e.key === 'Enter') {
      mInsert();
    } else if (e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      if (!mAuto() && MX.playing) MX.paused = !MX.paused;
    } else return;
    ui();
  } else if (view === 'carretera') {
    const k = {
      ArrowLeft: 'l',
      a: 'l',
      A: 'l',
      ArrowRight: 'r',
      d: 'r',
      D: 'r',
      ArrowDown: 'b',
      s: 'b',
      S: 'b',
    }[e.key];
    if (k) {
      e.preventDefault();
      if (!WG.playing && !e.repeat) rInsert();
      if (rAuto()) RD.autoOn = false;
      WG.paused = false;
      rKeys[k] = 1;
    } else if (e.key === 'Enter') {
      rInsert();
    } else if (e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      if (!rAuto() && WG.playing) WG.paused = !WG.paused;
    } else return;
    ui();
  } else if (view === 'come') {
    const d = {
      ArrowRight: 0,
      d: 0,
      D: 0,
      ArrowDown: 1,
      s: 1,
      S: 1,
      ArrowLeft: 2,
      a: 2,
      A: 2,
      ArrowUp: 3,
      w: 3,
      W: 3,
    }[e.key];
    if (d != null) {
      e.preventDefault();
      cTurn(d);
    } else if (e.key === 'Enter') {
      cInsert();
    } else if (e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      if (!cAuto() && Z.playing) Z.paused = !Z.paused;
    } else return;
    ui();
  } else if (view === 'invasores') {
    const k = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r' }[e.key];
    if (k) {
      e.preventDefault();
      if (!V.playing && !e.repeat) iInsert();
      if (iAuto()) I.autoOn = false;
      V.paused = false;
      iKeys[k] = 1;
    } else if (e.key === 'Enter') {
      iInsert();
    } else if (e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      if (!iAuto() && V.playing) V.paused = !V.paused;
    } else return;
    ui();
  } else if (view === 'bloques') {
    const a = {
      ArrowLeft: 'l',
      a: 'l',
      A: 'l',
      ArrowRight: 'r',
      d: 'r',
      D: 'r',
      ArrowUp: 'rot',
      w: 'rot',
      W: 'rot',
      ArrowDown: 'down',
      s: 'down',
      S: 'down',
      ' ': 'drop',
      Enter: 'start',
    }[e.key];
    if (a) {
      e.preventDefault();
      const cu = kMain() && kMain().cur;
      if (!e.repeat) kHold = cu;
      else if (a !== 'l' && a !== 'r' && (a !== 'down' || cu !== kHold)) return;
      kAct(a);
    } else if (e.key === 'p' || e.key === 'P') {
      if (!isAI(kMain())) kpaused = !kpaused;
    } else if (e.key === 'q' || e.key === 'Q' || e.key === 'r' || e.key === 'R') {
      kSwitch(e.key === 'q' || e.key === 'Q' ? -1 : 1);
    } else return;
    ui();
  }
});

addEventListener('keyup', e => {
  const k = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r' }[e.key];
  if (k) {
    iKeys[k] = 0;
    rKeys[k] = 0;
    mKeys[k] = 0;
  }
  if (['ArrowUp', 'w', 'W', ' '].includes(e.key)) mKeys.g = 0;
  if (['ArrowDown', 's', 'S'].includes(e.key)) rKeys.b = 0;
});
addEventListener('blur', () => {
  iKeys.l = iKeys.r = 0;
  mKeys.l = mKeys.r = mKeys.g = 0;
  rKeys.l = rKeys.r = rKeys.b = 0;
});
