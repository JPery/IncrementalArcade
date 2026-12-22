// Escena de una máquina: la pantalla grande, los paneles laterales, efectos y controles táctiles.
SCENES.push(
  () =>
    class M extends Phaser.Scene {
      constructor() {
        super('M');
      }
      init(d) {
        this.id = d.id;
      }
      create() {
        const s = this,
          id = s.id,
          m = MA.find(z => z.id === id);
        s.m = m;
        fitCam(s);
        s.cameras.main.fadeIn(280);
        // Pared y moqueta, con margen (BLEED) por si la pantalla es más ancha o más alta que 16:9.
        const BX = BLEED.x,
          BY = BLEED.y;
        const g0 = s.add.graphics();
        g0.fillStyle(0x24121a).fillRect(-BX, -BY, 480 + 2 * BX, 270 + 2 * BY);
        for (let x = -Math.ceil(BX / 24) * 24; x < 480 + BX; x += 24)
          g0.fillStyle(0x2c1720).fillRect(x, -BY, 12, 232 + BY);
        s.add.tileSprite(-BX, 232, 480 + 2 * BX, 38 + BY, 'carpet').setOrigin(0);
        const g1 = s.add.graphics(),
          c = hx(m.c),
          d = hx(m.d),
          l = hx(m.l);
        // La cabina sigue hacia arriba y hacia abajo por el margen.
        g1.fillStyle(d).fillRect(104, -BY, 272, 270 + 2 * BY);
        g1.fillStyle(c).fillRect(112, -BY, 256, 270 + 2 * BY);
        g1.fillStyle(l).fillRect(112, -BY, 4, 270 + 2 * BY);
        g1.fillStyle(0x151515).fillRect(118, 4, 244, 26);
        g1.fillStyle(0x1e0a10).fillRect(120, 6, 240, 22);
        g1.fillStyle(0x151515).fillRoundedRect(130, 34, 220, 212, 8);
        g1.fillStyle(d).fillRect(112, 248, 256, 22 + BY);
        g1.fillStyle(0x151515).fillRect(150, 252, 12, 14);
        g1.fillStyle(0xf2c14e).fillRect(155, 255, 2, 8);
        g1.fillStyle(0x151515).fillRect(300, 262, 44, 4);
        g1.fillStyle(0x140a0d, 0.88).fillRoundedRect(6, 40, 92, 180, 6).fillRoundedRect(382, 40, 92, 180, 6);
        // Nombre de la máquina y, debajo, su subtítulo y cuánto valen sus tiques.
        s.add
          .text(240, 13, m.n.toUpperCase(), { ...F16, color: '#ffffff' })
          .setOrigin(0.5)
          .setShadow(0, 0, m.l, 10, false, true);
        s.add
          .text(240, 25, tr('mc.header', { sub: (m.sub || '').toUpperCase(), x: BAL.tier[id] }), {
            ...FONT,
            color: '#f2c14e',
          })
          .setOrigin(0.5);
        s.g = s.add.graphics();
        s.add.tileSprite(140, 40, 200, 200, 'scan').setOrigin(0).setAlpha(0.5);
        s.ovb = s.add.graphics();
        s.ov = s.add
          .text(240, 140, '', { ...FONT, fontSize: '16px', color: '#f2c14e', align: 'center' })
          .setOrigin(0.5);
        // paneles laterales
        s.L = [0, 1, 2].map(i => ({
          k: s.add.text(14, 50 + i * 54, '', { ...FONT, color: '#c9b3a6' }),
          v: s.add.text(14, 62 + i * 54, '', { ...F16 }),
        }));
        s.R = [0, 1].map(i => ({
          k: s.add.text(390, 50 + i * 54, '', { ...FONT, color: '#c9b3a6' }),
          v: s.add.text(390, 62 + i * 54, '', { ...F16 }),
        }));
        s.coinI = s.add.image(456, 70, 'ficha').setScale(2);
        s.emp = s.add.image(52, 269, m.spr).setOrigin(0.5, 1).setScale(3).setDepth(5);
        s.empT = s.add.text(52, 204, m.who.toUpperCase(), { ...FONT, color: '#3fc1b0' }).setOrigin(0.5, 0);
        s.tweens.add({ targets: s.emp, y: 267, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        s.pe = s.add
          .particles(0, 0, 'px', {
            speed: { min: 40, max: 140 },
            lifespan: 650,
            scale: { start: 2, end: 0 },
            gravityY: 160,
            emitting: false,
          })
          .setDepth(8);
        if (id === 'carretera') {
          s.rP = s.add.image(0, 0, 'carP').setOrigin(0.5, 0).setDepth(4);
          s.rC = Array.from({ length: 16 }, () =>
            s.add.image(0, 0, 'carT').setOrigin(0.5, 0).setDepth(3).setVisible(false),
          );
          s.rI = Array.from({ length: 8 }, () =>
            s.add.image(0, 0, 'canS').setScale(2).setDepth(2).setVisible(false),
          );
          const mk = s.make.graphics({ add: false });
          mk.fillStyle(0xffffff).fillRect(140, 40, 200, 200);
          const msk = mk.createGeometryMask();
          [s.rP, ...s.rC, ...s.rI].forEach(o => o.setMask(msk));
        }
        if (id === 'moto') {
          s.mB = s.add.image(0, 0, 'bikeS').setOrigin(0.5, 1).setDepth(4).setScale(1.3);
          const mk = s.make.graphics({ add: false });
          mk.fillStyle(0xffffff).fillRect(140, 40, 200, 200);
          s.mB.setMask(mk.createGeometryMask());
        }
        const mPx = () => [140 + 7 * 8, 40 + 200 * 0.84 - MX.y * 8];
        const onML = (v, fl, perf) => {
          if (id !== 'moto') return;
          const [px, py] = mPx();
          s.pe.setParticleTint(0xc08a50);
          s.pe.explode(perf ? 16 : 8, px, py);
          if (fl >= 3) {
            // Triple mortal (o más): rótulo enorme que cambia de color, onda expansiva, confeti y sacudida.
            const name = fl === 3 ? tr('mc.flip3') : fl === 4 ? tr('mc.flip4') : tr('mc.flipN', { n: fl });
            const cols = ['#f2c14e', '#ff6f91', '#4fd6e8', '#6fd46a', '#b36ad9'];
            const t = s.add
              .text(240, 100, name, {
                ...F16,
                fontSize: '22px',
                color: cols[0],
                align: 'center',
                lineSpacing: -2,
              })
              .setOrigin(0.5)
              .setDepth(13)
              .setShadow(0, 0, '#ffffff', 12, false, true)
              .setScale(0.2)
              .setAngle(-8);
            s.tweens.add({ targets: t, scale: 1.15, angle: 0, duration: 420, ease: 'Back.out' });
            s.tweens.add({
              targets: t,
              scale: { from: 1.15, to: 1.03 },
              duration: 160,
              delay: 420,
              yoyo: true,
              repeat: 3,
            });
            let k = 0;
            const blink = s.time.addEvent({
              delay: 90,
              repeat: 14,
              callback: () => t.setColor(cols[++k % cols.length]),
            });
            s.time.delayedCall(1500, () =>
              s.tweens.add({
                targets: t,
                alpha: 0,
                scale: 1.6,
                duration: 350,
                onComplete: () => (blink.remove(), t.destroy()),
              }),
            );
            const ring = s.add
              .circle(px, py - 10, 8)
              .setStrokeStyle(4, 0xffffff)
              .setDepth(12);
            s.tweens.add({
              targets: ring,
              scale: 9,
              alpha: 0,
              duration: 650,
              ease: 'Cubic.out',
              onComplete: () => ring.destroy(),
            });
            for (let j = 0; j < 30; j++) {
              s.pe.setParticleTint(RCOL[j % RCOL.length]);
              s.pe.explode(3, 150 + Math.random() * 180, 50 + Math.random() * 120);
            }
            s.cameras.main.flash(350, 255, 255, 255);
            s.cameras.main.shake(320, 0.014);
          } else if (fl) {
            const t = s.add
              .text(240, 100, fl === 2 ? tr('mc.flip2') : tr('mc.flip1'), {
                ...F16,
                color: '#f2c14e',
              })
              .setOrigin(0.5)
              .setDepth(12)
              .setShadow(0, 0, '#ff6f91', 8, false, true)
              .setScale(0.3);
            s.tweens.add({ targets: t, scale: 1.1, duration: 350, ease: 'Back.out' });
            s.time.delayedCall(900, () =>
              s.tweens.add({ targets: t, alpha: 0, y: 80, duration: 300, onComplete: () => t.destroy() }),
            );
            s.cameras.main.flash(200, 255, 230, 160);
          } else if (perf) s.floatT(px, py - 34, tr('mc.perfect'), '#6fd46a');
          s.floatT(px, py - 22, '+' + fmt(v), '#f2c14e');
        };
        const onMC = (lives, lost) => {
          if (id !== 'moto') return;
          const [px, py] = mPx();
          s.cameras.main.shake(250, 0.012);
          s.pe.setParticleTint(0xc08a50);
          s.pe.explode(24, px, py);
          s.floatT(px, py - 30, tr('mc.wipe'), '#ff6f91');
          if (lost >= 10) s.floatT(px, py - 42, tr('mc.streakLost', { n: lost }), '#ff6f91');
        };
        // Cada 10 de racha: aviso grande en pantalla.
        const onMS = streak => {
          if (id !== 'moto') return;
          const t = s.add
            .text(240, 78, tr('mc.streak', { n: streak, x: dec(streakPts()) }), {
              ...F16,
              color: '#4fd6e8',
            })
            .setOrigin(0.5)
            .setDepth(12)
            .setShadow(0, 0, '#b36ad9', 8, false, true)
            .setScale(0.3);
          s.tweens.add({ targets: t, scale: 1, duration: 350, ease: 'Back.out' });
          s.time.delayedCall(1100, () =>
            s.tweens.add({ targets: t, alpha: 0, y: 60, duration: 300, onComplete: () => t.destroy() }),
          );
        };
        const onMLap = (lp, v, clean) => {
          if (id !== 'moto') return;
          const t = s.add
            .text(240, 120, clean ? tr('mc.cleanLap') : tr('mc.lapDone', { n: lp }), {
              ...F16,
              color: clean ? '#f2c14e' : '#6fd46a',
            })
            .setOrigin(0.5)
            .setDepth(12)
            .setShadow(0, 0, '#ff6f91', 8, false, true)
            .setScale(0.3);
          const t2 = s.add
            .text(240, 142, tr('mc.plusPts', { v: fmt(v) }) + (clean ? tr('mc.plus5') : ''), {
              ...FONT,
              color: '#ffffff',
            })
            .setOrigin(0.5)
            .setDepth(12);
          s.tweens.add({ targets: t, scale: 1.1, duration: 400, ease: 'Back.out' });
          s.time.delayedCall(1600, () =>
            s.tweens.add({
              targets: [t, t2],
              alpha: 0,
              duration: 400,
              onComplete: () => {
                t.destroy();
                t2.destroy();
              },
            }),
          );
          if (clean) {
            s.cameras.main.flash(400, 255, 220, 120);
            for (let k = 0; k < 24; k++) {
              s.pe.setParticleTint(RCOL[k % 5]);
              s.pe.explode(4, 150 + Math.random() * 180, 50 + Math.random() * 180);
            }
          }
        };
        bus.on('mland', onML);
        bus.on('mstreak', onMS);
        bus.on('mcrash', onMC);
        bus.on('mlap', onMLap);
        s.events.once('shutdown', () => {
          bus.off('mland', onML);
          bus.off('mstreak', onMS);
          bus.off('mcrash', onMC);
          bus.off('mlap', onMLap);
          mKeys.l = mKeys.r = mKeys.g = 0;
        });
        const onRB = v => {
          if (id !== 'carretera') return;
          s.floatT(140 + 20 + WG.x * 40, 180, `+${fmt(v)} PTAS`, '#6fd46a');
        };
        const onRC = () => {
          if (id !== 'carretera') return;
          s.cameras.main.shake(250, 0.012);
          s.pe.setParticleTint(0xf29a3e);
          s.pe.explode(20, 160 + WG.x * 40, 200);
          s.floatT(160 + WG.x * 40, 170, tr('mc.crash'), '#ff6f91');
        };
        const onRCan = () => {
          if (id !== 'carretera') return;
          s.floatT(160 + WG.x * 40, 180, tr('mc.fuel'), '#6fd46a');
        };
        const onRT = (trm, v, clean) => {
          if (id !== 'carretera') return;
          const t = s.add
            .text(240, 120, clean ? tr('mc.cleanStage') : tr('mc.stageDone', { n: trm }), {
              ...F16,
              color: clean ? '#f2c14e' : '#6fd46a',
            })
            .setOrigin(0.5)
            .setDepth(12)
            .setShadow(0, 0, '#ff6f91', 8, false, true)
            .setScale(0.3);
          const t2 = s.add
            .text(240, 142, tr('mc.plusPts_r', { v: fmt(v) }) + (clean ? tr('mc.plus5') : ''), {
              ...FONT,
              color: '#ffffff',
            })
            .setOrigin(0.5)
            .setDepth(12);
          s.tweens.add({ targets: t, scale: 1.1, duration: 400, ease: 'Back.out' });
          s.time.delayedCall(1600, () =>
            s.tweens.add({
              targets: [t, t2],
              alpha: 0,
              duration: 400,
              onComplete: () => {
                t.destroy();
                t2.destroy();
              },
            }),
          );
          if (clean) {
            s.cameras.main.flash(400, 255, 220, 120);
            for (let k = 0; k < 24; k++) {
              s.pe.setParticleTint(RCOL[k % 5]);
              s.pe.explode(4, 150 + Math.random() * 180, 50 + Math.random() * 180);
            }
          }
        };
        bus.on('rbag', onRB);
        bus.on('rcrash', onRC);
        bus.on('rcan', onRCan);
        bus.on('rtramo', onRT);
        s.events.once('shutdown', () => {
          bus.off('rbag', onRB);
          bus.off('rcrash', onRC);
          bus.off('rcan', onRCan);
          bus.off('rtramo', onRT);
          WG.txT = null;
        });
        if (id === 'come') {
          s.mzI = s.add.image(145, 65, 'maze').setOrigin(0).setDepth(1);
          s.cP = s.add.image(0, 0, 'cocoA').setDepth(4);
          s.cB = Array.from({ length: 4 }, () => s.add.image(0, 0, 'botA').setDepth(4).setVisible(false));
          s.cF = s.add.image(0, 0, 'frutaS').setDepth(3).setVisible(false);
        }
        const cX = x => 145 + (x + 0.5) * 10,
          cY = y => 65 + (y + 0.5) * 10;
        const onBite = (x, y, v) => {
          if (id !== 'come') return;
          s.pe.setParticleTint(0x2a3cff);
          s.pe.explode(14, cX(x), cY(y));
          s.floatT(cX(x), cY(y), '+' + fmt(v), '#4fd6e8');
        };
        const onFruit = (x, y, v) => {
          if (id !== 'come') return;
          s.pe.setParticleTint(0xe8504a);
          s.pe.explode(18, cX(x), cY(y));
          s.floatT(cX(x), cY(y), tr('mc.fruit') + fmt(v), '#f2c14e');
        };
        const onPow = () => {
          if (id === 'come') s.cameras.main.flash(120, 120, 160, 255);
        };
        const onCHit = () => {
          if (id !== 'come') return;
          s.cameras.main.shake(220, 0.01);
          s.cameras.main.flash(150, 255, 80, 80);
        };
        const onLvl = (l, v, perfect) => {
          if (id !== 'come') return;
          const t = s.add
            .text(240, 130, perfect ? tr('mc.perfMaze') : tr('mc.mazeDone', { n: l }), {
              ...F16,
              color: perfect ? '#f2c14e' : '#6fd46a',
            })
            .setOrigin(0.5)
            .setDepth(12)
            .setShadow(0, 0, '#ff6f91', 8, false, true)
            .setScale(0.3);
          const t2 = s.add
            .text(240, 152, tr('mc.plusDots', { v: fmt(v) }) + (perfect ? tr('mc.plus5') : ''), {
              ...FONT,
              color: '#ffffff',
            })
            .setOrigin(0.5)
            .setDepth(12);
          s.tweens.add({ targets: t, scale: 1.1, duration: 400, ease: 'Back.out' });
          s.time.delayedCall(1800, () =>
            s.tweens.add({
              targets: [t, t2],
              alpha: 0,
              duration: 400,
              onComplete: () => {
                t.destroy();
                t2.destroy();
              },
            }),
          );
          if (perfect) {
            s.cameras.main.flash(500, 255, 220, 120);
            for (let k = 0; k < 30; k++) {
              s.pe.setParticleTint(BCOL[k % 4]);
              s.pe.explode(4, 150 + Math.random() * 180, 50 + Math.random() * 180);
            }
          }
        };
        bus.on('cbite', onBite);
        bus.on('cfruit', onFruit);
        bus.on('cpow', onPow);
        bus.on('chit', onCHit);
        bus.on('clevel', onLvl);
        s.events.once('shutdown', () => {
          bus.off('cbite', onBite);
          bus.off('cfruit', onFruit);
          bus.off('cpow', onPow);
          bus.off('chit', onCHit);
          bus.off('clevel', onLvl);
        });
        if (id === 'invasores') {
          s.ip = Array.from({ length: 40 }, () =>
            s.add.image(0, 0, 'al0a').setScale(1.4).setVisible(false).setDepth(3),
          );
          s.shipI = s.add.image(0, 0, 'shipS').setScale(1.6).setDepth(3);
          s.ufoI = s.add.image(0, 0, 'ufoS').setScale(1.4).setDepth(3).setVisible(false);
          s.drI = Array.from({ length: 4 }, () =>
            s.add.image(0, 0, 'droneS').setScale(1.4).setDepth(3).setVisible(false),
          );
        }
        let lsp = 0;
        const onSpark = (x, y) => {
          if (id !== 'invasores') return;
          const t = performance.now();
          if (t - lsp < 35) return;
          lsp = t;
          s.pe.setParticleTint(0xffffff);
          s.pe.explode(3, 140 + x * 2, 40 + y * 2);
        };
        bus.on('ispark', onSpark);
        s.events.once('shutdown', () => bus.off('ispark', onSpark));
        const onKill = (x, y, v, r) => {
          if (id !== 'invasores') return;
          const X = 140 + x * 2,
            Y = 40 + y * 2;
          s.pe.setParticleTint(ACOL[r % 5]);
          s.pe.explode(8, X, Y);
          if (r === 0) s.floatT(X, Y, '+' + fmt(v), '#ffffff');
        };
        const onUfo = (x, y, v) => {
          if (id !== 'invasores') return;
          const X = 140 + x * 2,
            Y = 40 + y * 2;
          s.pe.setParticleTint(0xf2c14e);
          s.pe.explode(30, X, Y);
          s.floatT(X, Y + 10, tr('mc.ufo') + fmt(v), '#f2c14e');
          s.cameras.main.shake(150, 0.005);
        };
        const onWave = (w, v) => {
          if (id !== 'invasores') return;
          const t = s.add
            .text(240, 130, tr('mc.waveDone', { n: w }), { ...F16, color: '#6fd46a' })
            .setOrigin(0.5)
            .setDepth(12)
            .setShadow(0, 0, '#3fc1b0', 8, false, true);
          s.floatT(240, 150, '+' + fmt(v), '#f2c14e');
          s.tweens.add({
            targets: t,
            alpha: 0,
            y: 110,
            delay: 900,
            duration: 600,
            onComplete: () => t.destroy(),
          });
        };
        const onHit = () => {
          if (id !== 'invasores') return;
          s.cameras.main.shake(220, 0.01);
          s.cameras.main.flash(150, 255, 80, 80);
          s.pe.setParticleTint(0x3fc1b0);
          s.pe.explode(20, 140 + V.ship.x * 2, 40 + 89 * 2);
        };
        const onKJ = (bi, kind, v, f) => {
          if (id !== 'bloques' || bi !== kSel) return;
          const clean = kind === 'clean';
          s.cameras.main.flash(clean ? 600 : 300, 255, 220, 120);
          s.cameras.main.shake(clean ? 450 : 250, clean ? 0.012 : 0.008);
          for (let k = 0; k < (clean ? 40 : 18); k++) {
            s.pe.setParticleTint(PCOL[k % 7]);
            s.pe.explode(4, 150 + Math.random() * 180, 50 + Math.random() * 180);
          }
          const t1 = s.add
            .text(240, 120, clean ? tr('mc.kClean') : tr('mc.kFour'), { ...F16, color: '#f2c14e' })
            .setOrigin(0.5)
            .setDepth(12)
            .setShadow(0, 0, '#ff6f91', 8, false, true)
            .setScale(0.2);
          const t2 = s.add
            .text(240, 146, tr('mc.plusTkF', { v: fmt(v), f }), { ...FONT, color: '#ffffff' })
            .setOrigin(0.5)
            .setDepth(12)
            .setAlpha(0);
          s.tweens.add({ targets: t1, scale: 1.3, duration: 450, ease: 'Back.out' });
          s.tweens.add({ targets: t2, alpha: 1, delay: 350, duration: 300 });
          s.time.delayedCall(clean ? 2600 : 1800, () =>
            s.tweens.add({
              targets: [t1, t2],
              alpha: 0,
              duration: 450,
              onComplete: () => {
                t1.destroy();
                t2.destroy();
              },
            }),
          );
          for (let k = 0; k < (clean ? 12 : 6); k++)
            s.time.delayedCall(k * 70, () => {
              const tk = s.add.image(322, 262, 'tique').setScale(2).setDepth(11);
              s.tweens.add({
                targets: tk,
                x: Phaser.Math.Between(150, 470),
                y: Phaser.Math.Between(-30, 60),
                angle: Phaser.Math.Between(-400, 400),
                duration: 900,
                ease: 'Cubic.out',
                onComplete: () => tk.destroy(),
              });
            });
        };
        bus.on('kjack', onKJ);
        s.events.once('shutdown', () => bus.off('kjack', onKJ));
        bus.on('ikill', onKill);
        bus.on('iufo', onUfo);
        bus.on('iwave', onWave);
        bus.on('ihit', onHit);
        s.events.once('shutdown', () => {
          bus.off('ikill', onKill);
          bus.off('iufo', onUfo);
          bus.off('iwave', onWave);
          bus.off('ihit', onHit);
          V.tx = null;
        });
        const sc = () => (id === 'serpiente' ? s.snakeGeo() : s.boardGeo());
        const onEat = (f, v, st) => {
          if (id !== 'serpiente') return;
          const q = s.snakeGeo(),
            cx = q.x + (f.x + 0.5) * q.c,
            cy = q.y + (f.y + 0.5) * q.c;
          s.pe.setParticleTint(f.g ? 0xf2c14e : 0xe8504a);
          s.pe.explode(f.g ? 24 : 10, cx, cy);
          s.floatT(
            cx,
            cy,
            '+' + fmt(v) + (st > 1 ? ' ×' + dec(1 + 0.1 * sl('streak') * Math.min(st, 10)) : ''),
            f.g || st > 1 ? '#f2c14e' : '#ffffff',
          );
        };
        const onCut = lv => {
          if (id !== 'serpiente') return;
          s.cameras.main.shake(120, 0.006);
          s.floatT(240, 70, lv ? tr('mc.cutLeft', { n: lv }) : tr('mc.cutNone'), '#6fd46a');
        };
        const onBadge = (mid, w) => {
          if (mid !== id) return;
          const t = s.add
            .text(240, 200, '+1 ' + w, { ...F16, color: '#3fc1b0' })
            .setOrigin(0.5)
            .setDepth(12)
            .setShadow(0, 0, '#3fc1b0', 8, false, true);
          s.tweens.add({
            targets: t,
            y: 170,
            alpha: 0,
            delay: 900,
            duration: 900,
            onComplete: () => t.destroy(),
          });
        };
        const onPick = (mid, bi) => {
          if (mid !== id || (mid === 'bloques' ? bi !== kSel : bi)) return;
          s.floatT(240, 90, tr('mc.plusToken'), '#f2c14e');
        };
        // Paquete de tiques del tablero de Uróboros: la cifra sale flotando y estalla en confeti rosa.
        const onTiq = (mid, v) => {
          if (mid !== id) return;
          s.floatT(240, 90, tr('mc.plusTiq', { v: fmt(v) }), '#ff6f91');
          s.pe.setParticleTint(0xff6f91);
          s.pe.explode(14, 240, 100);
        };
        const onJack = jt => {
          if (id !== 'serpiente') return;
          s.cameras.main.flash(500, 255, 220, 120);
          s.cameras.main.shake(400, 0.01);
          for (let k = 0; k < 40; k++) {
            s.pe.setParticleTint([0xf2c14e, 0xff6f91, 0x3fc1b0, 0x6fd46a, 0xb36ad9][k % 5]);
            s.pe.explode(4, 140 + Math.random() * 200, 40 + Math.random() * 200);
          }
          const t1 = s.add
            .text(240, 120, tr('mc.ouro'), { ...F16, color: '#f2c14e' })
            .setOrigin(0.5)
            .setDepth(12)
            .setShadow(0, 0, '#ff6f91', 8, false, true)
            .setScale(0.2);
          const t2 = s.add
            .text(240, 146, tr('mc.plusTkF', { v: fmt(jt), f: 10 }), { ...FONT, color: '#ffffff' })
            .setOrigin(0.5)
            .setDepth(12)
            .setAlpha(0);
          s.tweens.add({ targets: t1, scale: 1.4, duration: 500, ease: 'Back.out' });
          s.tweens.add({ targets: t2, alpha: 1, delay: 400, duration: 300 });
          s.time.delayedCall(2600, () =>
            s.tweens.add({
              targets: [t1, t2],
              alpha: 0,
              duration: 500,
              onComplete: () => {
                t1.destroy();
                t2.destroy();
              },
            }),
          );
          for (let k = 0; k < 12; k++)
            s.time.delayedCall(k * 70, () => {
              const tk = s.add.image(322, 262, 'tique').setScale(2).setDepth(11);
              s.tweens.add({
                targets: tk,
                x: Phaser.Math.Between(150, 470),
                y: Phaser.Math.Between(-30, 60),
                angle: Phaser.Math.Between(-400, 400),
                duration: 900,
                ease: 'Cubic.out',
                onComplete: () => tk.destroy(),
              });
            });
        };
        const onLines = (bi, rows, v) => {
          if (id !== 'bloques') return;
          if (bi !== kSel) return;
          const q = s.boardGeo();
          for (const r of rows) {
            const yy = q.y + r * q.c;
            const fl = s.add
              .rectangle(q.x, yy, q.w * q.c, q.c, 0xffffff)
              .setOrigin(0)
              .setDepth(7);
            s.tweens.add({ targets: fl, alpha: 0, duration: 350, onComplete: () => fl.destroy() });
            for (let k = 0; k < 4; k++) {
              s.pe.setParticleTint(PCOL[(Math.random() * 7) | 0]);
              s.pe.explode(6, q.x + Math.random() * q.w * q.c, yy + q.c / 2);
            }
          }
          s.floatT(
            240,
            q.y + rows[rows.length - 1] * q.c,
            (rows.length > 1 ? tr('mc.lines', { n: rows.length }) : '+') + fmt(v),
            '#f2c14e',
          );
          if (rows.length >= 3) s.cameras.main.shake(160, 0.006);
        };
        let lt = 0;
        const onTq = (mid, n) => {
          if (mid !== id) return;
          const t = performance.now();
          if (t - lt < 90) return;
          lt = t;
          const tk = s.add.image(322, 262, 'tique').setScale(2).setDepth(9);
          s.tweens.add({
            targets: tk,
            x: Phaser.Math.Between(380, 470),
            y: Phaser.Math.Between(-20, 30),
            angle: Phaser.Math.Between(-260, 260),
            duration: 800,
            ease: 'Cubic.out',
            onComplete: () => tk.destroy(),
          });
        };
        const onIns = mid => {
          if (mid !== id) return;
          const f = s.add.image(156, -10, 'ficha').setScale(3).setDepth(9);
          s.tweens.add({
            targets: f,
            y: 258,
            duration: 420,
            ease: 'Quad.in',
            onComplete: () => {
              f.destroy();
              s.pe.setParticleTint(0xf2c14e);
              s.pe.explode(10, 156, 256);
            },
          });
        };
        const onFree = mid => {
          if (mid === id) s.floatT(240, 60, tr('mc.free'), '#6fd46a');
        };
        // Cambio de tablero en Sagrada Familia: destello sobre el tablero grande y su número en medio.
        const onKSwitch = sel => {
          if (id !== 'bloques') return;
          const q = s.boardGeo(),
            bw = q.w * q.c,
            bh = q.h * q.c;
          // Si cambias rápido, el aviso anterior desaparece en vez de amontonarse.
          for (const o of [s.kswF, s.kswT])
            if (o) {
              s.tweens.killTweensOf(o);
              o.destroy();
            }
          const fl = (s.kswF = s.add.rectangle(q.x, q.y, bw, bh, 0xffffff, 0.35).setOrigin(0).setDepth(11));
          s.tweens.add({ targets: fl, alpha: 0, duration: 400, onComplete: () => fl.destroy() });
          const tx = (s.kswT = s.add
            .text(240, q.y + bh / 2, tr('mc.board', { n: sel + 1, m: boards.length }), {
              ...F16,
              color: '#f2c14e',
            })
            .setOrigin(0.5)
            .setDepth(13)
            .setShadow(0, 0, '#000000', 6, false, true)
            .setScale(0.4));
          s.tweens.add({ targets: tx, scale: 1, duration: 220, ease: 'Back.out' });
          s.tweens.add({
            targets: tx,
            alpha: 0,
            y: tx.y - 14,
            delay: 700,
            duration: 350,
            onComplete: () => tx.destroy(),
          });
        };
        bus.on('kswitch', onKSwitch);
        s.events.once('shutdown', () => bus.off('kswitch', onKSwitch));
        const onOver = (mid, bi) => {
          if (mid === id && (mid === 'bloques' ? bi === kSel : !bi)) s.cameras.main.shake(200, 0.008);
        };
        bus.on('eat', onEat);
        bus.on('cut', onCut);
        bus.on('badge', onBadge);
        bus.on('fichaPick', onPick);
        bus.on('tiqPick', onTiq);
        bus.on('jackpot', onJack);
        bus.on('lines', onLines);
        bus.on('tq', onTq);
        bus.on('insert', onIns);
        bus.on('free', onFree);
        bus.on('over', onOver);
        s.events.once('shutdown', () => {
          bus.off('eat', onEat);
          bus.off('cut', onCut);
          bus.off('badge', onBadge);
          bus.off('fichaPick', onPick);
          bus.off('tiqPick', onTiq);
          bus.off('jackpot', onJack);
          bus.off('lines', onLines);
          bus.off('tq', onTq);
          bus.off('insert', onIns);
          bus.off('free', onFree);
          bus.off('over', onOver);
        });
        // táctil
        if (id === 'moto') {
          const setM = p => {
            mKeys.l = mKeys.r = mKeys.g = 0;
            if (p.worldX < 140 || p.worldX > 340) return;
            if (!MX.playing) {
              if (p.isDown && !MX.playing) mInsert();
              return;
            }
            if (mAuto()) MO.autoOn = false;
            MX.paused = false;
            mKeys[p.worldX < 240 ? 'l' : 'r'] = 1;
          };
          s.input.on('pointerdown', setM);
          s.input.on('pointermove', p => {
            if (p.isDown) setM(p);
          });
          s.input.on('pointerup', () => {
            mKeys.l = mKeys.r = mKeys.g = 0;
          });
          return;
        }
        if (id === 'carretera') {
          const setR = p => {
            if (p.worldX < 150 || p.worldX > 330) return;
            if (!WG.playing) {
              rInsert();
              return;
            }
            if (rAuto()) RD.autoOn = false;
            WG.paused = false;
            WG.txT = Math.max(0.35, Math.min(3.65, (p.worldX - 160) / 40));
          };
          s.input.on('pointerdown', setR);
          s.input.on('pointermove', p => {
            if (p.isDown) setR(p);
          });
          s.input.on('pointerup', () => {
            WG.txT = null;
          });
          return;
        }
        if (id === 'invasores') {
          const setT = p => {
            if (p.worldX < 130 || p.worldX > 350) return;
            if (!V.playing) {
              iInsert();
              return;
            }
            if (iAuto()) I.autoOn = false;
            V.paused = false;
            V.tx = (p.worldX - 140) / 2;
          };
          s.input.on('pointerdown', setT);
          s.input.on('pointermove', p => {
            if (p.isDown) setT(p);
          });
          s.input.on('pointerup', () => {
            V.tx = null;
          });
          return;
        }
        let p0 = null;
        s.input.on('pointerdown', p => {
          p0 = [p.worldX, p.worldY];
        });
        s.input.on('pointerup', p => {
          if (!p0) return;
          const dx = p.worldX - p0[0],
            dy = p.worldY - p0[1],
            [p0x, p0y] = p0;
          p0 = null;
          const big = Math.max(Math.abs(dx), Math.abs(dy)) > 12;
          if (id === 'serpiente') {
            if (!big) {
              if (!G.playing) sInsert();
              return;
            }
            Math.abs(dx) > Math.abs(dy) ? sTurn(Math.sign(dx), 0) : sTurn(0, Math.sign(dy));
          } else if (id === 'come') {
            if (!big) {
              if (!Z.playing) cInsert();
              return;
            }
            cTurn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3);
          } else {
            // Tocar un tablero pequeño del panel derecho lo pone en grande.
            if (!big && boards.length > 1 && p0x > 382) {
              const i = boards.findIndex((_, k) => {
                const m = s.miniGeo(k);
                return p0x >= m.x - 3 && p0x <= m.x + m.w + 3 && p0y >= m.y - 3 && p0y <= m.y + m.h + 3;
              });
              if (i >= 0) kSwitch(0, i);
              return ui();
            }
            if (!big) return kAct('rot');
            Math.abs(dx) > Math.abs(dy) ? kAct(dx < 0 ? 'l' : 'r') : kAct(dy > 0 ? 'drop' : 'rot');
          }
          ui();
        });
      }
      floatT(x, y, t, col) {
        const s = this,
          tx = s.add
            .text(x, y, t, { ...FONT, color: col })
            .setOrigin(0.5)
            .setDepth(9)
            .setShadow(1, 1, '#000', 0);
        s.tweens.add({
          targets: tx,
          y: y - 22,
          alpha: 0,
          duration: 900,
          ease: 'Cubic.out',
          onComplete: () => tx.destroy(),
        });
      }
      snakeGeo() {
        const n = N(),
          c = Math.floor(200 / n),
          o = (200 - n * c) >> 1;
        return { x: 140 + o, y: 40 + o, c, n };
      }
      // Tableros pequeños del panel derecho (todos, también el que ves en grande), de dos en dos.
      miniGeo(i) {
        const bb = boards[i],
          cw = Math.max(1, Math.min(Math.floor(40 / bb.w), Math.floor(34 / bb.h)));
        return { x: 390 + (i % 2) * 42, y: 88 + ((i / 2) | 0) * 42, w: bb.w * cw, h: bb.h * cw };
      }
      boardGeo() {
        const b = kMain(),
          c = Math.floor(Math.min(200 / b.w, 200 / b.h));
        return { x: 240 - ((b.w * c) >> 1), y: 40 + ((200 - b.h * c) >> 1), c, w: b.w, h: b.h };
      }
      update(t) {
        const s = this,
          g = s.g;
        g.clear();
        g.fillStyle(0x060c08).fillRect(140, 40, 200, 200);
        let msg = '';
        if (s.id === 'carretera') {
          const q = drawRoad(g, 140, 40, 200, 200, t, false),
            auto = rAuto(),
            on = WG.playing || WG.flash > 0;
          s.rP
            .setVisible(on && !(WG.crashT > 0 && ((t / 80) | 0) % 2))
            .setPosition(q.rx + WG.x * q.lw, q.pyB - PL * q.sc)
            .setScale((q.lw * 0.55) / 8, (PL * q.sc) / 14);
          let k = 0;
          if (on)
            for (const c of WG.cars) {
              const sy = q.pyB - (c.y + c.len - WG.d) * q.sc;
              if (sy < 40 - c.len * q.sc || sy > 240) continue;
              const im = s.rC[k++];
              if (!im) break;
              im.setTexture(c.truck ? 'truckT' : 'carT')
                .setTint(RCOL[c.col])
                .setVisible(true)
                .setPosition(q.rx + c.x * q.lw, sy)
                .setScale((q.lw * 0.55) / 8, (c.len * q.sc) / (c.truck ? 19 : 13));
            }
          for (; k < s.rC.length; k++) s.rC[k].setVisible(false);
          k = 0;
          if (on)
            for (const it of WG.items) {
              const sy = q.pyB - (it.y - WG.d) * q.sc;
              if (sy < 46 || sy > 236) continue;
              const im = s.rI[k++];
              if (!im) break;
              im.setTexture(it.k === 'can' ? 'canS' : 'bagS')
                .setVisible(true)
                .setPosition(q.rx + it.x * q.lw, sy);
            }
          for (; k < s.rI.length; k++) s.rI[k].setVisible(false);
          if (on) {
            g.fillStyle(0x000000, 0.6).fillRect(146, 46, 60, 8);
            g.fillStyle(WG.fuel < 25 && ((t / 200) | 0) % 2 ? 0xe8504a : 0x6fd46a).fillRect(
              147,
              47,
              (58 * WG.fuel) / 100,
              6,
            );
          }
          msg =
            WG.flash > 0
              ? tr('mc.outFuel')
              : !WG.playing
                ? A.fichas < price('carretera')
                  ? auto
                    ? tr('mc.waits', { who: 'ÓSCAR' })
                    : tr('mc.need', { n: price('carretera') })
                  : ((t / 500) | 0) % 2
                    ? tr('mc.insert')
                    : ' '
                : !auto && WG.paused
                  ? tr('mc.paused')
                  : '';
          s.set(s.L, [
            [tr('pn.tramo'), WG.playing ? WG.tramo : '-'],
            [tr('pn.gasolina'), WG.playing ? Math.round(WG.fuel) + ' %' : '-'],
            [tr('pn.velocidad'), WG.playing ? Math.round(WG.v * 3.6) : '-', WG.playing ? tr('pn.kmh') : ''],
          ]);
          s.set(s.R, [
            [tr('pn.fichas'), fmt(A.fichas)],
            [tr('pn.tiques_s'), fmtR(rateOf('carretera'))],
          ]);
          s.emp.setVisible(!!A.hired.carretera);
          s.empT
            .setVisible(!!A.hired.carretera)
            .setText(tr(auto ? 'emp.drives' : 'emp.watches', { who: 'ÓSCAR' }));
        } else if (s.id === 'moto') {
          const q = drawMoto(g, 140, 40, 200, 200, t, false),
            auto = mAuto(),
            on = MX.playing || MX.flash > 0,
            bx = 140 + (MX.x - q.cx) * q.S,
            by = q.gy - MX.y * q.S;
          s.mB
            .setVisible(on && !(MX.flash > 0 && ((t / 120) | 0) % 2))
            .setPosition(bx, by)
            .setRotation(-MX.a);
          if (on && MX.air && !auto && MX.crashT <= 0) {
            const L = mLanding(),
              lx = 140 + (L.x - q.cx) * q.S,
              ly = q.gy - mH(L.x) * q.S,
              raw = MX.a - L.ga,
              d = Math.abs(raw - Math.round(raw / (2 * Math.PI)) * 2 * Math.PI) / D2R,
              ok = d <= mTol(ml_('susp')),
              c = Math.cos(L.ga) * 9,
              sn = Math.sin(L.ga) * 9;
            if (lx > 140 && lx < 340) {
              g.lineStyle(2, ok ? 0x6fd46a : 0xe8504a, 0.9).lineBetween(lx - c, ly + sn, lx + c, ly - sn);
              g.fillStyle(ok ? 0x6fd46a : 0xe8504a).fillRect(lx - 1, ly - 6, 2, 4);
            }
          }
          if (MX.playing)
            for (let i = 0; i < MX.lives; i++) {
              g.fillStyle(0x151515).fillRect(147 + i * 10, 47, 8, 7);
              g.fillStyle(0xf6ead8).fillRect(148 + i * 10, 47, 6, 5);
              g.fillStyle(0x4fd6e8).fillRect(152 + i * 10, 49, 3, 2);
            }
          msg =
            MX.flash > 0
              ? tr('mc.overRace')
              : !MX.playing
                ? A.fichas < price('moto')
                  ? auto
                    ? tr('mc.waits', { who: 'TONI' })
                    : tr('mc.need', { n: price('moto') })
                  : ((t / 500) | 0) % 2
                    ? tr('mc.insert')
                    : ' '
                : !auto && MX.paused
                  ? tr('mc.paused')
                  : '';
          s.set(s.L, [
            [tr('pn.vuelta'), MX.playing ? MX.lap : '-'],
            [tr('pn.cascos'), MX.playing ? Math.max(0, MX.lives) : '-'],
            [
              tr('pn.racha'),
              MX.playing ? MX.streak || 0 : '-',
              MX.playing ? '×' + streakPts().toFixed(1).replace('.', ',') : '',
            ],
          ]);
          s.set(s.R, [
            [tr('pn.fichas'), fmt(A.fichas)],
            [tr('pn.tiques_s'), fmtR(rateOf('moto'))],
          ]);
          s.emp.setVisible(!!A.hired.moto);
          s.empT.setVisible(!!A.hired.moto).setText(tr(auto ? 'emp.jumps' : 'emp.watches', { who: 'TONI' }));
        } else if (s.id === 'come') {
          g.fillStyle(0x0a0614).fillRect(140, 40, 200, 200);
          drawCome(g, 145, 65, 190, 150, t, false);
          const auto = cAuto(),
            on = Z.playing || Z.flash > 0;
          const p = cPos(Z.pl),
            open = Z.pl.moving && ((t / 110) | 0) % 2;
          s.cP
            .setTexture(open ? 'cocoA' : 'cocoB')
            .setPosition(145 + (p.x + 0.5) * 10, 65 + (p.y + 0.5) * 10)
            .setVisible(on && !(Z.inv > 0 && ((t / 90) | 0) % 2))
            .setFlipX(Z.pl.dir === 2);
          s.cB.forEach((im, i) => {
            const b = Z.bs[i];
            if (!on || !b) {
              im.setVisible(false);
              return;
            }
            const q = cPos(b);
            im.setVisible(true)
              .setTexture(b.scared ? 'botS' : ((t / 200) | 0) % 2 ? 'botA' : 'botB')
              .setPosition(145 + (q.x + 0.5) * 10, 65 + (q.y + 0.5) * 10)
              .setAlpha(b.wait > 0 ? 0.5 : 1);
            if (b.scared) im.setTint(Z.scaredT < 2000 && ((t / 150) | 0) % 2 ? 0xffffff : 0x2a3cff);
            else im.setTint(BCOL[b.i % 4]);
          });
          s.cF.setVisible(on && !!Z.fruit);
          if (Z.fruit)
            s.cF.setPosition(145 + (Z.fruit.x + 0.5) * 10, 65 + (Z.fruit.y + 0.5) * 10).setScale(1.3);
          msg =
            Z.flash > 0
              ? tr('mc.over')
              : !Z.playing
                ? A.fichas < price('come')
                  ? auto
                    ? tr('mc.waits', { who: 'MARTA' })
                    : tr('mc.need', { n: price('come') })
                  : ((t / 500) | 0) % 2
                    ? tr('mc.insert')
                    : ' '
                : !auto && Z.paused
                  ? tr('mc.paused')
                  : '';
          s.set(s.L, [
            [tr('pn.laberinto'), Z.playing ? Z.level : '-'],
            [tr('pn.vidas'), Z.playing ? Math.max(0, Z.lives) : '-'],
            [tr('pn.quedan'), Z.playing ? Z.left : '-', Z.playing ? tr('pn.dots') : ''],
          ]);
          s.set(s.R, [
            [tr('pn.fichas'), fmt(A.fichas)],
            [tr('pn.tiques_s'), fmtR(rateOf('come'))],
          ]);
          s.emp.setVisible(!!A.hired.come);
          s.empT.setVisible(!!A.hired.come).setText(tr(auto ? 'emp.plays' : 'emp.watches', { who: 'MARTA' }));
        } else if (s.id === 'invasores') {
          drawInv(g, 140, 40, 200, 200, t, false);
          const auto = iAuto(),
            fr = ((t / 400) | 0) % 2;
          const al = V.playing || V.flash > 0 ? V.aliens : [];
          let k = 0;
          for (const a of al) {
            if (!a.alive) continue;
            const p = aPos(a),
              im = s.ip[k++];
            if (!im) break;
            im.setTexture('al' + (a.r % 3) + (fr ? 'a' : 'b'))
              .setPosition(140 + p.x * 2, 40 + p.y * 2)
              .setVisible(true);
            if (a.hit > 0) im.setTintFill(0xffffff).setAlpha(1);
            else im.setTint(ACOL[a.r % 5]).setAlpha(0.45 + (0.55 * Math.max(0, a.hp)) / (a.mhp || 1));
          }
          for (; k < s.ip.length; k++) s.ip[k].setVisible(false);
          const on = V.playing || V.flash > 0;
          s.shipI
            .setPosition(140 + V.ship.x * 2, 40 + 90 * 2)
            .setVisible(on && !(V.inv > 0 && ((t / 90) | 0) % 2) && !(V.flash > 0 && ((t / 120) | 0) % 2));
          s.ufoI.setVisible(on && !!V.ufo);
          if (V.ufo) s.ufoI.setPosition(140 + V.ufo.x * 2, 40 + V.ufo.y * 2);
          s.drI.forEach((d, i) => {
            const vis = on && i < il('drones');
            d.setVisible(vis);
            if (vis)
              d.setPosition(
                140 + Math.max(2, Math.min(98, V.ship.x + (i % 2 ? 1 : -1) * (9 + 5 * (i >> 1)))) * 2,
                40 + 92 * 2,
              );
          });
          msg =
            V.flash > 0
              ? tr('mc.over')
              : !V.playing
                ? A.fichas < price('invasores')
                  ? auto
                    ? tr('mc.waits', { who: 'NURIA' })
                    : tr('mc.need', { n: price('invasores') })
                  : ((t / 500) | 0) % 2
                    ? tr('mc.insert')
                    : ' '
                : !auto && V.paused
                  ? tr('mc.paused')
                  : '';
          s.set(s.L, [
            [tr('pn.oleada'), V.playing ? V.wave : '-'],
            [tr('pn.vidas'), V.playing ? Math.max(0, V.lives) : '-'],
            (n =>
              V.playing ? [tr('pn.dureza'), n, tr(n > 1 ? 'pn.hits' : 'pn.hit')] : [tr('pn.dureza'), '-'])(
              Math.ceil((V.hp || 1) / (1 + il('dmg'))),
            ),
          ]);
          s.set(s.R, [
            [tr('pn.fichas'), fmt(A.fichas)],
            [tr('pn.tiques_s'), fmtR(rateOf('invasores'))],
          ]);
          s.emp.setVisible(!!A.hired.invasores);
          s.empT
            .setVisible(!!A.hired.invasores)
            .setText(tr(auto ? 'emp.plays' : 'emp.watches', { who: 'NURIA' }));
        } else if (s.id === 'serpiente') {
          drawSnake(g, 140, 40, 200, 200, t, false);
          const auto = sAuto();
          msg =
            G.flash > 0
              ? ''
              : !G.playing
                ? A.fichas < price('serpiente')
                  ? auto
                    ? tr('mc.waits', { who: 'LUCÍA' })
                    : tr('mc.noTokens')
                  : (G.died ? tr('mc.bit') : '') + (((t / 500) | 0) % 2 ? tr('mc.insert') : ' ')
                : !auto && G.paused
                  ? tr('mc.paused')
                  : '';
          s.set(s.L, [
            [tr('pn.largo'), G.snake.length],
            [tr('pn.record'), S.best],
            sl('lizard')
              ? [tr('pn.vidas'), G.playing ? G.lives : sl('lizard')]
              : sl('streak')
                ? [
                    tr('pn.racha'),
                    '×' + (1 + 0.1 * sl('streak') * Math.min(G.streak || 0, 10)).toFixed(1).replace('.', ','),
                  ]
                : [tr('pn.monedas'), fmt(S.coins)],
          ]);
          s.set(s.R, [
            [tr('pn.fichas'), fmt(A.fichas)],
            [tr('pn.tiques_s'), fmtR(rateOf('serpiente'))],
          ]);
          s.emp.setVisible(!!A.hired.serpiente);
          s.empT
            .setVisible(!!A.hired.serpiente)
            .setText(tr(auto ? 'emp.plays' : 'emp.watches', { who: 'LUCÍA' }));
        } else {
          const b = kMain(),
            q = s.boardGeo();
          drawBoard(g, b, q.x, q.y, q.w * q.c, q.h * q.c, !isAI(b), false, t);
          const auto = isAI(b);
          msg =
            b.flash > 0
              ? ''
              : !b.playing
                ? A.fichas < price('bloques')
                  ? auto
                    ? tr('mc.waits', { who: 'DANI' })
                    : tr('mc.noTokens')
                  : ((t / 500) | 0) % 2
                    ? tr('mc.insert2')
                    : ' '
                : !auto && kpaused
                  ? tr('mc.paused')
                  : '';
          s.set(s.L, [
            [tr('pn.siguiente'), ''],
            [tr('pn.partida'), fmt(b.score)],
            [tr('pn.record'), fmt(K.best)],
          ]);
          const nm = ROTS[b.next][0];
          nm.forEach((row, r) =>
            row.forEach((v, c) => {
              if (v) blk(g, 14 + c * 9, 64 + r * 9, 9, PCOL[b.next]);
            }),
          );
          // Panel derecho: tiques por segundo y, si hay varios tableros, todos en pequeño.
          // El que ves en grande va marcado; Q / R (LB / RB) o tocar uno pequeño cambia de tablero.
          const ex = boards.length > 1 ? boards : [];
          if (ex.length) {
            s.set(s.R, [
              [tr('pn.tiques_s'), fmtR(rateOf('bloques'))],
              ['', ''],
            ]);
            ex.forEach((bb, i) => {
              const m = s.miniGeo(i);
              drawBoard(g, bb, m.x, m.y, m.w, m.h, false, true, t);
              if (i === kSel) {
                g.lineStyle(1, 0xf2c14e, 0.6 + 0.4 * Math.sin(t / 150));
                g.strokeRect(m.x - 2, m.y - 2, m.w + 4, m.h + 4);
              }
            });
          } else
            s.set(s.R, [
              [tr('pn.fichas'), fmt(A.fichas)],
              [tr('pn.tiques_s'), fmtR(rateOf('bloques'))],
            ]);
          s.coinI.setVisible(!ex.length);
          s.emp.setVisible(kHired());
          s.empT.setVisible(kHired()).setText(tr(auto ? 'emp.plays' : 'emp.watches', { who: 'DANI' }));
        }
        s.ov.setText(msg);
        s.ovb.clear();
        if (msg.trim()) {
          const w = s.ov.width + 16,
            h = s.ov.height + 10;
          s.ovb.fillStyle(0x000000, 0.7).fillRect(240 - w / 2, 140 - h / 2, w, h);
        }
      }
      // Rellena los paneles laterales: [título, valor] o [título, valor, detalle]. El detalle (p. ej. «×1,7»)
      // va en letra pequeña a la derecha del valor, para que quepa en el panel.
      set(arr, vals) {
        arr.forEach((o, i) => {
          const [k, v, sub] = vals[i];
          o.k.setText(k);
          o.v.setText(String(v));
          if (!o.s) o.s = this.add.text(0, 0, '', { ...FONT, color: '#f2c14e' });
          o.s.setText(sub || '').setPosition(o.v.x + o.v.width + 4, o.v.y + 6);
        });
      }
    },
);
