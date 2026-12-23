// Guardado en localStorage y arranque de la partida. Con la web cerrada no se gana nada.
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
  // Con la web cerrada no se gana nada: ni tiques ni fichas. El salón solo funciona mientras juegas.
  initUI();
  route();
  // A quien entra por primera vez, Don Paco le explica cómo se juega (quien ya tenía partida no lo ve).
  if (d && d.A && A.intro == null) A.intro = 1;
  if (!A.intro) setTimeout(showIntro, 700);
  loadSharedName();
  desktopInit();
  setInterval(() => ui(), 200);
  setInterval(save, 5000);
  addEventListener('visibilitychange', () => {
    if (document.hidden) save();
  });
  addEventListener('pagehide', save);
  window.claude?.hot?.snapshot?.(() => ({ A, S, K, I, C, RD, MO }));
  const boot = () => {
    if (!window.Phaser) {
      $('load').textContent = tr('load.fail');
      return;
    }
    game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game',
      width: 480,
      height: 270,
      pixelArt: true,
      backgroundColor: '#120809',
      // EXPAND: la zona de 480×270 siempre cabe entera y, si la pantalla es más ancha o más alta, la vista crece.
      scale: { mode: Phaser.Scale.EXPAND, autoCenter: Phaser.Scale.CENTER_BOTH, autoRound: true },
      // Solo cuenta lo que se toca en el propio juego: el HUD y los menús van encima del lienzo.
      input: { windowEvents: false },
      scene: makeScenes(),
      banner: false,
    });
    // Phaser solo vuelve a medir el hueco del lienzo cuando cambia la ventana o cada medio segundo. Si el hueco cambia
    // por otra cosa (en vertical, al entrar en una máquina aparecen la cruceta y los botones de abajo), se mide en el
    // acto para que no haya fotogramas con el tamaño viejo.
    if (window.ResizeObserver) new ResizeObserver(fitCanvas).observe($('game'));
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
