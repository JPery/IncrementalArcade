// Fuentes, estado de la vista y registro de escenas de Phaser. Cada escena se crea cuando Phaser ya está cargado.
// ================= Phaser: escenas =================
const FONT = { fontFamily: 'Silkscreen, monospace', fontSize: '8px', color: '#f6ead8' };
const F16 = { ...FONT, fontSize: '16px' };
let game = null,
  view = 'salon';

// Cada escena se registra con una función que la crea cuando Phaser ya está cargado.
const SCENES = [];
function makeScenes() {
  return SCENES.map(f => f());
}
