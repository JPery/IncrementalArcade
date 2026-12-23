// Puente con la versión de escritorio (Steam). La versión de escritorio abre este mismo juego y le añade
// window.desktop; en la web no existe y aquí no se hace nada.
//
// Avisos que se le pasan (nombre y datos):
//   over    [máquina]            partida terminada
//   badge   [máquina]            insignia ganada en una máquina
//   buy     [tipo, id]           compra: tipo 'machine' (máquina), 'staff' (empleado) o 'prize' (premio)
//   record  [máquina, valor]     récord nuevo de una máquina (el que guarda cada una: S.best, K.best…)
//   salon   [ms]                 salón comprado (de verdad, no con el atajo «paco»), con el tiempo jugado en ms
//   named   [nombre]             nombre que el jugador le pone al salón
//   state   [resumen]            cómo va la partida (ver progress()): al empezar y cada vez que cambia
//   feat    [hazaña]             algo hecho jugando tú, no un empleado: 'firstGame' (partida terminada),
//                                'long' (50 de longitud en Uróboros), 'jackpot' (tablero lleno en Uróboros), 'ufo' (ovni derribado en Invaders),
//                                'perfect' (nivel perfecto en Comecocos), 'triple' (triple mortal en 199 Freestyle),
//                                'cleanBoard' (tablero vacío en Sagrada Familia), 'cleanStretch' (tramo sin chocar
//                                en 33 Racing)
//
// Y al revés: si la versión de escritorio da otro nombre para el dueño del salón (desktop.owner()), se usa en
// lugar de Don Paco en todos los textos ({owner}).

const DESKTOP = (typeof window !== 'undefined' && window.desktop) || null;

// Resumen de la partida: máquinas abiertas, empleados, nivel de cada premio (y su máximo), insignias de cada
// máquina (y su máximo), si el salón es tuyo y tiene nombre, y el tiempo jugado (ms).
function progress() {
  const ids = MA.filter(m => !m.soon).map(m => m.id);
  return {
    machines: ids.filter(id => A.owned[id]),
    staff: ids.filter(id => A.hired[id]),
    prizes: Object.fromEntries(PR.map(u => [u.id, A.prize[u.id] || 0])),
    prizeMax: Object.fromEntries(PR.map(u => [u.id, u.max])),
    badges: {
      serpiente: S.scales,
      bloques: K.gems,
      invasores: I.medals,
      come: C.crowns,
      carretera: RD.cups,
      moto: MO.tro,
    },
    badgeMax: BAL.presCap,
    own: !!A.own,
    named: !!(A.own && A.name),
    play: Math.round(A.play || 0),
  };
}

function desktopInit() {
  if (!DESKTOP || !DESKTOP.emit) return;
  const send = (name, data) => {
    try {
      DESKTOP.emit(name, data);
    } catch (e) {}
  };
  bus.on('over', id => send('over', [id]));
  bus.on('badge', id => send('badge', [id]));
  bus.on('buy', (kind, id) => send('buy', [kind, id]));
  bus.on('salon', ms => send('salon', [ms]));
  bus.on('named', name => send('named', [name]));

  // Hazañas: solo cuentan si las haces tú, no un empleado.
  const AUTO = {
    serpiente: () => sAuto(),
    bloques: () => isAI(kMain()),
    invasores: () => iAuto(),
    come: () => cAuto(),
    carretera: () => rAuto(),
    moto: () => mAuto(),
  };
  const you = id => !(AUTO[id] && AUTO[id]());
  const board = i => boards.find(b => b.i === i);
  const feat = name => send('feat', [name]);
  bus.on('over', (id, i) => {
    if (id === 'bloques' ? board(i) && !isAI(board(i)) : you(id)) feat('firstGame');
  });
  let long = false;
  bus.on('eat', () => {
    if (!long && G.snake.length >= 50 && you('serpiente')) {
      long = true;
      feat('long');
    }
  });
  bus.on('jackpot', () => you('serpiente') && feat('jackpot'));
  bus.on('iufo', () => you('invasores') && feat('ufo'));
  bus.on('cperfect', () => you('come') && feat('perfect'));
  bus.on('mland', (v, flips) => flips >= 3 && you('moto') && feat('triple'));
  bus.on('kjack', (i, kind) => kind === 'clean' && board(i) && !isAI(board(i)) && feat('cleanBoard'));
  bus.on('rclean', () => you('carretera') && feat('cleanStretch'));

  // Resumen de la partida, para lo que depende de cómo vas (máquinas, empleados, premios, insignias…): así una
  // partida que ya venía avanzada también cuenta. Se manda al empezar y cuando cambia (se mira cada 2 s).
  let lastState = '';
  const sendState = () => {
    const p = progress(),
      j = JSON.stringify(p);
    if (j !== lastState) send('state', [p]);
    lastState = j;
  };
  sendState();
  setInterval(sendState, 2000);

  // Récords: cada segundo se comparan con los de la vez anterior (así no hay que tocar cada máquina).
  const bests = () => ({
    serpiente: S.best,
    bloques: K.best,
    invasores: I.best,
    come: C.best,
    carretera: RD.best,
    moto: MO.best || 0,
  });
  let last = bests();
  setInterval(() => {
    const now = bests();
    for (const id in now) if (now[id] > (last[id] || 0)) send('record', [id, now[id]]);
    last = now;
  }, 1000);

  if (DESKTOP.owner)
    Promise.resolve(DESKTOP.owner())
      .then(name => {
        if (!name) return;
        OWNER.name = String(name).slice(0, 24);
        applyI18n(document);
      })
      .catch(() => {});
}
