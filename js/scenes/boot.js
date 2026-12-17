// Escenas de arranque: Boot prepara las texturas y Logic hace avanzar el juego en cada fotograma.
SCENES.push(
  () =>
    class Boot extends Phaser.Scene {
      constructor() {
        super('Boot');
      }
      create() {
        makeTextures(this);
        this.scene.launch('Logic');
        $('load').hidden = true;
        this.scene.start(view === 'salon' ? 'Salon' : 'M', { id: view });
      }
    },
);
SCENES.push(
  () =>
    class Logic extends Phaser.Scene {
      constructor() {
        super('Logic');
      }
      update(t, dt) {
        tickAll(dt);
      }
    },
);
