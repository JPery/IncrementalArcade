// Idiomas. Cada idioma es un fichero en js/lang/ (es.js, en.js…) que añade sus textos a LANGS.
// En el código, los textos se piden con tr('clave') o tr('clave', { n: 5 }):
//   - un texto puede llevar huecos {n}, {name}… que se rellenan con lo que se pasa;
//   - o ser una función (p => …) cuando la gramática lo pide (plurales, frases que cambian).
// Si a un idioma le falta una clave, se usa la española. Para añadir un idioma:
//   1. copia js/lang/en.js como js/lang/xx.js y traduce los textos;
//   2. añade 'xx' a LANG_LIST y su nombre a LANG_NAMES;
//   3. carga el fichero en index.html (y en sim/sim.js), junto a los demás.
// ================= idiomas =================
const LANGS = {};
const LANG_LIST = ['es', 'en'];
const LANG_NAMES = { es: 'Español', en: 'English' };
const LANG_KEY = 'salon-idioma';
// Idioma: el elegido en Ajustes; si no, el del navegador; si no lo tenemos, español.
const LANG = (() => {
  try {
    const s = localStorage.getItem(LANG_KEY);
    if (LANG_LIST.includes(s)) return s;
  } catch (e) {}
  const nav = (typeof navigator !== 'undefined' && (navigator.languages || [navigator.language])) || [];
  for (const l of nav) {
    const c = String(l || '')
      .slice(0, 2)
      .toLowerCase();
    if (LANG_LIST.includes(c)) return c;
  }
  return 'es';
})();
function tr(k, p) {
  const L = LANGS[LANG] || {};
  let v = L[k] !== undefined ? L[k] : LANGS.es ? LANGS.es[k] : undefined;
  if (v === undefined) return k;
  // {owner} se rellena siempre solo, con el nombre del dueño del salón (ver OWNER).
  const P = Object.assign({ owner: ownerName() }, p);
  if (typeof v === 'function') v = v(P);
  if (v.indexOf('{') >= 0) v = v.replace(/\{(\w+)\}/g, (m, x) => (P[x] !== undefined ? P[x] : m));
  return v;
}
// Dueño del salón: Don Paco, salvo que la versión de escritorio (Steam) dé otro nombre (ver js/desktop.js).
// En los textos se escribe {owner}.
const OWNER = { name: null };
const ownerName = () => OWNER.name || 'Don Paco';
// Número con decimales en el formato del idioma (1,5 en español; 1.5 en inglés).
const dec = (x, n = 1) => x.toFixed(n).replace('.', tr('num.decimal'));
// Cambiar de idioma: se guarda y se recarga la página (la partida ya está guardada).
function setLang(l) {
  try {
    localStorage.setItem(LANG_KEY, l);
  } catch (e) {}
  if (typeof save === 'function') save();
  location.reload();
}
// Rellena los textos de la página: data-i18n (texto), data-i18n-html (con marcas), data-i18n-label (aria-label)
// y data-i18n-title (title).
function applyI18n(root) {
  root = root || document;
  document.documentElement.lang = LANG;
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = tr(el.dataset.i18n);
  for (const el of root.querySelectorAll('[data-i18n-html]')) el.innerHTML = tr(el.dataset.i18nHtml);
  for (const el of root.querySelectorAll('[data-i18n-label]'))
    el.setAttribute('aria-label', tr(el.dataset.i18nLabel));
  for (const el of root.querySelectorAll('[data-i18n-title]')) el.title = tr(el.dataset.i18nTitle);
}
