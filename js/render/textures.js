// Texturas de Phaser generadas a partir de los sprites de texto y de dibujos en canvas (cabinas, salón, playa).
// ================= Phaser: texturas =================
function tex(sc, key, rows, pal, s = 1) {
  const h = rows.length,
    w = Math.max(...rows.map(r => r.length)),
    c = sc.textures.createCanvas(key, w * s, h * s),
    x = c.getContext();
  rows.forEach((r, y) =>
    [...r].forEach((ch, i) => {
      if (pal[ch]) {
        x.fillStyle = pal[ch];
        x.fillRect(i * s, y * s, s, s);
      }
    }),
  );
  c.refresh();
}
function canvasTex(sc, key, w, h, draw) {
  const c = sc.textures.createCanvas(key, w, h),
    x = c.getContext();
  const R = (col, a, b, ww, hh) => {
    x.fillStyle = col;
    x.fillRect(a, b, ww, hh);
  };
  draw(R, x);
  c.refresh();
}
function makeTextures(sc) {
  canvasTex(sc, 'maze', MW * 10, MH * 10, R => {
    for (let y = 0; y < MH; y++)
      for (let x = 0; x < MW; x++)
        if (MZ[y][x] === '#') {
          R('#3a1f6b', x * 10, y * 10, 10, 10);
          const o = (dx, dy) => !mzW(x + dx, y + dy);
          if (o(0, -1)) R('#9a6ae0', x * 10, y * 10, 10, 2);
          if (o(0, 1)) R('#9a6ae0', x * 10, y * 10 + 8, 10, 2);
          if (o(-1, 0)) R('#9a6ae0', x * 10, y * 10, 2, 10);
          if (o(1, 0)) R('#9a6ae0', x * 10 + 8, y * 10, 2, 10);
        }
  });
  for (const k of [
    'oso',
    'gigante',
    'hucha',
    'trebol',
    'gorra',
    'lata',
    'ficha',
    'tique',
    'paco',
    'lucia',
    'dani',
    'nuria',
    'al0a',
    'al0b',
    'al1a',
    'al1b',
    'al2a',
    'al2b',
    'shipS',
    'ufoS',
    'droneS',
    'marta',
    'cocoA',
    'cocoB',
    'botA',
    'botB',
    'botS',
    'frutaS',
    'oscar',
    'carP',
    'carT',
    'truckT',
    'canS',
    'bagS',
    'pacoV',
    'maleta',
    'llave',
    'gull',
    'upArrow',
    'toni',
    'bikeS',
  ])
    tex(sc, k, SPR[k].r, SPR[k].p);
  canvasTex(sc, 'px', 2, 2, R => R('#fff', 0, 0, 2, 2));
  canvasTex(sc, 'scan', 2, 3, R => R('rgba(0,0,0,.28)', 0, 2, 2, 1));
  // moqueta de salón recreativo
  canvasTex(sc, 'carpet', 48, 48, R => {
    R('#102a2e', 0, 0, 48, 48);
    const sh = [
      [
        '#f2c14e',
        [
          [3, 4],
          [4, 4],
          [4, 3],
          [30, 20],
          [31, 20],
          [31, 19],
          [14, 38],
          [15, 38],
          [15, 37],
        ],
      ],
      [
        '#ff6f91',
        [
          [20, 6],
          [21, 7],
          [22, 6],
          [23, 7],
          [38, 32],
          [39, 33],
          [40, 32],
          [41, 33],
          [6, 26],
          [7, 27],
          [8, 26],
        ],
      ],
      [
        '#3fc1b0',
        [
          [10, 14],
          [11, 14],
          [10, 15],
          [11, 15],
          [40, 8],
          [41, 8],
          [40, 9],
          [41, 9],
          [26, 42],
          [27, 42],
          [26, 43],
          [27, 43],
        ],
      ],
      [
        '#b36ad9',
        [
          [34, 44],
          [35, 43],
          [36, 44],
          [44, 22],
          [45, 21],
          [46, 22],
          [18, 26],
          [19, 25],
          [20, 26],
        ],
      ],
    ];
    for (const [c, ps] of sh) for (const [a, b] of ps) R(c, a, b, 1, 1);
  });
  // pared, techo, carteles y estanterías
  canvasTex(sc, 'room', 480, 190, R => {
    R('#2a1219', 0, 0, 480, 190);
    for (let x = 0; x < 480; x += 20) R('#321620', x, 12, 10, 110);
    R('#140a0d', 0, 0, 480, 12);
    R('#4b2418', 0, 120, 480, 4);
    R('#22100e', 0, 124, 480, 64);
    for (let x = 0; x < 480; x += 30) R('#2b1512', x, 128, 2, 58);
    R('#150a08', 0, 186, 480, 4);
    // carteles
    const post = (x, y, c1, c2) => {
      R('#0d0d0d', x, y, 30, 38);
      R(c1, x + 2, y + 2, 26, 34);
      R(c2, x + 5, y + 6, 20, 3);
      R(c2, x + 5, y + 12, 14, 3);
      R('#f6ead8', x + 5, y + 26, 20, 2);
      R('#f6ead8', x + 5, y + 30, 12, 2);
    };
    post(36, 40, '#3fc1b0', '#102a2e');
    post(260, 40, '#f2c14e', '#7a3d0c');
    R('#0d0d0d', 150, 44, 50, 30);
    R('#1c3a5a', 152, 46, 46, 26);
    for (let i = 0; i < 6; i++)
      R(
        ['#4fd6e8', '#f2d14e', '#b36ad9', '#6fd46a', '#e8504a', '#f29a3e'][i],
        156 + i * 7,
        58 - (i % 3) * 4,
        6,
        6,
      );
    // zona del mostrador
    R('#3a1c24', 350, 30, 130, 96);
    R('#5b3320', 354, 62, 124, 3);
    R('#5b3320', 354, 92, 124, 3);
    R('#5b3320', 354, 124, 124, 3);
  });
  // Trozos de pared para el margen de los lados (pantallas más anchas que 16:9). La derecha sigue la estantería.
  const wall = R => {
    R('#2a1219', 0, 0, 20, 190);
    R('#321620', 0, 12, 10, 110);
    R('#140a0d', 0, 0, 20, 12);
    R('#4b2418', 0, 120, 20, 4);
    R('#22100e', 0, 124, 20, 64);
    R('#2b1512', 0, 128, 2, 58);
    R('#150a08', 0, 186, 20, 4);
  };
  canvasTex(sc, 'wallL', 20, 190, wall);
  canvasTex(sc, 'wallR', 20, 190, R => {
    wall(R);
    R('#3a1c24', 0, 30, 20, 96);
    R('#5b3320', 0, 62, 20, 3);
    R('#5b3320', 0, 92, 20, 3);
    R('#5b3320', 0, 124, 20, 3);
  });
  canvasTex(sc, 'desk', 128, 48, R => {
    R('#7a4a2a', 0, 0, 128, 6);
    R('#a9c9c8', 2, 1, 124, 3);
    R('#5b3320', 0, 6, 128, 42);
    for (let x = 6; x < 128; x += 20) R('#4a2818', x, 10, 14, 34);
    R('#f2c14e', 0, 6, 128, 2);
  });
  // Logo de cada juego en el cartel de su máquina (coordenadas dentro de la textura de la cabina: 6–42 × 6–16).
  const logoArt = (R, id) => {
    if (id === 'serpiente') {
      R('#6fd46a', 9, 10, 14, 2);
      R('#6fd46a', 21, 8, 2, 4);
      R('#6fd46a', 21, 8, 10, 2);
      R('#e8504a', 36, 9, 3, 3);
    } else if (id === 'moto') {
      R('#5fa0e0', 8, 7, 32, 10);
      R('#8a5a34', 8, 13, 32, 4);
      R('#8a5a34', 12, 11, 6, 2);
      R('#8a5a34', 15, 9, 3, 2);
      R('#f2c14e', 25, 9, 6, 2);
      R('#151515', 24, 11, 2, 2);
      R('#151515', 30, 11, 2, 2);
      R('#a77ee0', 27, 7, 2, 2);
    } else if (id === 'carretera') {
      R('#444', 8, 7, 32, 10);
      R('#ffffff', 23, 8, 2, 2);
      R('#ffffff', 23, 12, 2, 2);
      R('#e8504a', 12, 9, 4, 6);
      R('#4fd6e8', 30, 8, 4, 6);
    } else if (id === 'come') {
      R('#ff8fb1', 9, 8, 7, 7);
      R('#ffffff', 10, 9, 2, 2);
      R('#ffffff', 13, 9, 2, 2);
      for (let x = 19; x < 38; x += 4) R('#f2c14e', x, 11, 2, 2);
    } else if (id === 'invasores') {
      for (const [x, c] of [
        [9, '#6fd46a'],
        [20, '#ff6f91'],
        [31, '#f2c14e'],
      ]) {
        R(c, x + 1, 8, 6, 2);
        R(c, x, 10, 8, 3);
        R('#2a0f14', x + 2, 10, 1, 1);
        R('#2a0f14', x + 5, 10, 1, 1);
        R(c, x, 13, 2, 1);
        R(c, x + 6, 13, 2, 1);
      }
    } else {
      R('#4fd6e8', 9, 9, 8, 3);
      R('#f2d14e', 19, 9, 6, 6);
      R('#b36ad9', 27, 12, 9, 3);
      R('#b36ad9', 30, 9, 3, 3);
    }
  };
  // máquinas
  for (const m of MA.filter(z => !z.soon)) {
    // El logo suelto, para el cartel grande de encima de la máquina (vista de la máquina en vertical).
    canvasTex(sc, 'logo-' + m.id, 36, 10, R0 => {
      const R = (c, x, y, w, h) => R0(c, x - 6, y - 6, w, h);
      R('#2a0f14', 6, 6, 36, 10);
      logoArt(R, m.id);
    });
    canvasTex(sc, 'cab-' + m.id, 48, 96, R => {
      R(m.d, 0, 4, 48, 92);
      R(m.c, 4, 4, 40, 92);
      R(m.l, 4, 4, 2, 92);
      R('#151515', 4, 4, 40, 14);
      R('#2a0f14', 6, 6, 36, 10);
      logoArt(R, m.id);
      R('#151515', 6, 20, 36, 32);
      R('#0b1610', 8, 22, 32, 28);
      R(m.d, 2, 54, 44, 10);
      R('#222', 4, 55, 40, 7);
      R('#151515', 12, 52, 2, 6);
      R('#e8504a', 11, 50, 4, 3);
      R('#f2c14e', 26, 57, 3, 3);
      R('#3fc1b0', 31, 57, 3, 3);
      R('#ff6f91', 36, 57, 3, 3);
      R('#151515', 16, 68, 16, 16);
      R('#333', 17, 69, 14, 14);
      R('#f2c14e', 20, 72, 2, 5);
      R('#f2c14e', 26, 72, 2, 5);
      R('#7a1a1a', 18, 79, 12, 2);
      R('#151515', 13, 88, 22, 3);
      R('#0d0d0d', 2, 93, 44, 3);
    });
  }
  canvasTex(sc, 'cab-off', 48, 96, R => {
    R('#2a2526', 0, 4, 48, 92);
    R('#3a3436', 4, 4, 40, 92);
    R('#151515', 6, 20, 36, 32);
    R('#0b0b0b', 8, 22, 32, 28);
    R('#151515', 4, 4, 40, 14);
    R('#222', 2, 54, 44, 10);
    R('#151515', 16, 68, 16, 16);
    R('#0d0d0d', 2, 93, 44, 3);
  });
  canvasTex(sc, 'postal', 18, 13, R => {
    R('#f6ead8', 0, 0, 18, 13);
    R('#f07a5a', 2, 2, 14, 5);
    R('#ffe9a0', 9, 4, 4, 3);
    R('#2a5a9a', 2, 7, 14, 2);
    R('#f0c88a', 2, 9, 14, 2);
    R('#2f8a4a', 3, 3, 2, 2);
    R('#7a4a2a', 4, 5, 1, 5);
  });
  canvasTex(sc, 'playa', 480, 270, R => {
    const sky = [
      '#2a1a4a',
      '#3e2260',
      '#5a2a72',
      '#86347a',
      '#b4447a',
      '#da5a72',
      '#f07a5a',
      '#f8a050',
      '#ffc870',
    ];
    sky.forEach((c, i) => R(c, 0, i * 16, 480, 16));
    R('#ffc870', 0, 144, 480, 4);
    for (let dy = -34; dy <= 0; dy++) {
      const w = Math.round(Math.sqrt(34 * 34 - dy * dy));
      if (dy > -16 && (dy + 40) % 5 === 0) continue;
      R(dy < -20 ? '#fff3c0' : '#ffe08a', 330 - w, 146 + dy, 2 * w, 1);
    }
    const sea = ['#4a3a8a', '#3e4a96', '#345aa0', '#2c66a6', '#2672aa'];
    sea.forEach((c, i) => R(c, 0, 146 + i * 11, 480, 11));
    for (let i = 0; i < 14; i++) {
      const w = 30 - i * 2;
      R(i % 2 ? '#ffd08a' : '#ffe9a0', 330 - w / 2 + ((i % 3) - 1) * 3, (149 + i * 3.6) | 0, w, 1);
    }
    R('#c89a6a', 0, 201, 480, 3);
    R('#f0c88a', 0, 204, 480, 66);
    for (let i = 0; i < 220; i++)
      R(i % 3 ? '#d8a86a' : '#fff0c8', (i * 97) % 480, 206 + ((i * 53) % 62), 1, 1);
    for (let i = 0; i < 16; i++) {
      const x = 78 + Math.round(Math.pow(i / 15, 1.6) * 24),
        y = 252 - i * 7;
      R('#7a4a2a', x, y, 9, 8);
      R('#5a3418', x, y + 6, 9, 2);
    }
    const fr = (x, y, dx, dy) => {
      for (let i = 0; i < 16; i++) {
        const t = i / 15;
        R(
          i % 2 ? '#2f8a4a' : '#3fae5a',
          Math.round(x + dx * i),
          Math.round(y + dy * i + t * t * 22),
          6 - Math.round(t * 4),
          4,
        );
      }
    };
    fr(104, 140, 3.2, -0.6);
    fr(104, 140, -3.2, -0.4);
    fr(104, 140, 2.2, -1.6);
    fr(104, 140, -2, -1.7);
    fr(104, 140, 0.4, -2);
    R('#5a3418', 100, 138, 10, 6);
    R('#e8e0d0', 398, 176, 2, 74);
    for (let y = 0; y < 18; y++) {
      const w = 4 + y * 2.4;
      for (let x = -w; x < w; x += 1) {
        R(((((x + w) / (2 * w)) * 6) | 0) % 2 ? '#f6ead8' : '#e8504a', (399 + x) | 0, 160 + y, 1, 1);
      }
    }
    R('#8a5a3a', 350, 236, 4, 16);
    R('#8a5a3a', 384, 240, 4, 12);
    R('#8a5a3a', 350, 236, 40, 3);
    for (let i = 0; i < 5; i++) R(i % 2 ? '#f6ead8' : '#4f7be8', 354 + i * 7, 229 + i * 2, 7, 8);
    R('#f6ead8', 0, 0, 480, 6);
    R('#f6ead8', 0, 264, 480, 6);
    R('#f6ead8', 0, 0, 6, 270);
    R('#f6ead8', 474, 0, 6, 270);
    R('#f6ead8', 412, 12, 54, 40);
    for (let x = 412; x < 466; x += 4) {
      R('#2a1a4a', x + 1, 12, 2, 1);
      R('#2a1a4a', x + 1, 51, 2, 1);
    }
    R('#3fc1b0', 417, 17, 44, 30);
    R('#ffe08a', 433, 24, 12, 12);
    R('#2a5a9a', 417, 38, 44, 9);
  });
  canvasTex(sc, 'tarp', 52, 98, R => {
    R('#4a443a', 4, 6, 44, 92);
    R('#5a5246', 6, 2, 40, 90);
    R('#5a5246', 2, 20, 48, 76);
    for (let x = 8; x < 48; x += 8) R('#3f392f', x, 22, 2, 74);
    R('#6b6255', 10, 4, 30, 4);
    R('#2a2622', 0, 94, 52, 4);
  });
}
