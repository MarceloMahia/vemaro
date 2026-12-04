/**
 * Productos vistos recientemente: solo se guardan los slugs en este navegador (nada personal, nada en el
 * servidor). Los datos y precios se piden actualizados a /api/vistos cada vez que se muestran.
 */
const CLAVE = "vemaro:vistos";
const MAXIMO = 12;

export function leerVistos(): string[] {
  try {
    const lista = JSON.parse(localStorage.getItem(CLAVE) ?? "[]");
    return Array.isArray(lista) ? lista.filter((s): s is string => typeof s === "string" && /^[a-z0-9-]{1,160}$/.test(s)).slice(0, MAXIMO) : [];
  } catch {
    return [];
  }
}

export function registrarVisto(slug: string) {
  try {
    const lista = [slug, ...leerVistos().filter((s) => s !== slug)].slice(0, MAXIMO);
    localStorage.setItem(CLAVE, JSON.stringify(lista));
  } catch {
    /* almacenamiento bloqueado (navegación privada): la sección simplemente no aparece */
  }
}
