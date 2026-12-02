/**
 * Descarga un módulo cuando el navegador queda libre (después de cargar la página), para que una pieza que se
 * usa recién con una interacción (mini carrito, buscador) no sume a la primera carga y abra al instante.
 * Devuelve la función para cancelar.
 */
export function precargarCuandoEsteLibre(cargar: () => Promise<unknown>, espera = 2500): () => void {
  const ejecutar = () => void cargar().catch(() => {});
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(ejecutar, { timeout: espera * 2 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(ejecutar, espera);
  return () => window.clearTimeout(id);
}
