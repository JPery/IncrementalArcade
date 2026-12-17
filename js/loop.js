// Bucle de juego: avanza todas las máquinas abiertas, las mires o no.
// ================= bucle de juego (independiente de la vista) =================
function tickAll(dt) {
  dt = Math.min(dt, 1000);
  A.play = (A.play || 0) + dt;
  A.caja += dt;
  const cm = cajaMs();
  while (A.caja >= cm) {
    A.caja -= cm;
    A.fichas++;
    bus.emit('caja');
  }
  sUpd(dt);
  if (A.owned.bloques) for (const b of boards) kUpd(b, dt);
  if (A.owned.invasores) iUpd(dt);
  if (A.owned.come) cUpd(dt);
  if (A.owned.carretera) rUpd(dt);
  if (A.owned.moto) moUpd(dt);
}
