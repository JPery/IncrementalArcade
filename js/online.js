// Nombre compartido del salón: el último jugador que compró el salón le pone nombre, y los demás lo ven en el neón.
// Es opcional: con ONLINE.url vacío el juego funciona igual, sin conexión. El servidor está en worker/ (ver su README).
const ONLINE = {
  // Dirección del Worker de Cloudflare, por ejemplo 'https://pacos-arcade.tu-usuario.workers.dev'
  url: 'https://pacos-arcade.j-pery95.workers.dev',
  // Clave pública de Cloudflare Turnstile (opcional, para comprobar que quien pone el nombre es una persona)
  turnstileSiteKey: '0x4AAAAAAG0GMh__EAOZlrwv',
};

const SHARED_KEY = 'salon-nombre-compartido';
// sharedName: nombre que puso el último comprador; sharedSince: cuándo lo compró (ms desde 1970), 0 si no se sabe.
let sharedName = null,
  sharedSince = 0;
try {
  const c = JSON.parse(localStorage.getItem(SHARED_KEY) || 'null');
  if (c && typeof c === 'object') {
    sharedName = c.name || null;
    sharedSince = +c.since || 0;
  } else sharedName = c;
} catch (e) {}
function storeShared() {
  try {
    localStorage.setItem(SHARED_KEY, JSON.stringify({ name: sharedName, since: sharedSince }));
  } catch (e) {}
}

// Pide al servidor el nombre actual. Mientras tanto se usa el último conocido.
function loadSharedName() {
  if (!ONLINE.url) return;
  const ctl = new AbortController();
  setTimeout(() => ctl.abort(), 6000);
  fetch(ONLINE.url.replace(/\/$/, '') + '/name', { signal: ctl.signal })
    .then(r => r.json())
    .then(d => {
      sharedName = d && d.name ? String(d.name).slice(0, 20) : null;
      sharedSince = sharedName ? +d.since || 0 : 0;
      storeShared();
      bus.emit('sharedName', sharedName);
    })
    .catch(() => {});
}

// Envía el nombre que ha elegido el jugador. Devuelve { ok, error? }.
async function sendSharedName(name, token) {
  if (!ONLINE.url || !name) return { ok: false, skipped: true };
  try {
    const r = await fetch(ONLINE.url.replace(/\/$/, '') + '/name', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name, token }),
    });
    const d = await r.json();
    if (d.ok) {
      sharedName = d.name;
      sharedSince = +d.since || Date.now();
      storeShared();
    }
    return d;
  } catch (e) {
    return { ok: false, error: 'No se ha podido conectar con el servidor' };
  }
}

// Turnstile se carga solo si hay clave y solo cuando hace falta (al abrir el diálogo del nombre).
let turnstileLoading = null;
function loadTurnstile() {
  if (!ONLINE.turnstileSiteKey) return Promise.resolve(null);
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!turnstileLoading)
    turnstileLoading = new Promise(res => {
      const sc = document.createElement('script');
      sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      sc.onload = () => res(window.turnstile || null);
      sc.onerror = () => res(null);
      document.head.appendChild(sc);
    });
  return turnstileLoading;
}

// Duración legible en mayúsculas para los bocadillos: «3 DÍAS Y 2 HORAS», «40 MINUTOS»…
function fmtDur(ms) {
  const u = (n, s, p) => `${n} ${n === 1 ? s : p}`;
  const m = Math.floor(Math.max(0, ms) / 60000),
    d = Math.floor(m / 1440),
    h = Math.floor((m % 1440) / 60),
    mi = m % 60;
  if (d >= 365) {
    const y = Math.floor(d / 365),
      rd = d % 365;
    return u(y, 'AÑO', 'AÑOS') + (rd ? ' Y ' + u(rd, 'DÍA', 'DÍAS') : '');
  }
  if (d > 0) return u(d, 'DÍA', 'DÍAS') + (h ? ' Y ' + u(h, 'HORA', 'HORAS') : '');
  if (h > 0) return u(h, 'HORA', 'HORAS') + (mi ? ' Y ' + u(mi, 'MINUTO', 'MINUTOS') : '');
  if (mi > 0) return u(mi, 'MINUTO', 'MINUTOS');
  return 'UNOS SEGUNDOS';
}

// Lo primero que dice Don Paco al jubilarse: si se sabe cuándo ganó el último jugador, cuenta el tiempo desde entonces.
const retireLine = () =>
  sharedSince > 0
    ? `ME JUBILO DESPUÉS DE ${fmtDur(Date.now() - sharedSince)} DETRÁS DE ESE MOSTRADOR...`
    : 'CUARENTA AÑOS DETRÁS DE ESE MOSTRADOR...';

// Texto del neón para quien todavía no es dueño del salón.
const neonName = () => (sharedName ? sharedName : "Paco's Arcade").toUpperCase();
