// Utilidades generales: atajos del DOM, formato de números, avisos (toast), bus de eventos y colores.
// ================= utilidades =================
const $ = id => document.getElementById(id);
const fmt = n => {
  n = Math.floor(n);
  if (n < 1e4) return n.toLocaleString('es-ES');
  const u = ['K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx'];
  let i = -1;
  while (n >= 1e3 && i < u.length - 1) {
    n /= 1e3;
    i++;
  }
  return n.toFixed(n < 10 ? 2 : n < 100 ? 1 : 0).replace('.', ',') + u[i];
};
let tt;
const toast = m => {
  const t = $('toast');
  t.textContent = m;
  t.classList.add('on');
  clearTimeout(tt);
  tt = setTimeout(() => t.classList.remove('on'), 3600);
};
const bus = {
  h: {},
  on(e, f) {
    (this.h[e] = this.h[e] || []).push(f);
  },
  off(e, f) {
    this.h[e] = (this.h[e] || []).filter(x => x !== f);
  },
  emit(e, ...a) {
    (this.h[e] || []).slice().forEach(f => f(...a));
  },
};
const hx = s => parseInt(s.slice(1), 16);
const shade = (c, f) => {
  let r = c >> 16,
    g = (c >> 8) & 255,
    b = c & 255;
  const m = v => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f))));
  return (m(r) << 16) | (m(g) << 8) | m(b);
};
