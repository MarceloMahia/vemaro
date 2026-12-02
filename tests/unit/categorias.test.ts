import { describe, expect, it } from "vitest";
import { armarArbol, conProductos } from "@/lib/categorias";
import type { CategoriaPublica } from "@/lib/tipos";

function categoria(id: string, padre: string | null, cantidad: number, orden = 0): CategoriaPublica {
  return { id, padre_id: padre, nombre: id, slug: id, cantidad, orden } as CategoriaPublica;
}

describe("árbol de categorías", () => {
  const lista = [
    categoria("velas", null, 3, 1),
    categoria("aromaticas", "velas", 3, 1),
    categoria("souvenirs", "velas", 0, 2),
    categoria("yeso", null, 0, 2),
    categoria("macetas", "yeso", 0, 1),
  ];

  it("arma raíces e hijas ordenadas", () => {
    const arbol = armarArbol(lista);
    expect(arbol.map((c) => c.slug)).toEqual(["velas", "yeso"]);
    expect(arbol[0].hijas.map((c) => c.slug)).toEqual(["aromaticas", "souvenirs"]);
  });

  it("el menú solo muestra ramas con productos", () => {
    const menu = conProductos(armarArbol(lista));
    expect(menu.map((c) => c.slug)).toEqual(["velas"]);
    expect(menu[0].hijas.map((c) => c.slug)).toEqual(["aromaticas"]);
  });

  it("con la tienda vacía el menú queda sin categorías", () => {
    expect(conProductos(armarArbol(lista.map((c) => ({ ...c, cantidad: 0 }))))).toEqual([]);
  });
});
