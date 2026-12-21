// Dibujo de las pantallas de cada máquina, a tamaño grande (vista de la máquina) y en miniatura (cabinas del salón).
// dibujo compartido de pantallas
function drawSnake(g, x, y, w, h, t, mini) {
  const n = N(),
    c = mini ? Math.min(w, h) / n : Math.floor(Math.min(w, h) / n),
    ox = x + (w - n * c) / 2,
    oy = y + (h - n * c) / 2;
  if (!mini) {
    g.fillStyle(0x0b1610).fillRect(ox, oy, n * c, n * c);
    g.fillStyle(0x13261b);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) g.fillRect(ox + i * c + c / 2 - 1, oy + j * c + c / 2 - 1, 2, 2);
  }
  for (const f of G.fruits) {
    const fx = ox + f.x * c,
      fy = oy + f.y * c;
    if (f.c) {
      // Paquete de tiques: un tique rosa con muescas a los lados, que parpadea un poco para que se vea.
      const on = ((t / 180) | 0) % 2;
      if (mini) {
        g.fillStyle(0xff6f91).fillRect(fx, fy, Math.max(1, c), Math.max(1, c));
      } else {
        const x0 = fx + c * 0.04,
          y0 = fy + c * 0.22,
          w = c * 0.92,
          h = c * 0.56;
        g.fillStyle(on ? 0xff6f91 : 0xff8fab).fillRect(x0, y0, w, h);
        g.fillStyle(on ? 0xffd1dc : 0xffffff).fillRect(x0 + w * 0.2, y0 + h * 0.22, w * 0.6, h * 0.56);
        g.fillStyle(0x0b1610)
          .fillRect(x0, y0 + h * 0.35, w * 0.1, h * 0.3)
          .fillRect(x0 + w * 0.9, y0 + h * 0.35, w * 0.1, h * 0.3);
      }
    } else if (f.g) {
      if (!mini || ((t / 200) | 0) % 2) {
        g.fillStyle(((t / 150) | 0) % 2 ? 0xf2c14e : 0xffe9a0);
        g.fillTriangle(fx + c / 2, fy, fx + c, fy + c / 2, fx + c / 2, fy + c);
        g.fillTriangle(fx + c / 2, fy, fx, fy + c / 2, fx + c / 2, fy + c);
      }
    } else if (mini) {
      g.fillStyle(0xe8504a).fillRect(fx, fy, Math.max(1, c), Math.max(1, c));
    } else {
      g.fillStyle(0xe8504a).fillCircle(fx + c / 2, fy + c * 0.56, c * 0.38);
      g.fillStyle(0xff9a8a).fillRect(fx + c * 0.3, fy + c * 0.36, c * 0.14, c * 0.14);
      g.fillStyle(0x6fd46a).fillRect(fx + c * 0.5, fy + c * 0.06, c * 0.3, c * 0.16);
      g.fillStyle(0x6d3a1a).fillRect(fx + c * 0.46, fy + c * 0.08, c * 0.08, c * 0.22);
    }
  }
  const dead = G.flash > 0,
    sn = dead ? G.dead : G.snake;
  if (dead && ((G.flash / 110) | 0) % 2) return;
  const L = sn.length;
  sn.forEach((p, i) => {
    const k = i / Math.max(1, L - 1),
      col = dead
        ? 0xe8504a
        : Phaser.Display.Color.GetColor(
            (157 - (157 - 63) * k) | 0,
            (240 - (240 - 154) * k) | 0,
            (106 - (106 - 58) * k) | 0,
          ),
      px = ox + p.x * c,
      py = oy + p.y * c;
    if (mini) g.fillStyle(col).fillRect(px, py, Math.max(1, c), Math.max(1, c));
    else {
      g.fillStyle(col).fillRect(px + 1, py + 1, c - 2, c - 2);
      g.fillStyle(shade(col, 0.35)).fillRect(px + 1, py + 1, c - 2, 2);
    }
  });
  if (!mini && !dead) {
    const hd = G.snake[0],
      d = G.dir,
      e = Math.max(2, c * 0.18),
      cx = ox + hd.x * c + c / 2,
      cy = oy + hd.y * c + c / 2,
      px = -d.y,
      py = d.x;
    g.fillStyle(0x0b1610);
    [1, -1].forEach(s =>
      g.fillRect(
        cx + d.x * c * 0.15 + px * s * c * 0.22 - e / 2,
        cy + d.y * c * 0.15 + py * s * c * 0.22 - e / 2,
        e,
        e,
      ),
    );
  }
}
const RCOL = [0x4fd6e8, 0x6fd46a, 0xf2d14e, 0xb36ad9, 0xf6ead8];
const RPX = 4;
function drawRoad(g, x, y, w, h, t, mini) {
  const lw = (w * 0.8) / 4,
    rx = x + w * 0.1,
    pyB = y + h * 0.8,
    sc = (h / 200) * RPX;
  g.fillStyle(0x2f6b2f).fillRect(x, y, w, h);
  g.fillStyle(0x3d3d44).fillRect(rx, y, lw * 4, h);
  g.fillStyle(0xf6ead8);
  g.fillRect(rx, y, Math.max(1, w * 0.01), h);
  g.fillRect(rx + lw * 4 - Math.max(1, w * 0.01), y, Math.max(1, w * 0.01), h);
  const d = WG.d || 0,
    off = (d * sc) % ((30 * h) / 200);
  if (!mini) {
    const st = (30 * h) / 200,
      dl = (14 * h) / 200;
    for (let L = 1; L < 4; L++)
      for (let yy = off - st; yy < h; yy += st) {
        const a = Math.max(0, yy),
          b = Math.min(h, yy + dl);
        if (b > a) g.fillRect(rx + L * lw - 1, y + a, 2, b - a);
      }
  }
  if (!mini) {
    for (let k = Math.floor((d - 20) / 9); k < Math.floor((d + 70) / 9); k++) {
      const sy = pyB - (k * 9 - d) * sc;
      if (sy < y + 7 || sy > y + h - 7) continue;
      const side = (k * 7919) % 2,
        tx = side ? x + w * 0.05 : x + w * 0.95;
      g.fillStyle(0x1f4d1f).fillCircle(tx, sy, 6);
      g.fillStyle(0x4f9a3f).fillCircle(tx - 1, sy - 1, 4);
    }
  }
  if (mini && (WG.playing || WG.flash > 0)) {
    for (const c of WG.cars) {
      const sy = pyB - (c.y + c.len - d) * sc;
      if (sy < y - 8 || sy > y + h) continue;
      g.fillStyle(RCOL[c.col]).fillRect(rx + (c.x - 0.3) * lw, sy, lw * 0.6, Math.max(1, c.len * sc));
    }
    g.fillStyle(0x00665e).fillRect(rx + (WG.x - 0.3) * lw, pyB - PL * sc, lw * 0.6, PL * sc);
  }
  return { rx, lw, pyB, sc };
}
function drawMoto(g, x, y, w, h, t, mini) {
  const S = mini ? w / 40 : 8,
    cx = (MX.x || 0) - (mini ? 10 : 7),
    gy = y + h * (mini ? 0.86 : 0.84),
    on = MX.playing || MX.flash > 0;
  [0x2a3f8a, 0x3f5aa8, 0x5f7fc4, 0x8fb0dc].forEach((c, i) =>
    g.fillStyle(c).fillRect(x, y + i * h * 0.16, w, h * 0.16 + 1),
  );
  g.fillStyle(0xb8d4ea).fillRect(x, y + h * 0.64, w, h * 0.36);
  const st = mini ? 2 : 4;
  if (!mini) {
    const o = cx * S * 0.25;
    g.fillStyle(0x7a6ab4);
    for (let px = 0; px < w; px += st) {
      const hh = 22 + 10 * Math.sin((px + o) * 0.03) + 6 * Math.sin((px + o) * 0.071);
      g.fillRect(x + px, gy - 34 - hh, st, hh + 34);
    }
    const o2 = cx * S * 0.6;
    g.fillStyle(0x5a8a4a);
    for (let px = 0; px < w; px += st) {
      const hh = 10 + 5 * Math.sin((px + o2) * 0.05);
      g.fillRect(x + px, gy - 14 - hh, st, hh + 14);
    }
    g.fillStyle(0xf6ead8);
    for (let k = Math.floor(cx / 4); k <= Math.floor((cx + w / S) / 4); k++) {
      const px = (k * 4 - cx) * S;
      if (px >= 0 && px < w - 1) g.fillRect(x + px, gy - 22, 1, 7);
    }
    g.fillRect(x, gy - 21, w, 1);
  }
  for (let px = 0; px < w; px += st) {
    const wx = cx + px / S,
      hg = on ? mH(wx) : 0,
      top = Math.round(gy - hg * S);
    g.fillStyle(0x8a5a34).fillRect(x + px, top, st, y + h - top);
    g.fillStyle(0xc08a50).fillRect(x + px, top, st, mini ? 1 : 2);
  }
  if (!mini && on) {
    for (let k = Math.max(1, Math.floor(cx / 1000)); k <= Math.floor((cx + w / S) / 1000) + 1; k++) {
      const px = (k * 1000 - cx) * S;
      if (px < 0 || px > w - 8) continue;
      const by = gy - mH(k * 1000) * S;
      g.fillStyle(0xf6ead8).fillRect(x + px, by - 30, 2, 30);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3; j++) {
          g.fillStyle((i + j) % 2 ? 0x151515 : 0xffffff).fillRect(x + px + 2 + i * 3, by - 30 + j * 3, 3, 3);
        }
    }
  }
  if (mini && on) {
    g.fillStyle(0xf2c14e).fillRect(x + (MX.x - cx) * S - 1, gy - MX.y * S - 3, 3, 3);
  }
  return { S, cx, gy };
}
const BCOL = [0xe8504a, 0xf29a3e, 0x6fd46a, 0xf2d14e];
function drawCome(g, x, y, w, h, t, mini) {
  const ts = Math.min(w / MW, h / MH),
    ox = x + (w - ts * MW) / 2,
    oy = y + (h - ts * MH) / 2;
  g.fillStyle(0x0a0614).fillRect(x, y, w, h);
  if (mini) {
    g.fillStyle(0x6a3fb0);
    for (let yy = 0; yy < MH; yy++)
      for (let xx = 0; xx < MW; xx++) if (MZ[yy][xx] === '#') g.fillRect(ox + xx * ts, oy + yy * ts, ts, ts);
  }
  if (!Z.playing && !(Z.flash > 0)) return { ts, ox, oy };
  for (let yy = 0; yy < MH; yy++)
    for (let xx = 0; xx < MW; xx++) {
      const v = Z.dots[yy * MW + xx];
      if (!v) continue;
      const cx = ox + (xx + 0.5) * ts,
        cy = oy + (yy + 0.5) * ts;
      if (v === 2) {
        if (mini || ((t / 220) | 0) % 2) {
          g.fillStyle(0xf2c14e).fillCircle(cx, cy, mini ? ts * 0.45 : ts * 0.38);
        }
      } else {
        g.fillStyle(0xffe0b0);
        mini ? g.fillRect(cx - 0.5, cy - 0.5, 1, 1) : g.fillRect(cx - 1.5, cy - 1.5, 3, 3);
      }
    }
  if (mini) {
    const p = cPos(Z.pl);
    g.fillStyle(0xff8fb1).fillRect(ox + p.x * ts, oy + p.y * ts, ts, ts);
    for (const b of Z.bs) {
      const q = cPos(b);
      g.fillStyle(b.scared ? 0x2a3cff : BCOL[b.i % 4]).fillRect(ox + q.x * ts, oy + q.y * ts, ts, ts);
    }
    if (Z.fruit) {
      g.fillStyle(0xe8504a).fillRect(ox + Z.fruit.x * ts, oy + Z.fruit.y * ts, ts, ts);
    }
  }
  return { ts, ox, oy };
}
const ACOL = [0xff6f91, 0xf2c14e, 0x6fd46a, 0x4fd6e8, 0xb36ad9];
function drawInv(g, x, y, w, h, t, mini) {
  const X = u => x + (u * w) / 100,
    Y = u => y + (u * h) / 100,
    k = w / 100;
  g.fillStyle(0x060a14).fillRect(x, y, w, h);
  if (!mini) {
    for (let i = 0; i < 40; i++) {
      const sx = (i * 37.7) % 100,
        sy = (i * 61.3 + (t / 120) * (1 + (i % 3))) % 100;
      g.fillStyle(i % 5 ? 0x2a3350 : 0x8fa0d0, 1).fillRect(X(sx), Y(sy), 1, 1);
    }
  }
  if (!V.playing && !(V.flash > 0)) return;
  for (const b of V.bunk)
    if (b.hp > 0) {
      g.fillStyle(0x3fc1b0, 0.25 + (b.hp / 8) * 0.75);
      g.fillRect(X(b.x - 5), Y(76), 10 * k, (3.5 * h) / 100);
      g.fillRect(X(b.x - 4), Y(75), 8 * k, (1 * h) / 100);
    }
  g.fillStyle(0xffe08a);
  for (const b of V.pb)
    g.fillRect(
      X(b.x) - (b.dr ? 0.5 : 1) * Math.max(1, k * 0.6),
      Y(b.y),
      Math.max(1, (b.dr ? 0.6 : 1.2) * k),
      Math.max(2, (2.4 * h) / 100),
    );
  g.fillStyle(0xff6f91);
  for (const b of V.ab) {
    g.fillRect(X(b.x) - Math.max(0.5, k * 0.5), Y(b.y), Math.max(1, k), Math.max(2, (2.2 * h) / 100));
  }
  if (mini) {
    for (const a of V.aliens)
      if (a.alive) {
        const p = aPos(a);
        g.fillStyle(ACOL[a.r % 5]).fillRect(
          X(p.x - 2.5),
          Y(p.y - 2),
          Math.max(1, 5 * k),
          Math.max(1, (4 * h) / 100),
        );
      }
    if (V.ufo) {
      g.fillStyle(0xe8504a).fillRect(X(V.ufo.x - 4), Y(V.ufo.y - 1.5), 8 * k, (3 * h) / 100);
    }
    if (!(V.inv > 0 && ((t / 100) | 0) % 2)) {
      g.fillStyle(0x3fc1b0).fillRect(X(V.ship.x - 3), Y(88), 6 * k, (3 * h) / 100);
    }
  }
}
function blk(g, x, y, c, col) {
  g.fillStyle(shade(col, -0.35)).fillRect(x, y, c, c);
  g.fillStyle(col).fillRect(x, y, c - Math.max(1, c / 6), c - Math.max(1, c / 6));
  if (c > 4) {
    g.fillStyle(shade(col, 0.4)).fillRect(x + 1, y + 1, c - 3, Math.max(1, (c / 6) | 0));
  }
}
function drawBoard(g, b, x, y, w, h, ghost, mini, t) {
  if (!b) return;
  const c = Math.min(w / b.w, h / b.h),
    ox = x + (w - b.w * c) / 2,
    oy = y + (h - b.h * c) / 2;
  g.fillStyle(0x0a0d18).fillRect(ox, oy, b.w * c, b.h * c);
  if (!mini) {
    g.fillStyle(0x141a2e);
    for (let i = 1; i < b.w; i++) g.fillRect(ox + i * c, oy, 1, b.h * c);
  }
  const blink = b.flash > 0 && ((b.flash / 120) | 0) % 2;
  if (!blink)
    for (let r = 0; r < b.h; r++)
      for (let q = 0; q < b.w; q++) {
        const v = b.g[r * b.w + q];
        if (v) {
          const col = b.flash > 0 ? 0x777777 : PCOL[v - 1];
          mini
            ? g.fillStyle(col).fillRect(ox + q * c, oy + r * c, Math.max(1, c - 0.3), Math.max(1, c - 0.3))
            : blk(g, ox + q * c, oy + r * c, c, col);
        }
      }
  const cu = b.cur;
  if (!cu) return;
  if (ghost) {
    const gy = landY(b, cu.m, cu.x, cu.y);
    g.lineStyle(1, PCOL[cu.t], 0.6);
    cu.m.forEach((row, r) =>
      row.forEach((v, q) => {
        if (v) g.strokeRect(ox + (cu.x + q) * c + 1.5, oy + (gy + r) * c + 1.5, c - 3, c - 3);
      }),
    );
  }
  cu.m.forEach((row, r) =>
    row.forEach((v, q) => {
      if (v && cu.y + r >= 0) {
        const px = ox + (cu.x + q) * c,
          py = oy + (cu.y + r) * c;
        mini
          ? g.fillStyle(PCOL[cu.t]).fillRect(px, py, Math.max(1, c - 0.3), Math.max(1, c - 0.3))
          : blk(g, px, py, c, PCOL[cu.t]);
      }
    }),
  );
}
