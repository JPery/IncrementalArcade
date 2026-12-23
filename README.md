# Paco's Arcade

Juego incremental en pixel art ambientado en un salón recreativo. Cada máquina es un minijuego incremental:

- Juegas partidas y ganas tiques, que cambias a Don Paco por premios.
- Con los tiques abres máquinas nuevas y contratas empleados que juegan por ti.
- El objetivo final (oculto) es comprarle el salón a Don Paco para que pueda jubilarse y ponerle tu propio nombre.

## Cómo se juega

Abre `index.html` en un navegador. No hace falta compilar nada, y también funciona abriendo el archivo directamente desde el disco.

- **Conexión:** hace falta internet, porque el motor (Phaser 3.80.1, licencia MIT) se carga desde cdnjs.
- **Guardado:** la partida se guarda en el `localStorage` del navegador, con la clave `salon-recreativo-v2`.
- **Pantalla:** el juego ocupa toda la ventana (F11 en el navegador para quitar también las barras) y los menús (premios, personal, máquinas, mejoras y ajustes) se abren en un panel lateral.
- **Controles:** ratón o pantalla táctil, teclado y mando (Xbox, PlayStation o Steam Deck). La lista completa está en Ajustes → Controles.

## Máquinas

| #   | Máquina         | Subtítulo               | Tiques | Empleado | Moneda    | Logro     |
| --- | --------------- | ----------------------- | ------ | -------- | --------- | --------- |
| 1   | Uróboros        | ¿Principio o final?     | ×1     | Lucía    | monedas   | escamas   |
| 2   | Sagrada Familia | La obra que nunca acaba | ×3     | Dani     | puntos    | cristales |
| 3   | Invaders        | Possibly from space     | ×10    | Nuria    | estrellas | medallas  |
| 4   | Comecocos       | Legalmente distinto     | ×30    | Marta    | cocos     | coronas   |
| 5   | 33 Racing       | Todo según el plan      | ×100   | Óscar    | pesetas   | copas     |
| 6   | 199 Freestyle   | A por el triple mortal  | ×300   | Toni     | puntos    | trofeos   |

En el código cada máquina conserva un identificador corto que no cambia (`serpiente`, `bloques`, `invasores`, `come`, `carretera`, `moto`). El nombre visible y el subtítulo de cada una están en los ficheros de idioma (`m.<id>.n` y `m.<id>.sub`, ver «Idiomas»).

- **Mejoras:** cada máquina tiene las suyas, todas con nivel máximo. Las de cada empleado solo aparecen cuando lo contratas.
- **Fichas:** tienen un tope que crece con las máquinas abiertas (5, 10, 20, 40, 75 y 100, en `FICHA_CAP`, `js/state.js`). Con el monedero lleno, la caja deja de soltar y lo que sobra se pierde.
- **Máquinas ocultas:** las que aún no puedes pagar aparecen como `???`.
- **Logros:** hay hasta 30 por máquina y nunca se pierden. Cada uno da +50 % de la moneda de esa máquina y +10 % de tiques.
- **Duración:** una partida simulada completa dura alrededor de hora y media.

## Estructura

```
index.html              estructura de la página (sin código)
css/style.css           todos los estilos
js/
  i18n.js               idiomas: tr('clave'), idioma elegido, textos fijos de la página
  lang/es.js, lang/en.js  los textos de cada idioma
  util.js               utilidades: DOM, formato de números, avisos, bus de eventos
  sprites.js            sprites en pixel art escritos como texto
  state.js              equilibrio (BAL), máquinas (MA), premios (PR) y estado global (A)
  machines/             lógica de cada máquina, sin nada de dibujo
    serpiente.js  bloques.js  invasores.js  comecocos.js  carretera.js  motocross.js  (por su identificador)
  loop.js               bucle que hace avanzar todas las máquinas
  render/
    textures.js         texturas de Phaser generadas a partir de los sprites
    draw.js             dibujo de las pantallas de cada máquina
  scenes/               escenas de Phaser
    common.js  boot.js  salon.js  machine.js  cine.js (el final)
  online.js             nombre compartido del salón (opcional, ver worker/)
  ui.js                 interfaz HTML: tiendas, premios, objetivos y botones de cada máquina
  input.js              navegación entre vistas y teclado de las máquinas
  hud.js                HUD, panel lateral con pestañas, ajustes y selección de máquinas en el salón
  gamepad.js            mando: traduce sus botones a las mismas acciones que el teclado
  audio.js              efectos y música chiptune con Web Audio
  desktop.js            puente con la versión de escritorio (Steam): en la web no hace nada
  save.js               guardado y arranque
  main.js               punto de entrada
sim/sim.js              simulador de balance en Node
worker/                 servidor opcional (Cloudflare Worker) para el nombre compartido
```

**Cómo están conectados los ficheros**

- Son scripts normales, no módulos, así que comparten las variables globales.
- `index.html` los carga en el orden de la lista y después Phaser.
- Las escenas se registran en `SCENES` y se crean al arrancar, cuando Phaser ya está disponible.

**Separación de la lógica**

- La lógica (`util` → `loop`) no depende de Phaser ni del DOM, salvo los avisos.
- Gracias a eso, el simulador la puede ejecutar en Node.

**Eventos**

- Los efectos visuales y los sonidos reaccionan a eventos del `bus`, por ejemplo `bus.emit('mland', …)` cuando aterriza la moto.
- Así, la lógica no sabe nada de cómo se pinta ni de cómo suena.

### Glosario de variables globales

| Nombre                             | Qué es                                                                                      |
| ---------------------------------- | ------------------------------------------------------------------------------------------- |
| `A`                                | Estado del jugador: fichas, tiques, premios, máquinas abiertas, empleados, nombre del salón |
| `BAL`                              | Todos los números de balance                                                                |
| `MA`, `PR`                         | Lista de máquinas y de premios                                                              |
| `S`, `G`                           | Serpiente: progreso guardado y partida en curso                                             |
| `K`, `boards`                      | Bloques: progreso y tableros                                                                |
| `I`, `V`                           | Invasores: progreso y partida                                                               |
| `C`, `Z`                           | Comecocos: progreso y partida                                                               |
| `RD`, `WG`                         | Carretera: progreso y partida                                                               |
| `MO`, `MX`                         | Motocross: progreso y partida                                                               |
| `UP`, `KU`, `IU`, `CU`, `RU`, `MU` | Mejoras de cada máquina, en ese orden                                                       |
| `earnT()`                          | Convierte lo que gana una máquina en tiques                                                 |
| `lvT()`, `presT()`                 | Multiplicadores de tiques por nivel de la partida y por logros                              |

Cada mejora se define con:

- `b`: el precio del primer nivel.
- `g`: cuánto se multiplica el precio en cada nivel.
- `max`: el nivel máximo.
- `d(l)`: el texto que se muestra en el nivel `l`.

## Idiomas

El juego está en español e inglés. Se elige en **Ajustes → Idioma**; la primera vez se usa el del navegador (y español si no es ninguno de los dos).

- **Dónde están los textos:** ningún texto visible está escrito en el código. Cada uno tiene una clave (`shop.max`, `mc.paused`, `m.come.n`…) y su texto está en `js/lang/es.js`, `js/lang/en.js`, etc.
- **En JavaScript:** `tr('clave')`, o `tr('clave', { n: 5 })` si el texto tiene huecos como `{n}`. Cuando la frase cambia con el número o el género, el texto es una función: `p => (p.n === 1 ? 'una vida' : p.n + ' vidas')`.
- **En el HTML:** los textos fijos llevan `data-i18n="clave"` (texto), `data-i18n-html` (texto con marcas como `<b>`), `data-i18n-label` (`aria-label`) o `data-i18n-title` (`title`).
- **Números:** `fmt` y `dec` usan el formato del idioma (`num.locale` y `num.decimal`): 1.234,5 en español, 1,234.5 en inglés.
- **Si falta una clave** en un idioma, se usa el texto en español; si tampoco está, se ve la clave tal cual, para que se note.

### Añadir un idioma

1. Copia `js/lang/en.js` como `js/lang/xx.js` (`xx` es el código del idioma: `fr`, `pt`, `it`…), cambia `LANGS.en` por `LANGS.xx` y traduce los textos.
2. En `js/i18n.js`, añade `'xx'` a `LANG_LIST` y su nombre a `LANG_NAMES` (escrito en ese idioma: `Français`).
3. Carga el fichero en `index.html`, junto a los otros (`<script src="js/lang/xx.js"></script>`), y añádelo a `LOGIC_FILES` en `sim/sim.js`.

El botón del idioma aparece solo en Ajustes. Conviene revisar después que los textos caben en los paneles de las máquinas, que tienen poco sitio.

## Nombre compartido (opcional)

Cuando alguien compra el salón y le pone nombre, los jugadores que empiecen después ven ese nombre en el neón.

- **Cómo funciona:** necesita un pequeño servidor gratuito en Cloudflare, que está en `worker/`. Su `README.md` explica cómo ponerlo en marcha y qué protecciones tiene contra abusos.
- **Activarlo:** basta con poner la dirección del servidor en `js/online.js`.
- **Sin servidor:** si `url` está vacío, el juego funciona igual, sin conexión, y el neón muestra «Paco's Arcade».

## Formato

El código se formatea con Prettier; la configuración está en `.prettierrc.json`:

```
npx prettier --write "js/**/*.js" "css/*.css" index.html
```

## Simulador de balance

El simulador ejecuta la lógica real del juego (los ficheros de `js/` hasta `loop.js`) con un bot. El bot juega a mano la última máquina que aún no tiene empleado, compra mejoras y ahorra para los objetivos.

```
node sim/sim.js <minutos> [ajustes.js]
```

Muestra dos cosas:

- En qué minuto pasa cada hito: abrir máquinas, contratar, completar mejoras, comprar el salón.
- Una tabla con los tiques ganados por cada máquina.

El segundo argumento, opcional, es un archivo JS que se ejecuta tras preparar la partida. Sirve para forzar un estado concreto. Por ejemplo:

```js
var __NOBUY = 1; // el bot no compra nada
A.owned.moto = 1;
A.hired.moto = 1; // Motocross abierta y con Toni
var __dump = () => console.log(JSON.stringify(MO)); // qué imprimir al final
```

## Atajos

- **Ver el final sin tocar la partida:** escribe `paco` en el salón.
- **Volver a ver el final:** cuando el salón ya es tuyo, toca la postal de la pared.
- **Cambiar el nombre del salón:** toca el neón.
