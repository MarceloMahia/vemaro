/** Minúsculas y sin tildes (la «ñ» pasa a «n»): para comparar lo que escribe la persona con nombres. */
export function sinTildes(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/**
 * Parte un texto en tramos para resaltar las palabras buscadas, sin importar tildes ni mayúsculas.
 * Devuelve [{ texto, resaltado }] respetando el texto original.
 */
export function tramosResaltados(texto: string, busqueda: string): { texto: string; resaltado: boolean }[] {
  const palabras = sinTildes(busqueda).split(/\s+/).filter((p) => p.length > 0);
  if (!palabras.length) return [{ texto, resaltado: false }];
  // Normalizar letra por letra mantiene la correspondencia de posiciones con el original
  const normal = Array.from(texto, (c) => sinTildes(c) || c).join("");
  if (normal.length !== texto.length) return [{ texto, resaltado: false }];
  const marcas = new Array<boolean>(texto.length).fill(false);
  for (const p of palabras) {
    let i = normal.indexOf(p);
    while (i >= 0) {
      for (let k = i; k < i + p.length; k++) marcas[k] = true;
      i = normal.indexOf(p, i + p.length);
    }
  }
  const tramos: { texto: string; resaltado: boolean }[] = [];
  for (let i = 0; i < texto.length; i++) {
    const ultimo = tramos.at(-1);
    if (ultimo && ultimo.resaltado === marcas[i]) ultimo.texto += texto[i];
    else tramos.push({ texto: texto[i], resaltado: marcas[i] });
  }
  return tramos;
}
