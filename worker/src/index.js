// Worker de Cloudflare para Paco's Arcade: guarda el nombre que el último comprador le puso al salón.
//
// Rutas:
//   GET  /name          → { name, since }            nombre actual (o null) y desde cuándo está puesto
//   POST /name          → { name, token? }           cambia el nombre (con las protecciones de abajo)
//   POST /admin/revert  → (cabecera Authorization: Bearer ADMIN_TOKEN) vuelve al nombre anterior
//   POST /admin/clear   → (cabecera Authorization: Bearer ADMIN_TOKEN) borra el nombre
//
// Protecciones:
//   - Un nombre se queda puesto al menos HOLD_MINUTES minutos (por defecto 60).
//   - Cada persona (por IP) solo puede cambiarlo una vez cada IP_HOURS horas (por defecto 24).
//   - Nombres de 1 a 20 caracteres, solo letras, números y signos básicos, sin palabras de la lista negra.
//   - Si existe el secreto TURNSTILE_SECRET, exige el token de Cloudflare Turnstile.
//   - Se guarda un historial de los últimos 20 nombres para poder deshacer.
//
// Variables (wrangler.toml → [vars]): ALLOWED_ORIGIN, HOLD_MINUTES, IP_HOURS, BANNED (palabras separadas por comas)
// Secretos (npx wrangler secret put …): ADMIN_TOKEN (obligatorio para /admin), TURNSTILE_SECRET (opcional)
// KV: binding llamado ARCADE

const MAX_LEN = 20;
const ALLOWED_CHARS = /^[\p{L}\p{N} '’.!¡?¿&\-]+$/u;
const BASE_BANNED = [
  'puta',
  'puto',
  'mierda',
  'nazi',
  'polla',
  'coño',
  'gilipollas',
  'cabron',
  'cabrón',
  'fuck',
  'shit',
  'bitch',
];

const json = (data, status, cors) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', ...cors } });

function corsHeaders(env, request) {
  const origin = request.headers.get('origin') || '';
  const allowed = (env.ALLOWED_ORIGIN || '*').split(',').map(s => s.trim());
  const ok = allowed.includes('*') || allowed.includes(origin);
  return {
    'access-control-allow-origin': ok ? (allowed.includes('*') ? '*' : origin) : 'null',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type, authorization',
    vary: 'origin',
  };
}

// Normaliza para comparar con la lista negra: minúsculas, sin acentos ni separadores, con números típicos como letras.
function squash(s) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[0]/g, 'o')
    .replace(/[1!]/g, 'i')
    .replace(/[3]/g, 'e')
    .replace(/[4@]/g, 'a')
    .replace(/[5$]/g, 's')
    .replace(/[^a-zñ]/g, '');
}

export function checkName(raw, env = {}) {
  if (typeof raw !== 'string') return { error: 'Falta el nombre' };
  const name = raw.replace(/\s+/g, ' ').trim();
  if (!name) return { error: 'El nombre está vacío' };
  if ([...name].length > MAX_LEN) return { error: `Como mucho ${MAX_LEN} caracteres` };
  if (!ALLOWED_CHARS.test(name)) return { error: 'Solo letras, números y signos básicos' };
  const banned = BASE_BANNED.concat(
    (env.BANNED || '')
      .split(',')
      .map(w => w.trim())
      .filter(Boolean),
  );
  // Palabra por palabra (para no vetar «Computadora» por contener «puta»), y también el nombre entero junto.
  const words = name.split(/\s+/).map(squash).concat(squash(name));
  const bad = banned.map(squash).filter(Boolean);
  if (words.some(w => bad.some(b => w === b || w.startsWith(b))))
    return { error: 'Ese nombre no está permitido' };
  return { name };
}

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// Devuelve null si todo va bien, o la lista de códigos de error de Cloudflare (por ejemplo
// 'missing-input-response' si no llega el justificante, o 'invalid-input-secret' si el secreto está mal puesto).
async function verifyTurnstile(env, token, ip) {
  if (!env.TURNSTILE_SECRET) return null;
  if (!token) return ['missing-input-response'];
  const body = new FormData();
  body.append('secret', env.TURNSTILE_SECRET);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body,
  });
  const out = await r.json().catch(() => ({}));
  return out.success ? null : out['error-codes'] || ['unknown'];
}

async function readCurrent(env) {
  return (await env.ARCADE.get('current', 'json')) || { name: null, since: 0 };
}

async function setName(env, name, now) {
  const current = { name, since: now };
  const history = (await env.ARCADE.get('history', 'json')) || [];
  history.unshift(current);
  await env.ARCADE.put('history', JSON.stringify(history.slice(0, 20)));
  await env.ARCADE.put('current', JSON.stringify(current));
  return current;
}

export default {
  async fetch(request, env) {
    const cors = corsHeaders(env, request);
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    if (url.pathname === '/name' && request.method === 'GET') {
      const cur = await readCurrent(env);
      return json(cur, 200, { ...cors, 'cache-control': 'public, max-age=30' });
    }

    if (url.pathname === '/name' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const checked = checkName(body.name, env);
      if (checked.error) return json({ ok: false, error: checked.error }, 400, cors);

      const ip = request.headers.get('cf-connecting-ip') || '';
      const tsErr = await verifyTurnstile(env, body.token, ip);
      if (tsErr)
        return json(
          { ok: false, error: `No se ha podido comprobar que eres una persona (${tsErr.join(', ')})` },
          403,
          cors,
        );

      const now = Date.now();
      const holdMs = Number(env.HOLD_MINUTES || 60) * 60000;
      const cur = await readCurrent(env);
      if (cur.name && now - cur.since < holdMs) {
        const wait = Math.ceil((holdMs - (now - cur.since)) / 60000);
        return json(
          { ok: false, error: `El salón acaba de cambiar de nombre. Prueba en ${wait} min`, wait },
          429,
          cors,
        );
      }

      const ipHours = Number(env.IP_HOURS || 24);
      const ipKey = 'ip:' + (await sha256(ip + (env.ADMIN_TOKEN || '')));
      if (ip && (await env.ARCADE.get(ipKey)))
        return json(
          { ok: false, error: `Ya le pusiste nombre hace poco. Podrás volver a hacerlo en unas horas` },
          429,
          cors,
        );

      const saved = await setName(env, checked.name, now);
      if (ip) await env.ARCADE.put(ipKey, '1', { expirationTtl: Math.max(60, ipHours * 3600) });
      return json({ ok: true, ...saved }, 200, cors);
    }

    if (url.pathname.startsWith('/admin/') && request.method === 'POST') {
      const auth = request.headers.get('authorization') || '';
      if (!env.ADMIN_TOKEN || auth !== 'Bearer ' + env.ADMIN_TOKEN) return json({ ok: false }, 401, cors);
      const history = (await env.ARCADE.get('history', 'json')) || [];
      if (url.pathname === '/admin/revert') {
        history.shift();
        const prev = history[0] || { name: null, since: 0 };
        await env.ARCADE.put('history', JSON.stringify(history));
        await env.ARCADE.put('current', JSON.stringify(prev));
        return json({ ok: true, ...prev }, 200, cors);
      }
      if (url.pathname === '/admin/clear') {
        await env.ARCADE.put('current', JSON.stringify({ name: null, since: 0 }));
        return json({ ok: true }, 200, cors);
      }
    }

    return json({ ok: false, error: 'No encontrado' }, 404, cors);
  },
};
