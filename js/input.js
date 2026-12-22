// Navegación entre vistas (#salon, #serpiente, …) y controles de teclado.
// ================= navegación =================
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
  if (view !== v) pauseView(view);
  rKeys.l = rKeys.r = rKeys.b = 0;
  iKeys.l = iKeys.r = 0;
  mKeys.l = mKeys.r = mKeys.g = 0;
  view = v;
  // Al volver al salón, la selección (teclado o mando) se queda en la máquina de la que vienes.
  if (v === 'salon' && view !== 'salon') SAL.sel = MA.findIndex(m => m.id === view);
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
      v === 'salon' ? game.scene.start('Salon') : game.scene.start('M', { id: v });
    }
    // La primera vez en una máquina, cómo se juega (tras la entrada de la escena).
    if (v !== 'salon') setTimeout(() => maybeHow(v), 450);
  }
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
