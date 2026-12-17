# Servidor del nombre compartido (Cloudflare Worker)

Guarda el nombre que el último comprador le puso al salón, para que los jugadores nuevos lo vean en el neón. Funciona entero en el plan gratuito de Cloudflare: si algún día se pasara de los límites, las peticiones fallan y el juego vuelve a mostrar «Paco's Arcade». Nunca se cobra nada.

## Protecciones

- **Tiempo mínimo:** un nombre se queda puesto al menos `HOLD_MINUTES` minutos (60 por defecto).
- **Límite por persona:** cada persona (por IP) solo puede cambiarlo una vez cada `IP_HOURS` horas (24 por defecto). La IP no se guarda tal cual, solo un resumen cifrado que caduca solo.
- **Filtro de nombres:**
  - De 1 a 20 caracteres.
  - Solo letras, números y signos básicos.
  - Sin palabras de la lista negra: la del código más las que pongas en `BANNED`.
- **Historial:** se guardan los últimos 20 nombres, y puedes deshacer o borrar el nombre con tu clave de administrador.
- **Turnstile (opcional):** comprueba que quien pone el nombre es una persona.

## Puesta en marcha (una sola vez)

Necesitas Node.js y una cuenta gratuita de Cloudflare. Desde esta carpeta (`worker/`):

```bash
# 1. Entrar en tu cuenta de Cloudflare (abre el navegador)
npx wrangler login

# 2. Crear el almacenamiento. Copia el "id" que te devuelve y pégalo en wrangler.toml,
#    en la línea id = "PON_AQUI_EL_ID_DEL_KV"
npx wrangler kv namespace create ARCADE

# 3. Elegir tu clave de administrador (te la pedirá; invéntate una larga y guárdala)
npx wrangler secret put ADMIN_TOKEN

# 4. Publicar el Worker. Al final te dice su dirección, del estilo
#    https://pacos-arcade.TU-USUARIO.workers.dev
npx wrangler deploy
```

Por último, pon esa dirección en `js/online.js`, en `url: '...'`, y sube el juego a GitHub.

En `wrangler.toml`, `ALLOWED_ORIGIN` ya está puesto a `https://jpery.github.io`. Si quieres probar desde otra dirección, añádela separada por una coma.

## Turnstile (opcional, contra scripts)

1. En el panel de Cloudflare, entra en **Turnstile → Add widget**.
2. Ponle cualquier nombre y añade el dominio `jpery.github.io`.
3. Copia la **Site Key** en `js/online.js` (`turnstileSiteKey: '...'`).
4. Guarda la **Secret Key** en el Worker:

```bash
npx wrangler secret put TURNSTILE_SECRET
```

En cuanto el Worker tiene el secreto, exige la verificación para cambiar el nombre.

## Deshacer o borrar un nombre

```bash
# Volver al nombre anterior
curl -X POST -H "Authorization: Bearer TU_CLAVE" https://pacos-arcade.TU-USUARIO.workers.dev/admin/revert

# Dejar el salón sin nombre (se verá «Paco's Arcade»)
curl -X POST -H "Authorization: Bearer TU_CLAVE" https://pacos-arcade.TU-USUARIO.workers.dev/admin/clear
```

## Cambiar ajustes

Edita `[vars]` en `wrangler.toml` (minutos, horas o palabras prohibidas) y vuelve a ejecutar `npx wrangler deploy`.
