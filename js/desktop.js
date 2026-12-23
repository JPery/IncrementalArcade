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
//
// Y al revés: si la versión de escritorio da otro nombre para el dueño del salón (desktop.owner()), se usa en
// lugar de Don Paco en todos los textos ({owner}).

const DESKTOP = (typeof window !== 'undefined' && window.desktop) || null;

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
