// Punto de entrada.
// Arranque: espera a que el entorno (si lo hay) entregue el estado guardado y empieza la partida.
{
  const s = start;
  window.claude?.hot?.ready ? window.claude.hot.ready(s) : s(window.claude?.hot?.data ?? {});
}
