// Animación del final: Don Paco se jubila, el jugador le pone nombre al salón y llega la postal desde la playa.
SCENES.push(
  () =>
    class Cine extends Phaser.Scene {
      constructor() {
        super('Cine');
      }
      init(d) {
        this.w = d.w;
        this.demo = d.demo;
      }
      create() {
        const c = this,
          w = this.w,
          W = 480,
          H = 270,
          T = [];
        let done = false,
          fin = false;
        const at = (ms, f) => T.push(c.time.delayedCall(ms, f));
        const tw = o => w.tweens.add(o),
          cam = w.cameras.main;
        setTrack('fin');
        w.cine = 1;
        w.busy = 1;
        fitCam(c);
        // barras de cine y saltar, pegadas a los bordes de la pantalla (que pueden ir más allá de 480×270). Van en
        // coordenadas de pantalla (setScrollFactor(0)) y se recolocan si cambia el tamaño, por ejemplo cuando en el
        // móvil en vertical se esconden los botones y la pantalla del juego crece.
        const BX = BLEED.x,
          sw = () => c.cameras.main.width,
          sh = () => c.cameras.main.height;
        const blk = c.add
          .zone(-BX, -BLEED.top, W + 2 * BX, H + BLEED.top + BLEED.bot)
          .setOrigin(0)
          .setInteractive();
        const top = c.add.rectangle(0, -26, 2000, 26, 0x000000).setOrigin(0).setDepth(5).setScrollFactor(0),
          bot = c.add.rectangle(0, sh(), 2000, 26, 0x000000).setOrigin(0).setDepth(5).setScrollFactor(0);
        // bot.k: cuánto ha entrado la barra de abajo (0 a 1), para recolocarla si cambia el alto
        bot.k = 0;
        c.tweens.add({ targets: top, y: 0, duration: 700, ease: 'Sine.out' });
        c.tweens.add({
          targets: bot,
          k: 1,
          duration: 700,
          ease: 'Sine.out',
          onUpdate: () => (bot.y = sh() - 26 * bot.k),
        });
        const skip = c.add
          .text(sw() - 8, 13, tr('cine.skip'), { ...FONT, color: '#c9b3a6' })
          .setOrigin(1, 0.5)
          .setDepth(6)
          .setScrollFactor(0)
          .setInteractive({ useHandCursor: true });
        const place = () => {
          bot.y = sh() - 26 * bot.k;
          skip.x = sw() - 8;
        };
        c.scale.on('resize', place);
        c.events.once('shutdown', () => c.scale.off('resize', place));
        const end = () => {
          if (done) return;
          done = true;
          T.forEach(t => t.remove());
          setTrack('salon');
          w.cine = 0;
          c.scene.stop();
          w.scene.restart();
        };
        skip.on('pointerdown', end);
        c.input.keyboard.on('keydown-ESC', end);
        // personajes
        const P = w.paco;
        w.tweens.killTweensOf(P);
        P.setPosition(452, 152).setTexture('paco').setVisible(true).setDepth(0).setAngle(0).setFlipX(false);
        const E = w.cabs
          .filter(o => !o.m.soon)
          .map(o => {
            w.tweens.killTweensOf(o.emp);
            o.emp
              .setVisible(true)
              .setPosition(o.x + 44, o.y + 138)
              .setAngle(0);
            return o.emp;
          });
        const walk = (o, x, y, ms, cb) => {
          if (x !== o.x) o.setFlipX(x < o.x);
          const wb = tw({ targets: o, angle: { from: -6, to: 6 }, duration: 150, yoyo: true, repeat: -1 });
          tw({
            targets: o,
            x,
            y,
            duration: ms,
            onComplete: () => {
              wb.stop();
              o.setAngle(0);
              cb && cb();
            },
          });
        };
        const hop = (o, n = 2, d = 0) =>
          tw({ targets: o, y: '-=7', duration: 140, delay: d, yoyo: true, repeat: n - 1, ease: 'Quad.out' });
        let bub = null;
        const say = (o, txt, ms) => {
          if (bub) bub.destroy();
          const t = w.add
            .text(0, 0, txt, { ...FONT, color: '#2a1e00', align: 'center', wordWrap: { width: 140 } })
            .setOrigin(0.5);
          const bw = t.width + 12,
            bh = t.height + 8;
          t.setText('');
          const g = w.add.graphics();
          g.fillStyle(0x000000, 0.35).fillRoundedRect(-bw / 2 + 2, -bh / 2 + 2, bw, bh, 4);
          g.fillStyle(0xf6ead8)
            .fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 4)
            .fillTriangle(-4, bh / 2 - 1, 4, bh / 2 - 1, 0, bh / 2 + 6);
          const x = Phaser.Math.Clamp(o.x, bw / 2 + 4, W - bw / 2 - 4),
            y = o.y - 50 - bh / 2;
          bub = w.add.container(x, y, [g, t]).setDepth(30).setScale(0.2);
          w.tweens.add({ targets: bub, scale: 1, duration: 160, ease: 'Back.out' });
          let i = 0;
          const b = bub;
          T.push(
            w.time.addEvent({
              delay: Math.min(32, 1600 / txt.length),
              repeat: txt.length - 1,
              callback: () => {
                // Si el bocadillo ya se ha quitado (por otro que llega antes de acabar), no hay nada que escribir.
                if (!t.scene) return;
                i++;
                t.setText(txt.slice(0, i));
                if (txt[i - 1] !== ' ') play('talk');
              },
            }),
          );
          T.push(
            w.time.delayedCall(ms, () => {
              if (b === bub) {
                w.tweens.add({ targets: b, scale: 0, duration: 120, onComplete: () => b.destroy() });
                bub = null;
              }
            }),
          );
        };
        // 1. Don Paco llama y sale del mostrador
        cam.pan(300, 170, 1400, 'Sine.easeInOut');
        cam.zoomTo(1.3, 1400, 'Sine.easeInOut');
        at(500, () => say(P, tr('cine.call'), 1900));
        at(2300, () =>
          walk(P, 344, 152, 900, () => {
            P.setDepth(7);
            walk(P, 340, 238, 700);
          }),
        );
        const spots = [176, 212, 248, 284, 404, 436];
        at(2600, () =>
          E.forEach((e, i) =>
            walk(e, spots[i] ?? 160 - i * 30, 236, 1300 + i * 120, () => e.setFlipX(i === 4)),
          ),
        );
        // 2. la charla
        at(4300, () => say(P, retireLine(), 2700));
        at(7200, () => say(P, tr('cine.holiday'), 2400));
        at(9800, () => say(P, tr('cine.yours'), 2200));
        // 3. las llaves
        at(10900, () => {
          const k = w.add
            .image(P.x, P.y - 24, 'llave')
            .setScale(2)
            .setDepth(31);
          play('coin');
          w.tweens.add({ targets: k, x: 290, duration: 900, ease: 'Sine.inOut' });
          w.tweens.add({ targets: k, y: 138, duration: 900, ease: 'Back.out' });
          w.tweens.add({
            targets: k,
            angle: 720,
            scale: 6,
            duration: 900,
            ease: 'Sine.in',
            onComplete: () => {
              play('gold');
              cam.shake(150, 0.004);
              const tl = w.add
                .text(290, 112, tr('cine.keys'), { ...F16, color: '#ffe08a' })
                .setOrigin(0.5)
                .setDepth(31)
                .setShadow(0, 0, '#f2a12e', 8, false, true)
                .setAlpha(0);
              w.tweens.add({ targets: tl, alpha: 1, y: 108, duration: 300 });
              w.tweens.add({
                targets: k,
                y: '-=3',
                angle: { from: -6, to: 6 },
                duration: 400,
                yoyo: true,
                repeat: 2,
              });
              E.forEach((e, i) => hop(e, 3, i * 60));
              T.push(
                w.time.delayedCall(1700, () =>
                  w.tweens.add({
                    targets: [k, tl],
                    alpha: 0,
                    y: '-=20',
                    duration: 300,
                    onComplete: () => {
                      k.destroy();
                      tl.destroy();
                    },
                  }),
                ),
              );
            },
          });
        });
        // 4. Don Paco se cambia de ropa
        at(14000, () => {
          play('puff');
          const pf = w.add
            .particles(0, 0, 'px', {
              speed: { min: 20, max: 70 },
              lifespan: 700,
              scale: { start: 3, end: 0 },
              alpha: { start: 0.9, end: 0 },
              tint: [0xffffff, 0xf6ead8, 0xe0d8c8],
              emitting: false,
            })
            .setDepth(29);
          pf.explode(40, P.x, P.y - 24);
          const ring = w.add.circle(P.x, P.y - 24, 6, 0xffffff, 0.8).setDepth(29);
          w.tweens.add({
            targets: ring,
            scale: 7,
            alpha: 0,
            duration: 450,
            onComplete: () => ring.destroy(),
          });
          P.setTexture('pacoV');
          w.mal = w.add
            .image(P.x + 22, 238, 'maleta')
            .setOrigin(0.5, 1)
            .setScale(3)
            .setDepth(7);
          hop(P, 1);
        });
        at(14900, () => {
          say(P, tr('cine.beach'), 1800);
          E.forEach((e, i) => hop(e, 2, i * 80));
        });
        // 5. el salón cambia de dueño
        at(16900, () => {
          c.tweens.add({ targets: top, y: -26, duration: 700 });
          c.tweens.add({ targets: bot, y: H, duration: 700 });
          // Vuelve a la vista normal del salón (la misma que pone fitCam).
          const V0 = viewRect(w);
          cam.pan(V0.x + V0.w / 2, V0.y + V0.h / 2, 900, 'Sine.easeInOut');
          cam.zoomTo(1, 900, 'Sine.easeInOut');
        });
        // Antes de encender el neón, el jugador le pone nombre al salón (no en las repeticiones).
        if (!this.demo)
          at(17300, () => {
            T.forEach(t => (t.paused = true));
            askName(() => T.forEach(t => (t.paused = false)));
          });
        at(17600, () => {
          const ne = w.ne;
          w.tweens.add({
            targets: ne,
            alpha: 0,
            duration: 60,
            yoyo: true,
            repeat: 3,
            onComplete: () => {
              ne.setAlpha(0);
            },
          });
          T.push(
            w.time.delayedCall(800, () => {
              ne.setText((A.own ? arcadeName() : tr('name.yours')).toUpperCase())
                .setColor('#ffe9b0')
                .setShadow(0, 0, '#f2a12e', 10, false, true);
              w.tweens.add({
                targets: ne,
                alpha: 1,
                duration: 80,
                yoyo: true,
                repeat: 2,
                onComplete: () => ne.setAlpha(1),
              });
              play('big');
              cam.flash(300, 255, 220, 160);
              const cf = w.add
                .particles(0, 0, 'px', {
                  x: { min: 0, max: 480 },
                  y: -4,
                  speedY: { min: 40, max: 90 },
                  speedX: { min: -25, max: 25 },
                  lifespan: 4500,
                  scale: { min: 1, max: 2 },
                  rotate: { min: 0, max: 360 },
                  tint: [0xff6f91, 0xf2c14e, 0x3fc1b0, 0xb36ad9, 0x6fd46a, 0x4fd6e8],
                  frequency: 25,
                  quantity: 2,
                })
                .setDepth(28);
              T.push(w.time.delayedCall(3800, () => cf.stop()));
              w.cabs
                .filter(o => !o.m.soon)
                .forEach((o, i) => {
                  const r = w.add
                    .rectangle(o.x + 8, o.y + 22, 32, 28, 0xffffff)
                    .setOrigin(0)
                    .setDepth(3)
                    .setBlendMode(Phaser.BlendModes.ADD)
                    .setAlpha(0);
                  w.tweens.add({
                    targets: r,
                    alpha: { from: 0, to: 0.7 },
                    duration: 120,
                    delay: i * 90,
                    yoyo: true,
                    repeat: 3,
                    onComplete: () => r.destroy(),
                  });
                });
              E.forEach((e, i) => hop(e, 4, i * 70));
            }),
          );
        });
        at(20200, () => say(P, tr('cine.care'), 1700));
        at(22000, () => {
          walk(P, 560, 238, 2600);
          walk(w.mal, 582, 238, 2600);
          E.forEach((e, i) => {
            e.setFlipX(e.x > 340);
            hop(e, 6, i * 90);
          });
        });
        // 6. postal desde la playa
        at(24400, () => {
          c.cameras.main.fadeOut(700, 0, 0, 0);
        });
        at(25200, () => {
          fin = true;
          skip.setVisible(false);
          top.setVisible(false);
          bot.setVisible(false);
          // La postal ocupa la zona de 480×270; si la pantalla es más grande, alrededor queda oscuro, como una mesa.
          c.add
            .rectangle(-BLEED.x, -BLEED.top, W + 2 * BLEED.x, H + BLEED.top + BLEED.bot, 0x120809)
            .setOrigin(0)
            .setDepth(1);
          c.add.image(0, 0, 'playa').setOrigin(0).setDepth(1);
          for (let i = 0; i < 4; i++) {
            const l = c.add.rectangle(40 + i * 110, 165 + i * 9, 18 - i * 2, 1, 0xffffff, 0.6).setDepth(2);
            c.tweens.add({
              targets: l,
              x: '+=26',
              alpha: 0.1,
              duration: 1600 + i * 300,
              yoyo: true,
              repeat: -1,
              ease: 'Sine.inOut',
            });
          }
          [
            [-20, 60, 9000],
            [-60, 78, 12000],
          ].forEach(([x, y, d], i) => {
            const g = c.add.image(x, y, 'gull').setScale(2).setDepth(2);
            c.tweens.add({ targets: g, x: 520, y: y - 10, duration: d, repeat: -1, delay: i * 1500 });
            c.tweens.add({ targets: g, scaleY: { from: 2, to: 0.8 }, duration: 260, yoyo: true, repeat: -1 });
          });
          const pv = c.add.image(334, 250, 'pacoV').setOrigin(0.5, 1).setScale(3).setDepth(3);
          c.tweens.add({
            targets: pv,
            angle: { from: -4, to: 4 },
            duration: 700,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.inOut',
          });
          c.add.image(428, 250, 'maleta').setOrigin(0.5, 1).setScale(2).setDepth(3);
          const st = c.add
            .text(18, 18, tr('cine.postcard'), { ...F16, color: '#fff3c0', lineSpacing: 2 })
            .setDepth(4)
            .setShadow(1, 1, '#5a2a72', 0, false, true)
            .setAngle(-4);
          c.cameras.main.fadeIn(900);
          play('gift');
          const box = c.add.rectangle(196, 236, 224, 36, 0x1a0e14, 0.8).setDepth(4).setAlpha(0);
          const cap = c.add
            .text(196, 236, '', {
              ...FONT,
              color: '#f6ead8',
              align: 'center',
              lineSpacing: 4,
              wordWrap: { width: 210 },
            })
            .setOrigin(0.5)
            .setDepth(5);
          const line = (txt, h) => {
            c.tweens.add({ targets: box, alpha: 1, duration: 300 });
            cap.setText(txt).setAlpha(0);
            c.tweens.add({ targets: cap, alpha: 1, duration: 400 });
          };
          at(1200, () => line(tr('cine.end1'), 34));
          at(4200, () => line(tr('cine.end2'), 34));
          at(7200, () => {
            const h = (A.play || 0) / 3.6e6,
              hh = Math.floor(h),
              mm = Math.round((h - hh) * 60);
            line(tr('cine.stats', { t: fmt(A.totalT), h: hh, m: mm }), 34);
            const f = c.add
              .text(220, 62, tr('cine.fin'), { ...F16, fontSize: '32px', color: '#fff3c0' })
              .setOrigin(0.5)
              .setDepth(5)
              .setShadow(0, 0, '#ff6f91', 12, false, true)
              .setScale(0);
            c.tweens.add({ targets: f, scale: 1, duration: 500, ease: 'Back.out' });
            play('big');
            c.add
              .text(220, 90, tr('cine.thanks'), { ...FONT, color: '#fff3c0' })
              .setOrigin(0.5)
              .setDepth(5)
              .setShadow(1, 1, '#2a1a4a', 0, false, true);
            const go = c.add
              .text(220, 104, tr('cine.tap'), { ...FONT, color: '#ffffff' })
              .setOrigin(0.5)
              .setDepth(5)
              .setShadow(1, 1, '#2a1a4a', 0, false, true);
            c.tweens.add({ targets: go, alpha: 0.2, duration: 600, yoyo: true, repeat: -1 });
            blk.once('pointerdown', end);
            c.input.keyboard.once('keydown', end);
          });
        });
        c.events.once('shutdown', () => {
          T.forEach(t => t.remove());
          if (bub) bub.destroy();
        });
      }
    },
);

function startCine(s, demo) {
  if (s.cine || !s.scene.isActive()) return;
  s.cine = 1;
  s.scene.launch('Cine', { w: s, demo });
}
