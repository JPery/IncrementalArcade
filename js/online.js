// Nombre compartido del salón: el último jugador que compró el salón le pone nombre, y los demás lo ven en el neón.
// Es opcional: con ONLINE.url vacío el juego funciona igual, sin conexión. El servidor está en worker/ (ver su README).
const ONLINE = {
  // Dirección del Worker de Cloudflare, por ejemplo 'https://pacos-arcade.tu-usuario.workers.dev'
  url: 'https://pacos-arcade.j-pery95.workers.dev',
  // Clave pública de Cloudflare Turnstile (opcional, para comprobar que quien pone el nombre es una persona)
  turnstileSiteKey: '',
};

const SHARED_KEY = 'salon-nombre-compartido';
let sharedName = null;
try {
  sharedName = JSON.parse(localStorage.getItem(SHARED_KEY) || 'null');
} catch (e) {}

// Pide al servidor el nombre actual. Mientras tanto se usa el último conocido.
function loadSharedName() {
  if (!ONLINE.url) return;
  const ctl = new AbortController();
  setTimeout(() => ctl.abort(), 6000);
  fetch(ONLINE.url.replace(/\/$/, '') + '/name', { signal: ctl.signal })
    .then(r => r.json())
    .then(d => {
      sharedName = d && d.name ? String(d.name).slice(0, 20) : null;
      try {
        localStorage.setItem(SHARED_KEY, JSON.stringify(sharedName));
      } catch (e) {}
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
      try {
        localStorage.setItem(SHARED_KEY, JSON.stringify(sharedName));
      } catch (e) {}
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

// Texto del neón para quien todavía no es dueño del salón.
const neonName = () => (sharedName ? sharedName : "Paco's Arcade").toUpperCase();
