// Escena del salón: cabinas, empleados, mostrador de Don Paco y neón.
SCENES.push(
  () =>
    class Salon extends Phaser.Scene {
      constructor() {
        super('Salon');
      }
      create() {
        const s = this;
        s.busy = 0;
        s.cameras.main.setZoom(1);
        fitCam(s);
        s.cameras.main.fadeIn(250);
        // Margen de decorado para pantallas que no son 16:9: techo arriba, pared a los lados y moqueta abajo.
        const BX = BLEED.x,
          BT = BLEED.top,
          BB = BLEED.bot;
        s.add.rectangle(-BX, -BT, 480 + 2 * BX, BT + 12, 0x140a0d).setOrigin(0);
        s.add.tileSprite(-BX, 0, BX, 190, 'wallL').setOrigin(0);
        // A la derecha, la estantería de Don Paco sigue un poco más y luego vuelve la pared.
        s.add.tileSprite(480, 0, 100, 190, 'wallR').setOrigin(0);
        s.add.tileSprite(580, 0, BX - 100, 190, 'wallL').setOrigin(0);
        s.add.image(0, 0, 'room').setOrigin(0);
        s.add.tileSprite(-BX, 190, 480 + 2 * BX, 80 + BB, 'carpet').setOrigin(0);
        const LAMPS = [70, 180, 290, 415];
        // Pared de más por arriba en pantallas altas: el techo sube hasta el borde y las lámparas cuelgan de un cable.
        const up = s.add.graphics();
        const drawUp = () => {
          const vy = viewRect(s).y;
          up.clear();
          if (vy >= 0) return;
          up.fillStyle(0x2a1219).fillRect(-BX, vy, 480 + 2 * BX, 12 - vy);
          for (let x = -BX; x < 480 + BX; x += 20) up.fillStyle(0x321620).fillRect(x, vy + 12, 10, -vy);
          up.fillStyle(0x140a0d).fillRect(-BX, vy, 480 + 2 * BX, 12);
          for (const x of LAMPS) up.fillStyle(0x0d0607).fillRect(x - 1, vy + 12, 2, -vy - 2);
        };
        drawUp();
        s.scale.on('resize', drawUp);
        s.events.once('shutdown', () => s.scale.off('resize', drawUp));
        const lg = s.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
        LAMPS.forEach(x => {
          lg.fillStyle(0xffe9b0, 0.05);
          lg.fillTriangle(x, 12, x - 60, 190, x + 60, 190);
          lg.fillStyle(0xfff3d0, 1);
          lg.fillRect(x - 6, 10, 12, 3);
        });
        s.tweens.add({ targets: lg, alpha: { from: 0.8, to: 1 }, duration: 1600, yoyo: true, repeat: -1 });
        const ne = s.add
          .text(175, 24, neonName(), { ...F16, color: '#ffc2d4' })
          .setOrigin(0.5, 0)
          .setShadow(0, 0, '#ff3d7f', 10, false, true);
        s.time.addEvent({
          delay: 2600,
          loop: true,
          callback: () => {
            if (Math.random() < 0.6)
              s.tweens.add({
                targets: ne,
                alpha: 0.35,
                duration: 50,
                yoyo: true,
                repeat: Phaser.Math.Between(1, 3),
              });
          },
        });
        s.add
          .text(414, 40, tr('sal.prizes'), { ...FONT, color: '#ffe08a' })
          .setOrigin(0.5, 0)
          .setShadow(0, 0, '#f2a12e', 8, false, true);
        // estanterías con premios
        s.prz = {};
        [
          ['gigante', 388, 62, 2],
          ['oso', 366, 92, 2],
          ['hucha', 390, 92, 2],
          ['trebol', 414, 92, 2],
          ['gorra', 368, 124, 2],
          ['lata', 392, 124, 2],
        ].forEach(([k, x, y, sc]) => {
          s.prz[k] = s.add.image(x, y, k).setOrigin(0.5, 1).setScale(sc);
        });
        s.paco = s.add.image(452, 152, 'paco').setOrigin(0.5, 1).setScale(3).setVisible(!A.own);
        s.ne = ne;
        // Cuando llega del servidor el nombre que puso el último comprador, el neón lo muestra.
        const onShared = () => {
          if (!A.own && !s.cine) ne.setText(neonName());
        };
        bus.on('sharedName', onShared);
        s.events.once('shutdown', () => bus.off('sharedName', onShared));
        if (A.own) {
          ne.setText(arcadeName().toUpperCase())
            .setColor('#ffe9b0')
            .setShadow(0, 0, '#f2a12e', 10, false, true)
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', () => askName(() => s.scene.restart()));
        }
        if (A.own) {
          const pc = s.add.image(222, 46, 'postal').setOrigin(0).setInteractive({ useHandCursor: true });
          s.tweens.add({
            targets: pc,
            angle: { from: -3, to: 2 },
            duration: 2200,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.inOut',
          });
          pc.on('pointerdown', () => startCine(s, true));
        }
        const onRet = demo => startCine(s, demo);
        bus.on('retire', onRet);
        s.events.once('shutdown', () => {
          bus.off('retire', onRet);
          if (s.scene.isActive('Cine')) s.scene.stop('Cine');
        });
        s.tweens.add({ targets: s.paco, y: 150, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        s.add.image(352, 146, 'desk').setOrigin(0);
        s.bub = s.add.container(440, 84).setVisible(false);
        const bg = s.add.graphics();
        bg.fillStyle(0xf6ead8).fillRoundedRect(-30, -12, 52, 18, 5).fillTriangle(8, 6, 16, 6, 14, 12);
        s.bub.add([
          bg,
          s.add.image(-20, -3, 'ficha'),
          s.add.text(-12, -8, tr('sal.take'), { ...FONT, color: '#2a1e00' }),
        ]);
        s.tweens.add({ targets: s.bub, y: 80, duration: 400, yoyo: true, repeat: -1 });
        // Bocadillo de la oferta: Don Paco quiere hablar contigo (te va a ofrecer el salón).
        s.ofr = s.add.container(440, 84).setVisible(false).setDepth(7);
        {
          const bg2 = s.add.graphics();
          bg2.fillStyle(0xf6ead8).fillRoundedRect(-30, -12, 52, 18, 5).fillTriangle(8, 6, 16, 6, 14, 12);
          s.ofr.add([bg2, s.add.text(-4, -3, tr('sal.kid'), { ...FONT, color: '#2a1e00' }).setOrigin(0.5)]);
        }
        s.tweens.add({ targets: s.ofr, y: 80, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        const counter = s.add.zone(350, 30, 130, 170).setOrigin(0).setInteractive({ useHandCursor: true });
        // Tocar el mostrador: recoger el regalo de Don Paco o abrir los premios.
        s.counterAct = () => {
          if (giftReady()) claimGift();
          else if (offerReady()) showOffer();
          else openMenu('premios');
        };
        counter.on('pointerdown', s.counterAct);
        // máquinas
        s.cabs = MA.map((m, i) => {
          const x = 10 + i * 56,
            y = 94,
            o = { m, x, y };
          if (m.soon) {
            o.img = s.add.image(x - 2, y - 2, 'tarp').setOrigin(0);
            s.add.text(x + 24, y + 40, tr('sal.soon'), { ...FONT, color: '#c9b3a6' }).setOrigin(0.5);
            o.img
              .setInteractive({ useHandCursor: true })
              .on('pointerdown', () => toast(tr('sal.soonToast', { m: m.n })));
            return o;
          }
          o.img = s.add.image(x, y, 'cab-' + m.id).setOrigin(0);
          o.off = s.add.image(x, y, 'cab-off').setOrigin(0);
          o.lab = s.add
            .text(x + 24, y - 6, m.n.toUpperCase(), {
              ...FONT,
              color: '#ffe9c4',
              align: 'center',
              lineSpacing: -1,
            })
            .setOrigin(0.5, 1)
            .setShadow(0, 0, m.l, 6, false, true);
          o.tag = s.add
            .text(x + 24, y + 36, '', { ...FONT, color: '#f2c14e', align: 'center' })
            .setOrigin(0.5);
          o.fi = s.add.text(x + 24, y + 36, tr('sal.coin'), { ...FONT, color: '#f2c14e' }).setOrigin(0.5);
          o.up = s.add
            .image(x + 42, y + 2, 'upArrow')
            .setScale(2)
            .setDepth(6)
            .setVisible(false);
          s.tweens.add({
            targets: o.up,
            y: y - 3,
            duration: 420,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.inOut',
          });
          o.emp = s.add
            .image(x + 44, y + 138, m.spr)
            .setOrigin(0.5, 1)
            .setScale(3)
            .setVisible(false)
            .setDepth(5);
          s.tweens.add({
            targets: o.emp,
            y: y + 136,
            duration: 500 + i * 90,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.inOut',
          });
          o.q = s.add
            .text(x + 48, y + 80, '?', { ...F16, color: '#ffe08a' })
            .setOrigin(0.5)
            .setDepth(6)
            .setVisible(false);
          const z = s.add
            .zone(x, y - 10, 48, 140)
            .setOrigin(0)
            .setInteractive({ useHandCursor: true });
          z.on('pointerover', () => s.tweens.add({ targets: [o.img, o.off], y: y - 2, duration: 90 }));
          z.on('pointerout', () => s.tweens.add({ targets: [o.img, o.off], y, duration: 90 }));
          // Entrar en la máquina o, si aún está cerrada, abrirla con tiques (también con teclado o mando).
          o.act = () => {
            if (A.owned[m.id]) return enter(s, o);
            if (A.tiques >= m.unlock) {
              A.tiques -= m.unlock;
              A.owned[m.id] = 1;
              if (m.id === 'bloques') build();
              play('big');
              toast(tr('sal.opened', { m: m.n }));
              s.cameras.main.flash(200, 255, 230, 160);
              ui(true);
              save();
            } else {
              s.tweens.add({ targets: o.off, x: x + 2, duration: 40, yoyo: true, repeat: 3 });
              play('deny');
              toast(
                tr('sal.short', {
                  n: fmt(m.unlock - A.tiques),
                  m: known(m.id) ? m.n : tr('sal.thisMachine'),
                }),
              );
            }
          };
          z.on('pointerdown', o.act);
          return o;
        });
        s.mg = s.add.graphics().setDepth(2);
        s.add.tileSprite(0, 0, 480, 270, 'scan').setOrigin(0).setAlpha(0.25).setDepth(10);
        // efectos
        s.pe = s.add
          .particles(0, 0, 'px', {
            speed: { min: 30, max: 90 },
            lifespan: 600,
            scale: { start: 1.5, end: 0 },
            gravityY: 120,
            emitting: false,
          })
          .setDepth(8);
        const last = {};
        const onTq = (id, n) => {
          const o = s.cabs.find(c => c.m.id === id);
          if (!o) return;
          const t = performance.now();
          if (t - (last[id] || 0) < 160) return;
          last[id] = t;
          const tk = s.add.image(o.x + 24, o.y + 89, 'tique').setDepth(9);
          s.tweens.add({
            targets: tk,
            x: Phaser.Math.Between(300, 470),
            y: -10,
            angle: Phaser.Math.Between(-200, 200),
            duration: 900,
            ease: 'Cubic.in',
            onComplete: () => tk.destroy(),
          });
        };
        const onIns = id => {
          const o = s.cabs.find(c => c.m.id === id);
          if (!o) return;
          const f = s.add
            .image(o.x + 21, -8, 'ficha')
            .setDepth(9)
            .setScale(2);
          s.tweens.add({
            targets: f,
            y: o.y + 74,
            duration: 450,
            ease: 'Quad.in',
            onComplete: () => {
              f.destroy();
              s.pe.setParticleTint(0xf2c14e);
              s.pe.explode(8, o.x + 21, o.y + 74);
            },
          });
        };
        bus.on('tq', onTq);
        bus.on('insert', onIns);
        s.events.once('shutdown', () => {
          bus.off('tq', onTq);
          bus.off('insert', onIns);
        });
      }
      update(t) {
        const s = this,
          g = s.mg;
        g.clear();
        for (const o of s.cabs) {
          if (o.m.soon) continue;
          const own = !!A.owned[o.m.id];
          // Los nombres largos («SAGRADA FAMILIA») van en dos líneas para caber sobre la cabina.
          const ln = mN(o.m).toUpperCase();
          o.lab.setText(ln.length > 10 ? ln.replace(' ', '\n') : ln);
          o.img.setVisible(own);
          o.off.setVisible(!own);
          o.lab.setAlpha(own ? 1 : 0.5);
          if (!own) {
            if (s.cine) {
              o.emp.setVisible(true);
              o.tag.setVisible(false);
              continue;
            }
            o.fi.setVisible(false);
            o.tag
              .setVisible(true)
              .setText(tr('sal.openTag', { n: fmt(o.m.unlock) }))
              .setColor(A.tiques >= o.m.unlock ? '#f2c14e' : '#8f7a72');
            o.emp.setVisible(false);
            o.q.setVisible(false);
            o.up.setVisible(false);
            continue;
          }
          o.tag.setVisible(false);
          const sx = o.x + 8,
            sy = o.img.y + 22;
          const play =
            o.m.id === 'serpiente'
              ? G.playing || G.flash > 0
              : o.m.id === 'invasores'
                ? V.playing || V.flash > 0
                : o.m.id === 'come'
                  ? Z.playing || Z.flash > 0
                  : o.m.id === 'carretera'
                    ? WG.playing || WG.flash > 0
                    : o.m.id === 'moto'
                      ? MX.playing || MX.flash > 0
                      : kMain() && (kMain().playing || kMain().flash > 0);
          o.fi.setVisible(!play && ((t / 450) | 0) % 2 === 0).setY(sy + 14);
          if (play) {
            if (o.m.id === 'serpiente') drawSnake(g, sx, sy, 32, 28, t, true);
            else if (o.m.id === 'invasores') drawInv(g, sx, sy, 32, 28, t, true);
            else if (o.m.id === 'come') drawCome(g, sx, sy, 32, 28, t, true);
            else if (o.m.id === 'carretera') drawRoad(g, sx, sy, 32, 28, t, true);
            else if (o.m.id === 'moto') drawMoto(g, sx, sy, 32, 28, t, true);
            else drawBoard(g, kMain(), sx, sy, 32, 28, false, true, t);
          }
          const h = !!A.hired[o.m.id];
          o.emp.setVisible(h || !!s.cine);
          o.q.setVisible(!s.cine && h && !play && A.fichas < price(o.m.id));
          o.up.setVisible(!s.cine && canUpgrade(o.m.id));
        }
        for (const p of PR) {
          const im = s.prz[p.id];
          if (!im) continue;
          if (A.totalT < p.req) im.setTintFill(0x140a0d);
          else {
            im.clearTint();
            im.setAlpha(pl(p.id) ? 1 : 0.75);
          }
        }
        s.bub.setVisible(!s.cine && giftReady());
        s.ofr.setVisible(!s.cine && !giftReady() && offerReady());
        // Marco parpadeante en la máquina (o el mostrador) elegida con teclado o mando.
        if (SAL.show && SAL.sel >= 0 && !s.cine && !s.busy && !MENU.open) {
          g.lineStyle(2, 0xf2c14e, 0.55 + 0.45 * Math.sin(t / 110));
          const o = s.cabs[SAL.sel];
          if (o) g.strokeRect(o.x - 3, o.y - 14, 54, 150);
          else g.strokeRect(351, 34, 126, 152);
        }
      }
    },
);

function enter(s, o) {
  if (s.busy) return;
  play('whoosh');
  s.busy = 1;
  const cam = s.cameras.main;
  cam.pan(o.x + 24, o.y + 40, 380, 'Sine.easeIn');
  cam.zoomTo(3.2, 380, 'Sine.easeIn');
  s.time.delayedCall(300, () => cam.fadeOut(120));
  s.time.delayedCall(430, () => {
    location.hash = '#' + o.m.id;
  });
}
