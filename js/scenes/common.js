// Fuentes, estado de la vista y registro de escenas de Phaser. Cada escena se crea cuando Phaser ya está cargado.
// ================= Phaser: escenas =================
const FONT = { fontFamily: 'Silkscreen, monospace', fontSize: '8px', color: '#f6ead8' };
const F16 = { ...FONT, fontSize: '16px' };
let game = null,
  view = 'salon';

// Pantallas que no son 16:9: el juego se diseña en 480×270 y esa zona se ve siempre entera y centrada. Si sobra sitio
// a los lados o arriba y abajo, Phaser agranda la vista (modo EXPAND) y cada escena dibuja un margen de decorado
// alrededor (BLEED) para que no queden franjas negras. Admite desde 4:3 (480×360) hasta 4,7:1 (1280×270), lo que cubre
// los monitores ultrapanorámicos (21:9 y 32:9) aunque la barra del navegador les quite altura.
const BLEED = { x: 400, y: 60 };
// Centra la cámara de la escena sobre la zona de 480×270, también cuando cambia el tamaño de la ventana.
function fitCam(s) {
  const f = () => {
    const c = s.cameras.main,
      g = s.scale.baseSize;
    // Phaser no siempre ajusta el tamaño de la cámara al cambiar la ventana en modo EXPAND: lo hacemos aquí.
    c.setSize(Math.ceil(g.width), Math.ceil(g.height));
    if (c.zoom === 1 && !c.panEffect.isRunning)
      c.setScroll(Math.round((480 - g.width) / 2), Math.round((270 - g.height) / 2));
  };
  f();
  s.scale.on('resize', f);
  s.events.once('shutdown', () => s.scale.off('resize', f));
}
// Zona del mundo que se ve ahora mismo (para poner cosas pegadas a los bordes de la pantalla).
function viewRect(s) {
  const g = s.scale.baseSize;
  const x = Math.round((480 - g.width) / 2),
    y = Math.round((270 - g.height) / 2);
  return { x, y, w: Math.ceil(g.width), h: Math.ceil(g.height) };
}

// Cada escena se registra con una función que la crea cuando Phaser ya está cargado.
const SCENES = [];
function makeScenes() {
  return SCENES.map(f => f());
}
