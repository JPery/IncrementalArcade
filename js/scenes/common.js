// Fuentes, estado de la vista y registro de escenas de Phaser. Cada escena se crea cuando Phaser ya está cargado.
// ================= Phaser: escenas =================
const FONT = { fontFamily: 'Silkscreen, monospace', fontSize: '8px', color: '#f6ead8' };
const F16 = { ...FONT, fontSize: '16px' };
let game = null,
  view = 'salon';

// Pantallas que no son 16:9: el juego se diseña en 480×270 y esa zona se ve siempre entera. Si sobra sitio, Phaser
// agranda la vista (modo EXPAND) y cada escena dibuja un margen de decorado alrededor (BLEED) para que no queden
// franjas negras: a los lados, pared; arriba, techo; abajo, moqueta. La zona de 480×270 va siempre centrada.
// Admite desde 5:8 (480×768, móvil en vertical) hasta 4,7:1 (1280×270, monitores ultrapanorámicos aunque la barra
// del navegador les quite altura).
const BLEED = { x: 400, top: 260, bot: 480 };
// Forma de la pantalla, decidida en un solo sitio para el CSS y para el juego, así todo cambia a la vez al cambiar el
// tamaño de la ventana (sin saltos por separado):
//  - vertical (data-form="v" en <html>): la ventana es tan alta como ancha o más. El HUD va encima y debajo del
//    juego en vez de encima de él y esconde los textos de sobra, y las máquinas ponen los datos en una barra sobre
//    la cabina.
//  - horizontal (data-form="h"): todo lo demás.
const FORM = { v: false };
function updateForm() {
  FORM.v = innerHeight >= innerWidth;
  document.documentElement.dataset.form = FORM.v ? 'v' : 'h';
}
updateForm();
addEventListener('resize', updateForm);

// Mide ya el hueco del lienzo y, si ha cambiado, ajusta el juego (Phaser lo hace solo cada medio segundo).
function fitCanvas() {
  if (game && game.canvas && game.scale.getParentBounds()) game.scale.refresh();
}

// Zona del mundo que se ve con la cámara en su sitio (para poner cosas pegadas a los bordes de la pantalla).
function viewRect(s) {
  const g = s.scale.baseSize;
  return {
    x: Math.round((480 - g.width) / 2),
    y: Math.round((270 - g.height) / 2),
    w: Math.ceil(g.width),
    h: Math.ceil(g.height),
  };
}
// Coloca la cámara de la escena sobre la zona de 480×270, también cuando cambia el tamaño de la ventana.
function fitCam(s) {
  const f = () => {
    const c = s.cameras.main,
      v = viewRect(s);
    // Phaser no siempre ajusta el tamaño de la cámara al cambiar la ventana en modo EXPAND: lo hacemos aquí.
    c.setSize(v.w, v.h);
    if (c.zoom === 1 && !c.panEffect.isRunning) c.setScroll(v.x, v.y);
  };
  f();
  s.scale.on('resize', f);
  s.events.once('shutdown', () => s.scale.off('resize', f));
}

// Cada escena se registra con una función que la crea cuando Phaser ya está cargado.
const SCENES = [];
function makeScenes() {
  return SCENES.map(f => f());
}
