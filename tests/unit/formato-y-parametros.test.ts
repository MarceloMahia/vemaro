import { describe, expect, it } from "vitest";
import { leerParametros, urlCatalogo } from "@/lib/catalogo-params";
import { moneda, porcentajeDescuento, pluralizar } from "@/lib/formato";
import { jsonLd, resumir } from "@/lib/seo";
import { enlaceWhatsapp } from "@/lib/whatsapp";
import { rutaSegura } from "@/lib/validaciones/tienda";

describe("formatos", () => {
  it("formatea pesos argentinos sin decimales innecesarios", () => {
    expect(moneda(12500).replace(/\s/g, " ")).toBe("$ 12.500");
    expect(moneda(1234.5).replace(/\s/g, " ")).toBe("$ 1.234,5");
  });
  it("calcula el porcentaje de descuento y no inventa descuentos", () => {
    expect(porcentajeDescuento(6800, 5900)).toBe(13);
    expect(porcentajeDescuento(100, 100)).toBe(0);
    expect(porcentajeDescuento(100, 120)).toBe(0);
  });
  it("pluraliza", () => {
    expect(pluralizar(1, "producto")).toBe("1 producto");
    expect(pluralizar(3, "producto")).toBe("3 productos");
  });
});

describe("parámetros del catálogo", () => {
  it("interpreta filtros válidos y descarta los inválidos", () => {
    const p = leerParametros({ q: "vela", orden: "precio_asc", precio_min: "100", precio_max: "-5", aroma: "lavanda,coco", color: ["blanco", "<script>"], pagina: "2", disponibilidad: "x" });
    expect(p.texto).toBe("vela");
    expect(p.orden).toBe("precio_asc");
    expect(p.precio_min).toBe(100);
    expect(p.precio_max).toBeUndefined();
    expect(p.atributos).toEqual({ aroma: ["lavanda", "coco"], color: ["blanco"] });
    expect(p.pagina).toBe(2);
    expect(p.disponibilidad).toBeUndefined();
  });
  it("la categoría de la ruta manda sobre la de la URL", () => {
    expect(leerParametros({ categoria: "otra" }, "velas").categoria).toBe("velas");
  });
  it("arma URLs para quitar un filtro y paginar", () => {
    const p = leerParametros({ aroma: "lavanda,coco", q: "vela" });
    expect(urlCatalogo("/productos", p, { quitarAtributo: ["aroma", "coco"], pagina: 1 })).toBe("/productos?q=vela&aroma=lavanda");
    expect(urlCatalogo("/categoria/velas", { ...p, categoria: "velas" }, { pagina: 3 })).toBe("/categoria/velas?q=vela&aroma=lavanda%2Ccoco&pagina=3");
  });
});

describe("seguridad de enlaces y datos estructurados", () => {
  it("solo redirige a rutas internas después del login", () => {
    expect(rutaSegura("/cuenta/pedidos")).toBe("/cuenta/pedidos");
    expect(rutaSegura("https://malicioso.com")).toBe("/cuenta");
    expect(rutaSegura("//malicioso.com")).toBe("/cuenta");
    expect(rutaSegura("/\\malicioso.com")).toBe("/cuenta");
  });
  it("escapa < en JSON-LD para no cerrar el <script>", () => {
    expect(jsonLd({ nombre: "</script><script>alert(1)</script>" })).not.toContain("</script>");
  });
  it("arma enlaces de WhatsApp solo con números válidos", () => {
    expect(enlaceWhatsapp("+54 9 11 2345-6789", "Hola & chau")).toBe("https://wa.me/5491123456789?text=Hola%20%26%20chau");
    expect(enlaceWhatsapp("123", "x")).toBeNull();
    expect(enlaceWhatsapp(null, "x")).toBeNull();
  });
  it("resume textos para meta description sin cortar palabras", () => {
    const r = resumir("## Título\n\n" + "palabra ".repeat(40), 50)!;
    expect(r.length).toBeLessThanOrEqual(51);
    expect(r.endsWith("…")).toBe(true);
    expect(r).not.toContain("#");
  });
});
