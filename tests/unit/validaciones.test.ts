import { describe, expect, it } from "vitest";
import { TABLAS } from "@/lib/crud";
import { esquemaProducto } from "@/lib/validaciones/producto";
import { esquemaCheckout, esquemaRegistro } from "@/lib/validaciones/tienda";

const productoBase = {
  nombre: "Vela", precio: 1000, precio_promocional: null, estado: "borrador", destacado: false, modo_stock: "inmediato",
  dias_elaboracion: null, personalizable: false, personalizacion_obligatoria: false, etiquetas: [], categorias: [],
  categoria_principal: null, atributos: [], imagenes: [], variantes: [{ stock: 1, valores: [] }],
};

describe("DTO de producto", () => {
  it("acepta un producto mínimo en borrador", () => {
    expect(esquemaProducto.safeParse(productoBase).success).toBe(true);
  });
  it("exige categoría para publicar y promo menor al precio", () => {
    const r = esquemaProducto.safeParse({ ...productoBase, estado: "publicado", precio_promocional: 1500 });
    expect(r.success).toBe(false);
    const campos = r.error!.issues.map((i) => i.path.join("."));
    expect(campos).toContain("categorias");
    expect(campos).toContain("precio_promocional");
  });
  it("rechaza stock negativo, SKU con espacios y SKU repetidos", () => {
    expect(esquemaProducto.safeParse({ ...productoBase, variantes: [{ stock: -1, valores: [] }] }).success).toBe(false);
    expect(esquemaProducto.safeParse({ ...productoBase, variantes: [{ sku: "A B", valores: [] }] }).success).toBe(false);
    expect(esquemaProducto.safeParse({ ...productoBase, variantes: [{ sku: "A", valores: [] }, { sku: "A", valores: [] }] }).success).toBe(false);
  });
});

describe("DTO de checkout", () => {
  const base = { nombre: "Ana", email: "ana@ejemplo.com", telefono: "11 2345-6789", metodo_entrega: "retiro", tipo_entrega: "retiro", metodo_pago: "efectivo" };
  it("con retiro no pide dirección", () => {
    expect(esquemaCheckout.safeParse(base).success).toBe(true);
  });
  it("con envío exige dirección completa", () => {
    const r = esquemaCheckout.safeParse({ ...base, tipo_entrega: "envio", metodo_entrega: "envio_domicilio" });
    expect(r.success).toBe(false);
    expect(r.error!.issues.map((i) => i.path[0])).toEqual(expect.arrayContaining(["calle", "numero", "ciudad", "provincia", "codigo_postal"]));
  });
  it("valida email y teléfono", () => {
    expect(esquemaCheckout.safeParse({ ...base, email: "no-es-email" }).success).toBe(false);
    expect(esquemaCheckout.safeParse({ ...base, telefono: "llamame" }).success).toBe(false);
  });
});

describe("registro", () => {
  it("pide contraseña con letras y números, que coincida y aceptar términos", () => {
    const ok = { nombre: "Ana", email: "a@b.co", contrasena: "velas2026", confirmar: "velas2026", acepta: "on" };
    expect(esquemaRegistro.safeParse(ok).success).toBe(true);
    expect(esquemaRegistro.safeParse({ ...ok, contrasena: "corta1", confirmar: "corta1" }).success).toBe(false);
    expect(esquemaRegistro.safeParse({ ...ok, contrasena: "sololetras", confirmar: "sololetras" }).success).toBe(false);
    expect(esquemaRegistro.safeParse({ ...ok, confirmar: "otra2026" }).success).toBe(false);
    expect(esquemaRegistro.safeParse({ ...ok, acepta: undefined }).success).toBe(false);
  });
});

describe("registro de tablas del CRUD genérico", () => {
  it("solo expone tablas con permiso y esquema", () => {
    for (const [nombre, def] of Object.entries(TABLAS)) {
      expect(def.permiso, nombre).toMatch(/^[a-z]+\.[a-z]+$/);
      expect(def.esquema, nombre).toBeDefined();
    }
    expect(Object.keys(TABLAS)).not.toContain("pedidos");
    expect(Object.keys(TABLAS)).not.toContain("perfiles");
    expect(Object.keys(TABLAS)).not.toContain("productos");
  });
  it("valida cupones: porcentaje hasta 100 y fechas coherentes", () => {
    const cupon = TABLAS.cupones.esquema;
    expect(cupon.safeParse({ codigo: "hola10", tipo: "porcentaje", valor: "10", minimo_compra: "0" }).success).toBe(true);
    expect(cupon.safeParse({ codigo: "HOLA", tipo: "porcentaje", valor: "150", minimo_compra: "0" }).success).toBe(false);
    expect(cupon.safeParse({ codigo: "HOLA", tipo: "monto", valor: "100", minimo_compra: "0", desde: "2026-12-10T00:00", hasta: "2026-12-01T00:00" }).success).toBe(false);
  });
});
