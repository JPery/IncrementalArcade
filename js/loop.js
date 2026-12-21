// Bucle de juego: avanza todas las máquinas abiertas, las mires o no.
// ================= bucle de juego (independiente de la vista) =================
function tickAll(dt) {
  dt = Math.min(dt, 1000);
  A.play = (A.play || 0) + dt;
  A.caja += dt;
  // Las fichas tienen un tope (fichaCap) que crece con las máquinas abiertas: con el monedero lleno,
  // la caja espera y lo que ganes de más se pierde.
  const cm = cajaMs(),
    cap = fichaCap();
  while (A.caja >= cm && A.fichas < cap) {
    A.caja -= cm;
    A.fichas++;
    bus.emit('caja');
  }
  if (A.fichas >= cap) A.caja = Math.min(A.caja, cm);
  sUpd(dt);
  if (A.owned.bloques) for (const b of boards) kUpd(b, dt);
  if (A.owned.invasores) iUpd(dt);
  if (A.owned.come) cUpd(dt);
  if (A.owned.carretera) rUpd(dt);
  if (A.owned.moto) moUpd(dt);
  if (A.fichas > cap) A.fichas = cap;
}

// ¿Tiene el jugador dinero de esta máquina para alguna mejora que ya pueda comprar?
// Para cada máquina: lista de mejoras, nivel actual, dinero disponible y qué mejoras están bloqueadas.
const UPGRADES = {
  serpiente: () => [UP, sl, S.coins, u => (u.need && !A.hired.serpiente) || (u.after && !sl(u.after))],
  bloques: () => [KU, kl, K.pts, u => u.need && !kHired()],
  invasores: () => [IU, il, I.pts, u => u.need && !A.hired.invasores],
  come: () => [CU, cl_, C.pts, u => u.need && !A.hired.come],
  carretera: () => [RU, rl_, RD.pts, u => u.need && !A.hired.carretera],
  moto: () => [MU, ml_, MO.pts, u => u.need && !A.hired.moto],
};
function canUpgrade(id) {
  if (!A.owned[id] || !UPGRADES[id]) return false;
  const [defs, lv, money, blocked] = UPGRADES[id]();
  return defs.some(u => {
    const l = lv(u.id);
    return l < u.max && !blocked(u) && ucost(u, l) <= money;
  });
}
