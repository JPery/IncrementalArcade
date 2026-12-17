// Guardado en localStorage y arranque de la partida (incluye lo ganado mientras no estabas).
// ================= guardado =================
const KEY = 'salon-recreativo-v2';
function save() {
  A.saved = Date.now();
  try {
    localStorage.setItem(KEY, JSON.stringify({ A, S, K, I, C, RD, MO }));
  } catch (e) {}
}
function start(data) {
  let d = data && data.A ? data : null;
  if (!d)
    try {
      d = JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch (e) {}
  A = Object.assign(aFresh(), (d && d.A) || {});
  S = Object.assign(sFresh(), (d && d.S) || {});
  K = Object.assign(kFresh(), (d && d.K) || {});
  I = Object.assign(iFresh(), (d && d.I) || {});
  I.up = Object.assign({}, I.up);
  C = Object.assign(cFresh(), (d && d.C) || {});
  C.up = Object.assign({}, C.up);
  RD = Object.assign(rFresh(), (d && d.RD) || {});
  RD.up = Object.assign({}, RD.up);
  MO = Object.assign(mFresh(), (d && d.MO) || {});
  MO.up = Object.assign({}, MO.up);
  {
    const mig = (up, a, b2, da, db) => {
      if (up.exp == null && (up[a] || up[b2]))
        up.exp = Math.min(5, Math.round((up[a] || 0) / da + (up[b2] || 0) / db));
    };
    mig(S.up, 'speed', 'train', 4, 2);
    mig(K.up, 'speed', 'brain', 4, 2);
    mig(I.up, 'espeed', 'etrain', 3, 2);
    if (S.up.goldx && !S.up.gold) S.up.gold = 1;
    for (const [up, defs] of [
      [S.up, UP],
      [K.up, KU],
      [I.up, IU],
      [C.up, CU],
      [RD.up, RU],
      [MO.up, MU],
      [A.prize, PR],
    ])
      for (const u of defs) if ((up[u.id] || 0) > u.max) up[u.id] = u.max;
  }
  newSnake();
  build();
  if (d) {
    const sec = Math.min(8 * 3600, (Date.now() - (A.saved || Date.now())) / 1000);
    if (sec > 30) {
      const nf = Math.floor((sec * 1000) / cajaMs()),
        nt = A.hired.serpiente || A.hired.bloques ? A.rateT * sec * 0.5 : 0;
      A.fichas += nf;
      A.tiques += nt;
      A.totalT += nt;
      if (nf || nt >= 1)
        setTimeout(
          () =>
            toast(
              `Mientras no estabas: +${fmt(nf)} fichas de la caja${nt >= 1 ? ` y +${fmt(nt)} tiques de tus empleados` : ''}`,
            ),
          1200,
        );
    }
  }
  initUI();
  route();
  loadSharedName();
  setInterval(() => ui(), 200);
  setInterval(save, 5000);
  addEventListener('visibilitychange', () => {
    if (document.hidden) save();
  });
  addEventListener('pagehide', save);
  window.claude?.hot?.snapshot?.(() => ({ A, S, K, I, C, RD, MO }));
  const boot = () => {
    if (!window.Phaser) {
      $('load').textContent = 'No se ha podido cargar el motor del juego. Recarga la página.';
      return;
    }
    game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game',
      width: 480,
      height: 270,
      pixelArt: true,
      backgroundColor: '#120809',
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: makeScenes(),
      banner: false,
    });
  };
  Promise.race([
    document.fonts ? document.fonts.load('16px Silkscreen') : Promise.resolve(),
    new Promise(r => setTimeout(r, 2500)),
  ])
    .catch(() => {})
    .then(() => {
      if (window.Phaser) boot();
      else {
        const t = setInterval(() => {
          if (window.Phaser) {
            clearInterval(t);
            boot();
          }
        }, 100);
        setTimeout(() => {
          clearInterval(t);
          if (!game) boot();
        }, 12000);
      }
    });
}
