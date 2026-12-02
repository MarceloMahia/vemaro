import type { CategoriaPublica } from "./tipos";

export type NodoCategoria = CategoriaPublica & { hijas: NodoCategoria[] };

/** Arma el árbol de categorías a partir de la lista plana (ordenada por `orden`). */
export function armarArbol(categorias: CategoriaPublica[]): NodoCategoria[] {
  const nodos = new Map<string, NodoCategoria>(categorias.map((c) => [c.id, { ...c, hijas: [] }]));
  const raices: NodoCategoria[] = [];
  for (const n of nodos.values()) {
    const padre = n.padre_id ? nodos.get(n.padre_id) : undefined;
    if (padre) padre.hijas.push(n);
    else if (!n.padre_id) raices.push(n);
  }
  const ordenar = (lista: NodoCategoria[]) => {
    lista.sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre, "es"));
    lista.forEach((n) => ordenar(n.hijas));
  };
  ordenar(raices);
  return raices;
}

export function rutaCategoria(categorias: CategoriaPublica[], slug: string): CategoriaPublica[] {
  const porId = new Map(categorias.map((c) => [c.id, c]));
  const actual = categorias.find((c) => c.slug === slug);
  const ruta: CategoriaPublica[] = [];
  let n = actual;
  while (n && ruta.length < 10) {
    ruta.unshift(n);
    n = n.padre_id ? porId.get(n.padre_id) : undefined;
  }
  return ruta;
}

/** Solo las ramas con productos publicados: el menú y el pie no llevan a páginas vacías. */
export function conProductos(arbol: NodoCategoria[]): NodoCategoria[] {
  return arbol.filter((c) => c.cantidad > 0).map((c) => ({ ...c, hijas: conProductos(c.hijas) }));
}
