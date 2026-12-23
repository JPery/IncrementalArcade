# Pendiente

Lo que queda por hacer y las ideas para más adelante. Tacha (`[x]`) lo que esté hecho y mueve arriba lo que vaya
antes. Las decisiones que aún hay que tomar están marcadas con **¿?**.

## Ahora

- [ ] Preparar el terreno para la versión de Steam (ver abajo): repo privado y empaquetado.

## Versión web (gratis, este repo)

- [ ] **Buy Me a Coffee** en los créditos del final y en Ajustes. Un ajuste `donate: ''` junto a la URL del Worker:
      vacío, no se ve nada. **¿?** Falta crear la cuenta y poner el usuario.
- [ ] Añadir un `LICENSE` que diga «todos los derechos reservados» (el código se puede ver, pero no copiar ni
      vender). Hoy no hay ninguno, que legalmente es lo mismo, pero así queda claro.
- [ ] Barra de puntuaciones siempre en una sola fila en vertical.
- [ ] Tablero de Ouroboros más pequeño en las tarjetas de «Cómo se juega».
- [ ] Que el joystick dibujado se vea al bajar rápido (soft drop) en Sagrada Familia.
- [ ] En 16:9, la barra de botones de abajo tapa el panel de mandos dibujado de la cabina.
- [ ] Tecla para el regalo.
- [x] Ganchos para que la versión de Steam se cuelgue sin tocar el juego base (`js/desktop.js`): partida
      terminada, insignias, compras, récords, salón comprado y su nombre; y `{owner}` en los textos para cambiar a
      Don Paco por otro nombre.

## Versión de Steam (de pago, repo privado)

La versión de Steam es el juego web más lo de esta sección. Lo propio de Steam (extras, credenciales, scripts de
subida, SDK de Steamworks) vive en un repo **privado** que incluye este como submódulo; aquí no se sube nunca.

### Base técnica

- [ ] Repo privado nuevo (no un fork: los forks de un repo público son públicos) con este como submódulo.
- [ ] Empaquetado de escritorio: Electron + `steamworks.js` (Windows, Linux y Steam Deck; Mac si compensa).
- [ ] Phaser y las fuentes dentro del juego, para que funcione sin internet (ahora vienen de cdnjs y Google Fonts).
- [ ] Guardado en la nube de Steam.
- [ ] Importar la partida de la web (exportar un código desde la web y pegarlo en Steam).
- [ ] Steam Deck: textos legibles a 1280×800, teclado en pantalla para el nombre del salón, iconos del mando de
      la Deck.
- [ ] Ventana: pantalla completa, ventana y ventana sin bordes; que recuerde tamaño y posición.

### El anterior dueño

- [ ] Quien te vende el salón es el **último jugador que lo compró**, con su nombre de Steam, en lugar de Don Paco.
      Al comprarlo tú, pasas a ser el «Don Paco» del siguiente.
  - Un marcador de Steam cuya puntuación es la hora de compra; el primero es el comprador más reciente.
  - Contra trampas: leer los primeros puestos y quedarse con el más reciente que no sea del futuro.
  - Sin conexión, sin Steam o sin compradores todavía: Don Paco.
  - Nombres largos, emojis o letras que la fuente pixelada no tiene: recortar o volver a Don Paco.
  - Todos los textos con «Don Paco» pasan a recibir el nombre como dato (`{owner}`), en los dos idiomas.
- [ ] **¿?** ¿Se mantiene el «Don» delante del nombre?
- [ ] **¿?** ¿Se enseña también el nombre que esa persona le puso a su salón? (Texto de jugadores visible para
      todos: necesita filtro, o pasar por el Worker en vez del marcador de Steam.)
- [ ] **¿?** ¿También en la web, con el Worker y el nombre del ranking online?

### Rejugabilidad (lo que justifica la compra)

- [ ] **Traspaso (prestigio):** al comprar el salón, lo vendes y empiezas otro con un bonus permanente. Cada vuelta
      más rápida, y con cosas nuevas que solo aparecen en vueltas altas.
- [ ] **Árbol de talentos** para gastar lo que da cada traspaso (empleados más listos, fichas con más tope, máquinas
      que empiezan mejoradas…).
- [ ] **Reto diario:** la misma partida, con la misma semilla para todo el mundo, y su propio ranking.
- [ ] **Semanas con reglas raras:** controles al revés, todo el doble de rápido, sin empleados…
- [ ] **Modo speedrun:** cronómetro en pantalla, con tiempos parciales (primera máquina, primer empleado, salón).
- [ ] **Eventos en el salón:** apagón, inspección, cliente VIP que paga el triple, torneo contra un rival del barrio.
- [ ] **Más máquinas** que solo tiene la versión de Steam (originales, sin nombres registrados).

### Steam

- [ ] Marcadores: tiempo hasta comprar el salón, puntuación del modo infinito y del reto diario, mejor partida de
      cada máquina. Con pestaña de amigos y global.
- [ ] Logros: comprar cada máquina, contratar a cada empleado, cada premio, récords, traspasos, secretos (el
      atajo «paco», perder contra los cocos con Marta al máximo…).
- [ ] Rich presence: «Jugando a Ouroboros · 12.000 tiques».
- [ ] Comprobar en el juego que las puntuaciones son posibles antes de subirlas a los marcadores.
- [ ] Más adelante: cromos de Steam (Valve los activa cuando el juego tiene ventas), banda sonora como DLC.

### Comodidad y accesibilidad

- [ ] Cambiar las teclas en Ajustes (en PC se espera).
- [ ] Filtro CRT opcional (líneas de barrido y curvatura) para las pantallas de las máquinas.
- [ ] Paletas para daltonismo y opción para quitar destellos.
- [ ] Gramola en el salón para elegir la música.
- [ ] Más idiomas (portugués, alemán, francés…): la estructura de `js/lang/` ya está lista.

### Coleccionables y decoración

- [ ] Vitrina en el salón con los premios comprados.
- [ ] Decorar el salón: moquetas, luces, pósters (originales); se desbloquean con logros.
- [ ] Diseños alternativos para las cabinas.

## Ideas sueltas

- Visitar el salón de un amigo de Steam (su nombre, cuánto tardó, qué máquinas tiene).
- Fantasma de la mejor partida de un amigo en Ouroboros o en la carretera.
- La demo para el Steam Next Fest puede ser directamente la versión web.
