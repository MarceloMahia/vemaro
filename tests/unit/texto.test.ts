import { describe, expect, it } from "vitest";
import { sinTildes, tramosResaltados } from "@/lib/texto";

describe("búsqueda sin tildes", () => {
  it("compara sin tildes ni mayúsculas", () => {
    expect(sinTildes("Velas AROMÁTICAS de Soja")).toBe("velas aromaticas de soja");
    expect(sinTildes("Muñeco")).toBe("muneco");
  });

  it("resalta lo buscado respetando el texto original", () => {
    expect(tramosResaltados("Vela aromática", "aromat")).toEqual([
      { texto: "Vela ", resaltado: false },
      { texto: "aromát", resaltado: true },
      { texto: "ica", resaltado: false },
    ]);
  });

  it("resalta varias palabras y todas sus apariciones", () => {
    const tramos = tramosResaltados("Bandeja de yeso y maceta de yeso", "yeso");
    expect(tramos.filter((t) => t.resaltado).map((t) => t.texto)).toEqual(["yeso", "yeso"]);
  });

  it("sin búsqueda devuelve el texto entero", () => {
    expect(tramosResaltados("Flores blancas", "  ")).toEqual([{ texto: "Flores blancas", resaltado: false }]);
  });
});
